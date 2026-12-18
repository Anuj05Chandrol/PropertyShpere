import { Router } from "express";
import { z } from "zod";
import { pool } from "./db.ts";
import { HttpError } from "./errors.ts";
import { Redis } from "ioredis";
export const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      connectTimeout: 1500,
      retryStrategy: (times) => Math.min(times * 300, 3000),
    })
  : null;
redis?.on("error", () => {});
export const catalog = Router();
export const paging = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});
const search = paging
  .extend({
    q: z.string().trim().max(100).default(""),
    city: z.string().max(100).default(""),
    bedrooms: z.coerce.number().int().min(0).max(50).optional(),
    maxRent: z.coerce.number().int().positive().max(2147483647).optional(),
    sort: z.enum(["price", "price-desc", "title"]).default("title"),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
    radius: z.coerce.number().positive().max(500).default(25),
  })
  .refine(
    (x) => (x.lat === undefined) === (x.lon === undefined),
    "Provide both latitude and longitude",
  );
export async function python(path: string, body: unknown) {
  try {
    const response = await fetch(
      (process.env.ANALYTICS_URL ?? "http://127.0.0.1:8000") + path,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(3500),
      },
    );
    if (!response.ok) throw new Error("Processing failed");
    return await response.json();
  } catch {
    throw new HttpError(503, "Processing service is temporarily unavailable");
  }
}
catalog.get("/locations", async (_req, res) => {
  const cached =
    redis?.status === "ready"
      ? await redis.get("propertysphere:locations").catch(() => null)
      : null;
  if (cached) {
    res.json({ data: JSON.parse(cached) });
    return;
  }
  const { rows } = await pool.query(
    "SELECT DISTINCT city FROM properties ORDER BY city",
  );
  if (redis?.status === "ready")
    await redis
      .set("propertysphere:locations", JSON.stringify(rows), "EX", 60)
      .catch(() => {});
  res.json({ data: rows });
});
catalog.get("/listings", async (req, res) => {
  const input = search.parse(req.query);
  const sort = {
    price: "rent_cents ASC",
    "price-desc": "rent_cents DESC",
    title: "title ASC",
  }[input.sort];
  const offset = (input.page - 1) * input.limit;
  const where =
    "WHERE (title ILIKE $1 OR city ILIKE $1 OR property ILIKE $1) AND city ILIKE $2 AND ($3::int IS NULL OR bedrooms=$3) AND ($4::int IS NULL OR rent_cents<=$4)";
  const args = [
    "%" + input.q + "%",
    "%" + input.city + "%",
    input.bedrooms ?? null,
    input.maxRent ?? null,
  ];
  if (input.lat !== undefined) {
    const { rows } = await pool.query(
      "SELECT * FROM public_listings " +
        where +
        " ORDER BY " +
        sort +
        ",id LIMIT 1001",
      args,
    );
    if (rows.length > 1000)
      throw new HttpError(
        422,
        "Narrow the location search with a city or price filter",
      );
    const result = await python("/geo/nearby", {
      latitude: input.lat,
      longitude: input.lon,
      radius_km: input.radius,
      places: rows.map((r) => ({
        id: r.id,
        latitude: r.latitude,
        longitude: r.longitude,
        rent_cents: r.rent_cents,
      })),
    });
    const lookup = new Map(rows.map((row) => [row.id, row]));
    const data = result.places
      .slice(offset, offset + input.limit)
      .map((r: { id: string; distance_km: number }) => ({
        ...lookup.get(r.id),
        distance_km: r.distance_km,
      }));
    res.json({
      data,
      meta: {
        page: input.page,
        limit: input.limit,
        total: result.count,
        area: result.mean_rent_cents,
      },
    });
    return;
  }
  const {
    rows: [result],
  } = await pool.query(
    "WITH matched AS (SELECT * FROM public_listings " +
      where +
      "), page AS (SELECT * FROM matched ORDER BY " +
      sort +
      ",id LIMIT $5 OFFSET $6) SELECT (SELECT count(*)::int FROM matched) AS total,coalesce((SELECT json_agg(page ORDER BY " +
      sort +
      ",id) FROM page),'[]'::json) AS data",
    [...args, input.limit, offset],
  );
  res.json({
    data: result.data,
    meta: { page: input.page, limit: input.limit, total: result.total },
  });
});
catalog.get("/listings/:id", async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  const {
    rows: [row],
  } = await pool.query("SELECT * FROM public_listings WHERE id=$1", [id]);
  if (!row) throw new HttpError(404, "Listing unavailable");
  res.json({ data: row });
});
