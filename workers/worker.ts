import { setTimeout as delay } from "node:timers/promises";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { pool, transaction } from "../backend/src/db.ts";

const address = process.env.REDIS_URL;
if (!address)
  throw new Error("Configure REDIS_URL for the notification worker");
const redis = new URL(address);
const connection = {
  host: redis.hostname,
  port: Number(redis.port || 6379),
  username: redis.username ? decodeURIComponent(redis.username) : undefined,
  password: redis.password ? decodeURIComponent(redis.password) : undefined,
  db: Number(redis.pathname.slice(1) || 0),
  tls: redis.protocol === "rediss:" ? {} : undefined,
};
const queueName = "propertysphere-notifications";
const queue = new Queue<{ outboxId: string }>(queueName, { connection });
const heartbeat = new Redis(address, {
  enableOfflineQueue: false,
  maxRetriesPerRequest: 0,
});
const logError = (event: string) => console.error(JSON.stringify({ event }));
queue.on("error", () => logError("notification_queue_unavailable"));
heartbeat.on("error", () => {});

async function deliver(outboxId: string) {
  await transaction(async (db) => {
    const {
      rows: [job],
    } = await db.query(
      `
      SELECT id,user_id,message FROM background_jobs
      WHERE id=$1 AND status='pending' AND available_at<=now()
      FOR UPDATE`,
      [outboxId],
    );
    if (!job) return;
    await db.query("SAVEPOINT process_job");
    try {
      await db.query(
        "INSERT INTO notifications(user_id,message,event_key) VALUES($1,$2,$3) ON CONFLICT(event_key) DO NOTHING",
        [job.user_id, job.message, job.id],
      );
      await db.query(
        "UPDATE background_jobs SET status='done',attempts=attempts+1 WHERE id=$1",
        [job.id],
      );
    } catch {
      await db.query("ROLLBACK TO SAVEPOINT process_job");
      await db.query(
        `
        UPDATE background_jobs SET attempts=attempts+1,
          status=CASE WHEN attempts>=4 THEN 'failed' ELSE 'pending' END,
          available_at=now()+make_interval(secs=>power(2,attempts)::int)
        WHERE id=$1`,
        [job.id],
      );
      console.error(JSON.stringify({ event: "job_retry", jobId: job.id }));
    }
  });
}
const worker = new Worker<{ outboxId: string }>(
  queueName,
  (job) => deliver(job.data.outboxId),
  { connection, concurrency: 4 },
);
worker.on("error", () => logError("notification_worker_unavailable"));

let running = true;
process.once("SIGTERM", () => {
  running = false;
});
process.once("SIGINT", () => {
  running = false;
});
try {
  while (running) {
    try {
      if (heartbeat.status !== "ready") {
        await delay(1000);
        continue;
      }
      const { rows } = await pool.query<{ id: string }>(
        "SELECT id FROM background_jobs WHERE status='pending' AND available_at<=now() ORDER BY available_at LIMIT 50",
      );
      if (rows.length)
        await queue.addBulk(
          rows.map((row) => ({
            name: "deliver",
            data: { outboxId: row.id },
            opts: { jobId: row.id, removeOnComplete: true, removeOnFail: true },
          })),
        );
      await heartbeat.set(
        "propertysphere:worker:heartbeat",
        Date.now().toString(),
        "EX",
        30,
      );
      await delay(1000);
    } catch {
      logError("notification_dispatch_unavailable");
      await delay(2500);
    }
  }
} finally {
  await worker.close();
  await queue.close();
  heartbeat.disconnect();
  await pool.end();
}
