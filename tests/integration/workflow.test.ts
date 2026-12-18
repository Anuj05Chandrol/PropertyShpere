import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import request from "supertest";
import { signature } from "../../backend/src/sandbox.ts";

const client = request(
  process.env.EVIDENCE_API_ORIGIN ?? "http://127.0.0.1:4000",
);
const base = "/api/v1";
const password = process.env.DEMO_PASSWORD ?? "LocalDemo-2026!";
const date = (offset: number) => {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + offset);
  return now.toISOString().slice(0, 10);
};
const visitDate = () => new Date(Date.now() + 86_400_000).toISOString();
const signIn = async (role: string) => {
  const response = await client
    .post(base + "/auth/login")
    .send({ email: role + "@propertysphere.test", password })
    .expect(200);
  return response.body.data;
};
const register = async () => {
  const response = await client
    .post(base + "/auth/register")
    .send({
      email: randomUUID() + "@propertysphere.test",
      name: "Synthetic applicant",
      password,
    })
    .expect(201);
  return response.body.data;
};
const action = (token: string, op: string, body: object) =>
  client
    .post(base + "/actions/" + op)
    .auth(token, { type: "bearer" })
    .send(body);
const get = (token: string, url: string) =>
  client.get(base + url).auth(token, { type: "bearer" });
const data = (res: { body: { data: any } }) => res.body.data;
type Observation = {
  status: number;
  headers: Record<string, unknown>;
  body: { error?: { message: string } };
};
async function incident(
  name: string,
  observations: Record<string, Observation>,
) {
  const folder = "evidence/assessment-15/api-responses";
  await mkdir(folder, { recursive: true });
  const record = Object.fromEntries(
    Object.entries(observations).map(([step, response]) => [
      step,
      {
        status: response.status,
        requestId: response.headers["x-request-id"],
        message: response.body.error?.message,
      },
    ]),
  );
  await writeFile(
    folder + "/" + name + ".json",
    JSON.stringify(record, null, 2) + "\n",
  );
}

test("public catalog, input validation, authentication and refresh rotation", async () => {
  await client.get("/health").expect(200);
  await client.get("/ready").expect(200);
  const publicResult = await client
    .get(base + "/public/listings?city=Bengaluru&limit=2")
    .expect(200);
  assert(publicResult.body.meta.total >= 2);
  assert(publicResult.body.data.length <= 2);
  await client.get(base + "/public/listings?lat=25").expect(422);
  await client.get(base + "/leases").expect(401);
  const user = await register();
  const fresh = data(
    await client
      .post(base + "/auth/refresh")
      .send({ refreshToken: user.refreshToken })
      .expect(200),
  );
  await client
    .post(base + "/auth/refresh")
    .send({ refreshToken: user.refreshToken })
    .expect(401);
  await get(user.accessToken, "/leases").expect(401);
  await client
    .post(base + "/auth/logout")
    .auth(fresh.accessToken, { type: "bearer" })
    .send({})
    .expect(204);
  await get(fresh.accessToken, "/leases").expect(401);
});

test("applies resource scoping and preserves transactional rental invariants", async (t) => {
  const owner = (await signIn("owner")).accessToken;
  const admin = (await signIn("admin")).accessToken;
  const facility = await signIn("facility");
  const broker = (await signIn("broker")).accessToken;
  const first = await register();
  const second = await register();
  const property = data(
    await action(owner, "property", {
      name: "QA " + randomUUID().slice(0, 8),
      city: "Bengaluru",
      address: "Synthetic fixture",
      latitude: 12.97,
      longitude: 77.64,
      valuation_cents: 40000000,
    }).expect(200),
  );
  const unit = data(
    await action(owner, "unit", {
      property_id: property.id,
      label: "QA-101",
      bedrooms: 2,
    }).expect(200),
  );
  await action(broker, "listing", {
    unit_id: unit.id,
    title: "Unassigned",
    description: "Access boundary",
    rent_cents: 720000,
  }).expect(404);
  const listing = data(
    await action(owner, "listing", {
      unit_id: unit.id,
      title: "QA concurrency fixture",
      description: "Synthetic test rental",
      rent_cents: 720000,
    }).expect(200),
  );
  await action(owner, "listing-status", {
    id: listing.id,
    status: "published",
  }).expect(200);
  const available = await client
    .get(base + "/public/listings/" + listing.id)
    .expect(200);

  async function applicant(session: typeof first, checkDuplicate = false) {
    const token = session.accessToken;
    const inquiry = data(
      await action(token, "inquiry", {
        listing_id: listing.id,
        message: "May I tour the unit?",
      }).expect(200),
    );
    await action(token, "application", { inquiry_id: inquiry.id }).expect(404);
    const visit = data(
      await action(token, "visit", {
        inquiry_id: inquiry.id,
        scheduled_at: visitDate(),
      }).expect(200),
    );
    await action(owner, "visit-status", {
      id: visit.id,
      status: "completed",
    }).expect(409);
    await action(owner, "visit-status", {
      id: visit.id,
      status: "confirmed",
    }).expect(200);
    await action(owner, "visit-status", {
      id: visit.id,
      status: "completed",
    }).expect(200);
    const result = checkDuplicate
      ? await Promise.all([
          action(token, "application", { inquiry_id: inquiry.id }),
          action(token, "application", { inquiry_id: inquiry.id }),
        ])
      : [await action(token, "application", { inquiry_id: inquiry.id })];
    if (checkDuplicate) {
      assert.deepEqual(result.map((x) => x.status).sort(), [200, 409]);
      await incident("duplicate-application", {
        first: result[0],
        second: result[1],
      });
    }
    const application = data(result.find((x) => x.status === 200)!);
    const create = {
      application_id: application.id,
      starts_on: date(-1),
      ends_on: date(70),
      rent_cents: 720000,
    };
    await action(owner, "lease", create).expect(409);
    await action(owner, "review", {
      id: application.id,
      status: "approved",
    }).expect(409);
    await action(owner, "review", {
      id: application.id,
      status: "review",
    }).expect(200);
    await action(owner, "review", {
      id: application.id,
      status: "approved",
    }).expect(200);
    const lease = data(await action(owner, "lease", create).expect(200));
    await action(owner, "activate", { id: lease.id }).expect(409);
    await action(token, "sign", { id: lease.id, consent: true }).expect(200);
    return lease;
  }
  const a = await applicant(first, true);
  const b = await applicant(second);
  const competing = await Promise.all([
    action(owner, "activate", { id: a.id }),
    action(owner, "activate", { id: b.id }),
  ]);
  assert.deepEqual(competing.map((x) => x.status).sort(), [200, 409]);
  const winner = competing[0].status === 200 ? first : second;
  const loser = winner === first ? second : first;
  const lease = winner === first ? a : b;
  t.diagnostic("Synthetic lease " + lease.id);
  const occupied = await client
    .get(base + "/public/listings/" + listing.id)
    .expect(404);
  await incident("incorrect-availability", {
    beforeActivation: available,
    afterActivation: occupied,
  });
  await incident("competing-activation", {
    first: competing[0],
    second: competing[1],
  });
  let activationNotice = false;
  for (let attempt = 0; attempt < 10 && !activationNotice; attempt++) {
    const result = data(
      await get(winner.accessToken, "/notifications?limit=100").expect(200),
    );
    activationNotice = result.some(
      (entry: { message: string }) => entry.message === "Your lease is active",
    );
    if (!activationNotice) await delay(500);
  }
  assert(
    activationNotice,
    "activation notification must be delivered by the worker",
  );
  await get(loser.accessToken, "/leases/" + lease.id).expect(404);
  const rent = data(await get(winner.accessToken, "/rent").expect(200)) as {
    id: string;
    lease_id: string;
    amount_cents: number;
    status: string;
  }[];
  const schedules = rent.filter((entry) => entry.lease_id === lease.id);
  assert.equal(schedules.length, 3);
  assert(schedules.every((entry) => entry.amount_cents === 720000));
  assert(schedules.some((entry) => entry.status === "overdue"));

  const file = data(
    await action(winner.accessToken, "document", {
      lease_id: lease.id,
      name: "synthetic.txt",
      base64: Buffer.from("synthetic document").toString("base64"),
    }).expect(200),
  );
  assert.equal(file.content, undefined);
  const denied = await get(
    loser.accessToken,
    "/documents/" + file.id + "/download",
  ).expect(404);
  await get(facility.accessToken, "/documents/" + file.id + "/download").expect(
    404,
  );
  const permitted = await get(
    winner.accessToken,
    "/documents/" + file.id + "/download",
  )
    .expect(200)
    .expect("Content-Type", /octet-stream/);
  await get(owner, "/documents/" + file.id + "/download").expect(200);
  await incident("document-access", {
    unrelatedTenant: denied,
    authorizedTenant: permitted,
  });

  const deposit = data(
    await action(owner, "deposit", {
      lease_id: lease.id,
      amount_cents: 720000,
    }).expect(200),
  );
  await action(owner, "return-deposit", { id: deposit.id }).expect(200);
  await action(owner, "return-deposit", { id: deposit.id }).expect(409);
  const job = data(
    await action(winner.accessToken, "maintenance", {
      lease_id: lease.id,
      description: "Synthetic sink repair",
    }).expect(200),
  );
  await get(facility.accessToken, "/maintenance/" + job.id).expect(404);
  await action(owner, "assignment", {
    property_id: property.id,
    user_id: facility.user.id,
  }).expect(200);
  await action(owner, "assign", {
    id: job.id,
    user_id: facility.user.id,
  }).expect(200);
  await action(facility.accessToken, "maintenance-status", {
    id: job.id,
    status: "resolved",
    cost_cents: 10000,
  }).expect(409);
  await action(facility.accessToken, "maintenance-status", {
    id: job.id,
    status: "in_progress",
  }).expect(200);
  await action(facility.accessToken, "maintenance-status", {
    id: job.id,
    status: "resolved",
    cost_cents: 10000,
  }).expect(200);

  const offer = data(
    await action(owner, "offer-renewal", {
      id: lease.id,
      ends_on: date(130),
    }).expect(200),
  );
  await action(loser.accessToken, "renew", {
    id: offer.id,
    tenant_confirmation: true,
  }).expect(403);
  await action(winner.accessToken, "renew", {
    id: offer.id,
    tenant_confirmation: true,
  }).expect(200);
  await action(winner.accessToken, "renew", {
    id: offer.id,
    tenant_confirmation: true,
  }).expect(409);
  const renewed = data(await get(winner.accessToken, "/rent").expect(200)) as {
    lease_id: string;
  }[];
  assert.equal(
    renewed.filter((entry) => entry.lease_id === lease.id).length,
    5,
  );

  const schedule = schedules[0];
  const signedPost = (amount: number, id: string) => {
    const raw = JSON.stringify({
      schedule_id: schedule.id,
      amount_cents: amount,
      event_id: id,
    });
    const stamp = Math.floor(Date.now() / 1000).toString();
    const secret = process.env.WEBHOOK_SECRET;
    assert(secret, "Run test with the local .env webhook secret loaded");
    return client
      .post(base + "/payments/webhook")
      .set("Content-Type", "application/json")
      .set("X-Webhook-Timestamp", stamp)
      .set(
        "X-Webhook-Signature",
        signature(Buffer.from(stamp + "." + raw), secret),
      )
      .send(raw);
  };
  await client
    .post(base + "/payments/webhook")
    .send({})
    .expect(401);
  const event = randomUUID();
  const mismatch = await signedPost(1, event).expect(409);
  const reconciled = await signedPost(schedule.amount_cents, event).expect(200);
  const paid = data(reconciled);
  await incident("payment-mismatch", { mismatch, reconciled });
  assert.equal(paid.duplicate, false);
  assert.equal(
    data(await signedPost(schedule.amount_cents, event).expect(200)).duplicate,
    true,
  );
  await signedPost(1, event).expect(409);
  await client
    .post(base + "/payments/sandbox")
    .auth(winner.accessToken, { type: "bearer" })
    .send({ schedule_id: schedule.id })
    .expect(200);
  await get(owner, "/analytics").expect(200);
  await get(owner, "/audit")
    .expect(200)
    .expect((res) => assert.equal(res.body.data.length, 0));
  await get(admin, "/audit")
    .expect(200)
    .expect((res) => assert(res.body.data.length > 0));
  await action(owner, "listing-status", {
    id: listing.id,
    status: "archived",
  }).expect(200);
});
