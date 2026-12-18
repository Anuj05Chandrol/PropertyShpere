import { mkdir, writeFile } from "node:fs/promises";
import { z } from "zod";
import { collections, actionSchemas } from "../backend/src/resources.ts";

const security = [{ bearerAuth: [] }];
const paths: Record<string, Record<string, unknown>> = {};
const json = (schema: object) => ({ "application/json": { schema } });
const object = { type: "object" };
const errorSchema = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["message", "requestId"],
      properties: {
        message: { type: "string" },
        requestId: { type: "string", format: "uuid" },
        details: { type: "array", items: object },
      },
    },
  },
};
function add(
  method: string,
  path: string,
  summary: string,
  options: {
    secure?: boolean;
    body?: object;
    parameters?: unknown[];
    status?: number;
    binary?: boolean;
    headers?: unknown[];
    example?: object;
  } = {},
) {
  const status = options.status ?? 200;
  const responses: Record<string, unknown> = {
    [status]:
      status === 204
        ? { description: "Session revoked" }
        : {
            description: "Success",
            content: options.binary
              ? {
                  "application/octet-stream": {
                    schema: { type: "string", format: "binary" },
                  },
                }
              : {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["data"],
                      properties: { data: {}, meta: object },
                    },
                    ...(options.example ? { example: options.example } : {}),
                  },
                },
          },
  };
  for (const [code, description] of Object.entries({
    400: "Malformed request",
    401: "Authentication required",
    403: "Forbidden action",
    404: "Resource unavailable",
    409: "Conflict with current state",
    422: "Input validation failed",
    429: "Rate limited",
    503: "Processing service unavailable",
  })) {
    responses[code] = { description, content: json(errorSchema) };
  }
  paths[path] ??= {};
  paths[path][method] = {
    summary,
    operationId: method + "_" + path.replace(/[^A-Za-z0-9]+/g, "_"),
    security: options.secure ? security : [],
    parameters: [...(options.parameters ?? []), ...(options.headers ?? [])],
    ...(options.body
      ? { requestBody: { required: true, content: json(options.body) } }
      : {}),
    responses,
  };
}
const query = (name: string, schema: object = { type: "string" }) => ({
  name,
  in: "query",
  required: false,
  schema,
});
const id = (integer = false) => ({
  name: "id",
  in: "path",
  required: true,
  schema: integer ? { type: "integer" } : { type: "string", format: "uuid" },
});
const paging = [
  query("page", { type: "integer", minimum: 1 }),
  query("limit", { type: "integer", minimum: 1, maximum: 100 }),
  query("q"),
  query("sort"),
];
const credentials = z.object({
  email: z.email(),
  password: z.string().min(10).max(128),
});
add("post", "/auth/login", "Create a user session", {
  body: z.toJSONSchema(credentials),
});
add("post", "/auth/register", "Register a prospective tenant", {
  body: z.toJSONSchema(credentials.extend({ name: z.string().min(2) })),
  status: 201,
});
add("post", "/auth/refresh", "Rotate a refresh token", {
  body: z.toJSONSchema(z.object({ refreshToken: z.string() })),
});
add("post", "/auth/logout", "Revoke current session", {
  secure: true,
  status: 204,
});
add("get", "/public/locations", "List available property cities");
add("get", "/public/listings", "Search available listings", {
  parameters: [
    ...paging,
    query("city"),
    query("bedrooms", { type: "integer" }),
    query("maxRent", { type: "integer" }),
    query("lat", { type: "number" }),
    query("lon", { type: "number" }),
    query("radius", { type: "number" }),
  ],
  example: {
    data: [
      {
        id: "30000000-0000-4000-8000-000000000001",
        title: "The Fern House",
        rent_cents: 6800000,
        city: "Bengaluru",
      },
    ],
    meta: { page: 1, limit: 12, total: 1 },
  },
});
add("get", "/public/listings/{id}", "Read one available listing", {
  parameters: [id()],
});
for (const name of Object.keys(collections)) {
  add("get", "/" + name, "List scoped " + name, {
    secure: true,
    parameters: paging,
  });
  add("get", "/" + name + "/{id}", "Read one scoped " + name + " record", {
    secure: true,
    parameters: [id(name === "audit")],
  });
}
for (const [name, schema] of Object.entries(actionSchemas))
  add("post", "/actions/" + name, "Run " + name + " action", {
    secure: true,
    body: z.toJSONSchema(schema),
  });
add("get", "/analytics", "Calculate portfolio metrics", { secure: true });
add("get", "/documents/{id}/download", "Download a scoped document", {
  secure: true,
  parameters: [id()],
  binary: true,
});
add("post", "/payments/sandbox", "Simulate payment of a rent schedule", {
  secure: true,
  body: z.toJSONSchema(z.object({ schedule_id: z.uuid() })),
});
add("post", "/payments/webhook", "Receive a signed sandbox payment event", {
  body: z.toJSONSchema(
    z.object({
      event_id: z.uuid(),
      schedule_id: z.uuid(),
      amount_cents: z.number().int().positive(),
    }),
  ),
  headers: ["X-Webhook-Timestamp", "X-Webhook-Signature"].map((name) => ({
    name,
    in: "header",
    required: true,
    schema: { type: "string" },
  })),
});
const spec = {
  openapi: "3.1.0",
  info: {
    title: "PropertySphere API",
    version: "1.0.0",
    description:
      "Local rental and facilities API. Monetary values are integer paise. Collection access follows each record’s property or tenancy relationship.",
  },
  servers: [{ url: "/api/v1" }],
  paths,
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
};
const collection = {
  info: {
    name: "PropertySphere local API",
    schema:
      "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  variable: [
    { key: "baseUrl", value: "http://127.0.0.1:4000/api/v1" },
    { key: "accessToken", value: "" },
    { key: "id", value: "30000000-0000-4000-8000-000000000001" },
  ],
  item: Object.entries(paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => {
      const details = operation as {
        summary: string;
        security: unknown[];
        requestBody?: unknown;
      };
      const login = path === "/auth/login";
      const examples: Record<string, object> = {
        "/auth/login": {
          email: "owner@propertysphere.test",
          password: "LocalDemo-2026!",
        },
        "/actions/inquiry": {
          listing_id: "30000000-0000-4000-8000-000000000001",
          message: "Is a tour available?",
        },
        "/actions/activate": { id: "60000000-0000-4000-8000-000000000099" },
      };
      return {
        name: details.summary,
        request: {
          method: method.toUpperCase(),
          url: "{{baseUrl}}" + path.replace("{id}", "{{id}}"),
          header: details.requestBody
            ? [{ key: "Content-Type", value: "application/json" }]
            : [],
          auth: details.security.length
            ? {
                type: "bearer",
                bearer: [
                  { key: "token", value: "{{accessToken}}", type: "string" },
                ],
              }
            : { type: "noauth" },
          ...(details.requestBody
            ? {
                body: {
                  mode: "raw",
                  raw: JSON.stringify(examples[path] ?? {}, null, 2),
                },
              }
            : {}),
        },
        ...(login
          ? {
              event: [
                {
                  listen: "test",
                  script: {
                    type: "text/javascript",
                    exec: [
                      "if (pm.response.code === 200) pm.collectionVariables.set('accessToken', pm.response.json().data.accessToken);",
                    ],
                  },
                },
              ],
            }
          : {}),
      };
    }),
  ),
};
await mkdir("docs/api", { recursive: true });
await writeFile("docs/api/openapi.json", JSON.stringify(spec, null, 2) + "\n");
await writeFile(
  "docs/api/PropertySphere.postman_collection.json",
  JSON.stringify(collection, null, 2) + "\n",
);
