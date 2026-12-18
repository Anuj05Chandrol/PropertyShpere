import { createHmac, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { actor, digest } from "./auth.ts";
import { transaction } from "./db.ts";
import { residentScope, found, allow } from "./scope.ts";
import { HttpError } from "./errors.ts";

const payment = z.object({
  event_id: z.uuid(),
  schedule_id: z.uuid(),
  amount_cents: z.number().int().positive().max(2147483647),
});
export function signature(body: Buffer, secret: string) {
  return createHmac("sha256", secret).update(body).digest("hex");
}
export function validSignature(body: Buffer, actual: string, secret: string) {
  if (!secret || !/^[a-f0-9]{64}$/.test(actual)) return false;
  return timingSafeEqual(
    Buffer.from(signature(body, secret), "hex"),
    Buffer.from(actual, "hex"),
  );
}
export const sandbox = Router();
sandbox.post("/payments/webhook", async (req, res) => {
  const secret = process.env.WEBHOOK_SECRET ?? "";
  const stamp = req.get("X-Webhook-Timestamp") ?? "";
  const raw = req.body as Buffer;
  if (
    !Buffer.isBuffer(raw) ||
    !/^\d{10}$/.test(stamp) ||
    Math.abs(Date.now() / 1000 - Number(stamp)) > 300 ||
    !validSignature(
      Buffer.concat([Buffer.from(stamp + "."), raw]),
      req.get("X-Webhook-Signature") ?? "",
      secret,
    )
  ) {
    throw new HttpError(401, "Invalid webhook signature or timestamp");
  }
  let data: unknown;
  try {
    data = JSON.parse(raw.toString());
  } catch {
    throw new HttpError(400, "Invalid webhook JSON");
  }
  const body = payment.parse(data);
  const result = await transaction(async (db) => {
    const hash = digest(raw.toString());
    const inserted = await db.query(
      "INSERT INTO webhook_events(event_id,provider,payload_hash) VALUES($1,'local-payment',$2) ON CONFLICT DO NOTHING RETURNING event_id",
      [body.event_id, hash],
    );
    if (!inserted.rowCount) {
      const {
        rows: [old],
      } = await db.query(
        "SELECT payload_hash FROM webhook_events WHERE event_id=$1",
        [body.event_id],
      );
      if (old.payload_hash !== hash)
        throw new HttpError(409, "Event payload changed");
      return { duplicate: true };
    }
    const {
      rows: [schedule],
    } = await db.query(
      "SELECT amount_cents FROM rent_schedules WHERE id=$1 FOR UPDATE",
      [body.schedule_id],
    );
    if (!schedule || schedule.amount_cents !== body.amount_cents)
      throw new HttpError(409, "Rent schedule or amount mismatch");
    const {
      rows: [record],
    } = await db.query(
      "INSERT INTO payments(schedule_id,reference,amount_cents) VALUES($1,$2,$3) RETURNING id",
      [body.schedule_id, "sandbox:" + body.event_id, body.amount_cents],
    );
    return { id: record.id, duplicate: false };
  });
  res.json({ data: result });
});
sandbox.post("/payments/sandbox", async (req, res) => {
  const user = await actor(req);
  allow(user, ["tenant"]);
  const { schedule_id } = z.object({ schedule_id: z.uuid() }).parse(req.body);
  const record = await transaction(async (db) => {
    const schedule = found(
      (
        await db.query(
          `SELECT s.amount_cents FROM rent_schedules s JOIN leases l ON l.id=s.lease_id JOIN units u ON u.id=l.unit_id WHERE s.id=$3 AND $2='tenant' AND ${residentScope("u.property_id", "l.user_id")} FOR UPDATE OF s`,
          [user.id, user.role, schedule_id],
        )
      ).rows[0],
    );
    const {
      rows: [payment],
    } = await db.query(
      "INSERT INTO payments(schedule_id,reference,amount_cents) VALUES($1::uuid,'portal-sandbox:'||($1::uuid)::text,$2) ON CONFLICT(schedule_id) DO UPDATE SET schedule_id=excluded.schedule_id RETURNING *",
      [schedule_id, schedule.amount_cents],
    );
    await db.query(
      "INSERT INTO audit_logs(actor_id,action,request_id,resource_id) VALUES($1,'sandbox-payment',$2,$3)",
      [user.id, res.locals.requestId, payment.id],
    );
    return payment;
  });
  res.json({ data: record });
});
