import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Router } from "express";
import type { Request } from "express";
import { pool, transaction } from "./db.ts";
import { HttpError } from "./errors.ts";

export type Actor = { id: string; name: string; role: string; session: string };
const secret = () => process.env.JWT_SECRET ?? "";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function passwordHash(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
function matches(password: string, hash: string) {
  return timingSafeEqual(
    Buffer.from(passwordHash(password, hash.split(":")[0])),
    Buffer.from(hash),
  );
}
export async function actor(req: Request): Promise<Actor> {
  const header = req.get("Authorization") ?? "";
  let claims;
  try {
    claims = jwt.verify(
      header.startsWith("Bearer ") ? header.slice(7) : "",
      secret(),
      {
        algorithms: ["HS256"],
        issuer: "propertysphere",
        audience: "propertysphere-api",
      },
    );
  } catch {
    throw new HttpError(401, "Authentication required");
  }
  if (
    typeof claims === "string" ||
    typeof claims.sub !== "string" ||
    typeof claims.sid !== "string"
  )
    throw new HttpError(401, "Invalid session");
  const { rows } = await pool.query(
    "SELECT u.id,u.name,u.role,s.id AS session FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND u.id=$2 AND s.revoked_at IS NULL AND s.expires_at>now()",
    [claims.sid, claims.sub],
  );
  if (!rows[0]) throw new HttpError(401, "Session expired or revoked");
  return rows[0];
}
const credential = z.object({
  email: z
    .email()
    .max(254)
    .transform((x) => x.toLowerCase()),
  password: z.string().min(10).max(128),
});
const refreshBody = z.object({
  refreshToken: z.string().regex(/^[a-f0-9]{64}$/),
});
async function issue(
  db: Pick<typeof pool, "query">,
  user: { id: string; name: string; role: string },
) {
  const refreshToken = randomBytes(32).toString("hex");
  const result = await db.query(
    "INSERT INTO user_sessions(user_id,token_hash,expires_at) VALUES($1,$2,now()+interval '7 days') RETURNING id",
    [user.id, digest(refreshToken)],
  );
  const accessToken = jwt.sign({ sid: result.rows[0].id }, secret(), {
    subject: user.id,
    issuer: "propertysphere",
    audience: "propertysphere-api",
    expiresIn: "15m",
    algorithm: "HS256",
  });
  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, role: user.role },
  };
}
const attempts = new Map<string, { until: number; count: number }>();
const dummyHash = passwordHash("invalid credentials");
export const auth = Router();
auth.post("/login", async (req, res) => {
  const key = req.ip ?? "local";
  const now = Date.now();
  for (const [ip, bucket] of attempts)
    if (bucket.until < now) attempts.delete(ip);
  const bucket = attempts.get(key) ?? { until: now + 60_000, count: 0 };
  bucket.count++;
  attempts.set(key, bucket);
  if (bucket.count > 20) throw new HttpError(429, "Try again in one minute");
  const { email, password } = credential.parse(req.body);
  const {
    rows: [user],
  } = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
  if (!matches(password, user?.password_hash ?? dummyHash) || !user)
    throw new HttpError(401, "Invalid credentials");
  res.json({ data: await issue(pool, user) });
});
auth.post("/register", async (req, res) => {
  const { name } = z
    .object({ name: z.string().trim().min(2).max(100) })
    .parse(req.body);
  const { email, password } = credential.parse(req.body);
  const result = await transaction(async (db) => {
    const {
      rows: [user],
    } = await db.query(
      "INSERT INTO users(email,name,role,password_hash) VALUES($1,$2,'prospect',$3) RETURNING id,name,role",
      [email, name, passwordHash(password)],
    );
    return issue(db, user);
  });
  res.status(201).json({ data: result });
});
auth.post("/refresh", async (req, res) => {
  const { refreshToken } = refreshBody.parse(req.body);
  const result = await transaction(async (db) => {
    const {
      rows: [session],
    } = await db.query(
      "UPDATE user_sessions SET revoked_at=now() WHERE token_hash=$1 AND expires_at>now() AND revoked_at IS NULL RETURNING user_id",
      [digest(refreshToken)],
    );
    if (!session) throw new HttpError(401, "Refresh token expired or revoked");
    const {
      rows: [user],
    } = await db.query("SELECT id,name,role FROM users WHERE id=$1", [
      session.user_id,
    ]);
    return issue(db, user);
  });
  res.json({ data: result });
});
auth.post("/logout", async (req, res) => {
  const user = await actor(req);
  await pool.query("UPDATE user_sessions SET revoked_at=now() WHERE id=$1", [
    user.session,
  ]);
  res.status(204).end();
});
