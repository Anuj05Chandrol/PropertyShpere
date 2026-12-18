import { app } from "./app.ts";
import { pool } from "./db.ts";
import { redis } from "./catalog.ts";
for (const name of ["JWT_SECRET", "WEBHOOK_SECRET", "DATABASE_URL"]) {
  const value = process.env[name] ?? "";
  if (
    !value ||
    (name.endsWith("SECRET") &&
      (value.length < 32 || value.startsWith("replace-")))
  )
    throw new Error("Configure " + name + " in the local environment");
}
void redis?.connect().catch(() => {});
const server = app.listen(
  Number(process.env.PORT ?? 4000),
  process.env.HOST ?? "127.0.0.1",
  () =>
    console.log(
      JSON.stringify({ event: "api_started", address: server.address() }),
    ),
);
function shutdown() {
  const timeout = setTimeout(() => process.exit(1), 10000).unref();
  server.close(async () => {
    await pool.end();
    redis?.disconnect();
    clearTimeout(timeout);
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
