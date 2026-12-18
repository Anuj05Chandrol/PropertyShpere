import express from "express";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ZodError } from "zod";
import { auth } from "./auth.ts";
import { catalog, redis } from "./catalog.ts";
import { resources } from "./resources.ts";
import { sandbox } from "./sandbox.ts";
import { pool } from "./db.ts";
import { HttpError } from "./errors.ts";

export const app = express();
app.disable("x-powered-by");
let requests = 0,
  errors = 0;
app.use((req, res, next) => {
  const start = performance.now();
  const id = randomUUID();
  const origin = req.get("Origin");
  const permitted =
    origin === (process.env.WEB_ORIGIN ?? "http://127.0.0.1:3100");
  res.locals.requestId = id;
  res.set({
    "X-Request-ID": id,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  if (req.path.startsWith("/api/")) res.set("Cache-Control", "no-store");
  if (permitted)
    res
      .set({
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Expose-Headers": "X-Request-ID",
      })
      .vary("Origin");
  requests++;
  res.on("finish", () => {
    if (res.statusCode >= 500) errors++;
    if (process.env.NODE_ENV !== "test")
      console.log(
        JSON.stringify({
          event: "request",
          requestId: id,
          method: req.method,
          route: req.route?.path ?? "unmatched",
          status: res.statusCode,
          durationMs: Math.round(performance.now() - start),
        }),
      );
  });
  if (req.method === "OPTIONS") {
    res.sendStatus(permitted ? 204 : 403);
    return;
  }
  next();
});
app.use(
  "/api/v1/payments/webhook",
  express.raw({ type: "application/json", limit: "32kb" }),
);
app.use(express.json({ limit: "1500kb" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.get("/ready", async (_req, res) => {
  const database = await pool.query("SELECT 1").then(
    () => true,
    () => false,
  );
  const cache = redis ? redis.status === "ready" : null;
  res.status(database && cache !== false ? 200 : 503).json({ database, cache });
});
app.get("/metrics", (_req, res) =>
  res
    .type("text/plain")
    .send(
      `propertysphere_http_requests_total ${requests}\npropertysphere_http_errors_total ${errors}\n`,
    ),
);
app.get("/api/openapi.json", (_req, res) =>
  res
    .type("json")
    .send(
      readFileSync(
        new URL("../../docs/api/openapi.json", import.meta.url),
        "utf8",
      ),
    ),
);
app.get("/api/docs", (_req, res) =>
  res
    .type("html")
    .send(
      `<!doctype html><html lang="en"><title>PropertySphere API</title><link rel="stylesheet" href="/api/swagger/swagger-ui.css"><div id="swagger-ui"></div><script src="/api/swagger/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/api/openapi.json',dom_id:'#swagger-ui'})</script></html>`,
    ),
);
app.use(
  "/api/swagger",
  express.static(
    fileURLToPath(
      new URL("../../node_modules/swagger-ui-dist/", import.meta.url),
    ),
  ),
);
app.use("/api/v1/auth", auth);
app.use("/api/v1/public", catalog);
app.use("/api/v1", sandbox, resources);
app.use((_req, _res, next) => next(new HttpError(404, "Route unavailable")));
const errorHandler: express.ErrorRequestHandler = (error, _req, res, _next) => {
  const known: Record<string, string> = {
    "23505": "A matching record already exists",
    "23P01": "An active lease already occupies that date range",
    "23514": "A business rule prevented this change",
    "23503": "A referenced record is unavailable",
  };
  const status =
    error instanceof HttpError
      ? error.status
      : error instanceof ZodError
        ? 422
        : error.type === "entity.parse.failed"
          ? 400
          : error.type === "entity.too.large"
            ? 413
            : Object.hasOwn(known, error.code)
              ? 409
              : 500;
  if (status === 500)
    console.error(
      JSON.stringify({
        event: "internal_error",
        requestId: res.locals.requestId,
        code: error.code ?? error.name,
      }),
    );
  res.status(status).json({
    error: {
      message:
        error instanceof HttpError
          ? error.message
          : error instanceof ZodError
            ? "Invalid input"
            : (known[error.code] ??
              (status === 400
                ? "Malformed JSON"
                : status === 413
                  ? "Request too large"
                  : "Unexpected server error")),
      details:
        error instanceof ZodError
          ? error.issues.map((x) => ({ path: x.path, message: x.message }))
          : undefined,
      requestId: res.locals.requestId,
    },
  });
};
app.use(errorHandler);
