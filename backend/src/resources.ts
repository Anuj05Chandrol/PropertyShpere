import { Router } from "express";
import { z } from "zod";
import { actor } from "./auth.ts";
import { pool, transaction } from "./db.ts";
import { paging, python } from "./catalog.ts";
import { allow, found, propertyScope, residentScope } from "./scope.ts";
import { HttpError } from "./errors.ts";

const uuid = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const money = z.number().int().positive().max(2147483647);
const managers = ["owner", "broker", "admin"];
const operators = ["owner", "admin"];
const u = "JOIN units u ON u.id=t.unit_id";
const listing =
  "JOIN listings l ON l.id=t.listing_id JOIN units u ON u.id=l.unit_id";
const visits =
  "JOIN inquiries i ON i.id=t.inquiry_id JOIN listings l ON l.id=i.listing_id JOIN units u ON u.id=l.unit_id";
const lease = "JOIN leases x ON x.id=t.lease_id JOIN units u ON u.id=x.unit_id";
const p = (alias: string) => propertyScope(alias);
const r = (tenant: string, staff?: string[]) =>
  residentScope("u.property_id", tenant, staff);
type Collection = {
  table: string;
  join?: string;
  scope: string;
  fields?: string;
  search?: string;
};
export const collections: Record<string, Collection> = {
  properties: { table: "properties", scope: p("t.id"), search: "t.name" },
  units: { table: "units", scope: p("t.property_id"), search: "t.label" },
  listings: {
    table: "listings",
    join: u,
    scope: p("u.property_id"),
    search: "t.title",
  },
  inquiries: {
    table: "inquiries",
    join: listing,
    scope: r("t.user_id"),
    search: "t.message",
  },
  "site-visits": { table: "site_visits", join: visits, scope: r("i.user_id") },
  applications: { table: "applications", join: u, scope: r("t.user_id") },
  leases: { table: "leases", join: u, scope: r("t.user_id") },
  "renewal-offers": {
    table: "renewal_offers",
    join: lease,
    scope: r("x.user_id"),
  },
  renewals: { table: "lease_renewals", join: lease, scope: r("x.user_id") },
  rent: {
    table: "rent_schedules",
    join: lease + " LEFT JOIN payments pay ON pay.schedule_id=t.id",
    scope: r("x.user_id"),
    fields:
      "t.*, CASE WHEN pay.id IS NOT NULL THEN 'paid' WHEN t.due_on<current_date THEN 'overdue' ELSE 'due' END AS status",
  },
  payments: {
    table: "payments",
    join: "JOIN rent_schedules s ON s.id=t.schedule_id JOIN leases x ON x.id=s.lease_id JOIN units u ON u.id=x.unit_id",
    scope: r("x.user_id"),
  },
  deposits: { table: "deposits", join: lease, scope: r("x.user_id") },
  maintenance: {
    table: "maintenance_requests",
    join: lease + " LEFT JOIN maintenance_assignments a ON a.request_id=t.id",
    scope: r("x.user_id", ["owner", "facility"]),
    fields: "t.*,a.user_id AS assignee_id",
    search: "t.description",
  },
  documents: {
    table: "documents",
    join: "LEFT JOIN leases x ON x.id=t.lease_id LEFT JOIN applications a ON a.id=t.application_id JOIN units u ON u.id=coalesce(x.unit_id,a.unit_id)",
    scope: r("coalesce(x.user_id,a.user_id)", ["owner"]),
    fields: "t.id,t.name,t.lease_id,t.application_id,t.uploader_id",
    search: "t.name",
  },
  notifications: {
    table: "notifications",
    scope: "t.user_id=$1",
    search: "t.message",
  },
  audit: { table: "audit_logs", scope: "$2='admin'" },
  jobs: {
    table: "background_jobs",
    scope: "$2='admin'",
    fields: "t.id,t.status,t.attempts,t.available_at,t.user_id",
    search: "t.status",
  },
  users: {
    table: "users",
    scope: "$2='admin'",
    fields: "t.id,t.name,t.email,t.role",
    search: "t.name",
  },
};
export const resources = Router();
resources.get("/analytics", async (req, res) => {
  const user = await actor(req);
  allow(user, ["owner", "broker", "admin", "facility"]);
  const {
    rows: [data],
  } = await pool.query(
    `
    WITH properties_in_scope AS (SELECT * FROM properties p WHERE ${p("p.id")}),
    units_in_scope AS (SELECT u.id FROM units u JOIN properties_in_scope p ON p.id=u.property_id),
    leases_in_scope AS (SELECT x.* FROM leases x JOIN units_in_scope u ON u.id=x.unit_id WHERE x.status='active')
    SELECT (SELECT count(*)::int FROM units_in_scope) AS total_units,
      (SELECT count(*)::int FROM leases_in_scope WHERE starts_on<=current_date AND ends_on>current_date) AS occupied_units,
      (SELECT coalesce(sum(rent_cents),0)::float8 FROM leases_in_scope WHERE starts_on<=current_date AND ends_on>current_date) AS monthly_rent_cents,
      (SELECT coalesce(sum(valuation_cents),0)::float8 FROM properties_in_scope) AS property_value_cents,
      (SELECT coalesce(sum(s.amount_cents),0)::float8 FROM rent_schedules s JOIN leases_in_scope x ON x.id=s.lease_id
        WHERE s.due_on<current_date AND NOT EXISTS(SELECT FROM payments p WHERE p.schedule_id=s.id)) AS arrears_cents,
      (SELECT coalesce(sum(m.cost_cents),0)::float8 FROM maintenance_requests m JOIN leases_in_scope x ON x.id=m.lease_id) AS maintenance_cost_cents`,
    [user.id, user.role],
  );
  res.json({ data: await python("/analytics/portfolio", data) });
});
resources.get("/documents/:id/download", async (req, res) => {
  const user = await actor(req);
  const c = collections.documents;
  const {
    rows: [row],
  } = await pool.query(
    `SELECT t.content,t.name FROM ${c.table} t ${c.join} WHERE ${c.scope} AND t.id=$3`,
    [user.id, user.role, uuid.parse(req.params.id)],
  );
  const document = found(row);
  res
    .attachment(document.name)
    .type("application/octet-stream")
    .send(document.content);
});
resources.get("/:collection{/:id}", async (req, res) => {
  const c = Object.hasOwn(collections, req.params.collection)
    ? collections[req.params.collection]
    : undefined;
  if (!c) throw new HttpError(404, "Unknown collection");
  const user = await actor(req);
  const filter = z.string().max(120).default("").parse(req.query.q);
  const { page, limit } = paging.parse(req.query);
  const sort = z.enum(["asc", "desc"]).default("desc").parse(req.query.sort);
  const base = `FROM ${c.table} t ${c.join ?? ""} WHERE ${c.scope} AND $1::uuid IS NOT NULL AND $2::text IS NOT NULL`;
  if (req.params.id) {
    const id =
      c.table === "audit_logs"
        ? z.coerce.number().int().positive().parse(req.params.id)
        : uuid.parse(req.params.id);
    const {
      rows: [row],
    } = await pool.query(`SELECT ${c.fields ?? "t.*"} ${base} AND t.id=$3`, [
      user.id,
      user.role,
      id,
    ]);
    res.json({ data: found(row) });
    return;
  }
  const where =
    base +
    (c.search ? " AND " + c.search + " ILIKE $3" : " AND $3::text IS NOT NULL");
  const params = [user.id, user.role, "%" + filter + "%"];
  const {
    rows: [result],
  } = await pool.query(
    `WITH matched AS (SELECT ${c.fields ?? "t.*"} ${where}),
    page AS (SELECT * FROM matched ORDER BY id ${sort} LIMIT $4 OFFSET $5)
    SELECT (SELECT count(*)::int FROM matched) AS total,coalesce((SELECT json_agg(page ORDER BY id ${sort}) FROM page),'[]') AS data`,
    [...params, limit, (page - 1) * limit],
  );
  res.json({ data: result.data, meta: { page, limit, total: result.total } });
});

const propertyFields = z.object({
  name: text(120),
  city: text(100),
  address: text(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  valuation_cents: money,
});
const actionSchemas = {
  property: propertyFields,
  "edit-property": propertyFields.extend({ id: uuid }),
  assignment: z.object({ property_id: uuid, user_id: uuid }),
  unit: z.object({
    property_id: uuid,
    label: text(70),
    bedrooms: z.number().int().min(0).max(50),
  }),
  "edit-unit": z.object({
    id: uuid,
    label: text(70),
    bedrooms: z.number().int().min(0).max(50),
  }),
  listing: z.object({
    unit_id: uuid,
    title: text(160),
    description: text(4000),
    rent_cents: money,
  }),
  "edit-listing": z.object({
    id: uuid,
    title: text(160),
    description: text(4000),
    rent_cents: money,
  }),
  "listing-status": z.object({
    id: uuid,
    status: z.enum(["draft", "published", "archived"]),
  }),
  inquiry: z.object({ listing_id: uuid, message: text(2000) }),
  visit: z.object({
    inquiry_id: uuid,
    scheduled_at: z.iso.datetime({ offset: true }),
  }),
  "visit-status": z.object({
    id: uuid,
    status: z.enum(["confirmed", "completed", "cancelled"]),
  }),
  application: z.object({
    inquiry_id: uuid,
    note: z.string().max(2000).default(""),
  }),
  review: z.object({
    id: uuid,
    status: z.enum(["review", "approved", "rejected"]),
  }),
  lease: z.object({
    application_id: uuid,
    starts_on: z.iso.date(),
    ends_on: z.iso.date(),
    rent_cents: money,
  }),
  sign: z.object({ id: uuid, consent: z.literal(true) }),
  activate: z.object({ id: uuid }),
  "offer-renewal": z.object({ id: uuid, ends_on: z.iso.date() }),
  renew: z.object({ id: uuid, tenant_confirmation: z.literal(true) }),
  deposit: z.object({ lease_id: uuid, amount_cents: money }),
  "return-deposit": z.object({ id: uuid }),
  maintenance: z.object({ lease_id: uuid, description: text(3000) }),
  assign: z.object({ id: uuid, user_id: uuid }),
  "maintenance-status": z.object({
    id: uuid,
    status: z.enum(["in_progress", "resolved"]),
    cost_cents: z.number().int().min(0).max(2147483647).default(0),
  }),
  document: z
    .object({
      lease_id: uuid.optional(),
      application_id: uuid.optional(),
      name: text(120).regex(/^[a-zA-Z0-9 ._-]+$/),
      base64: z
        .string()
        .min(4)
        .max(1398104)
        .regex(/^[A-Za-z0-9+/]+={0,2}$/),
    })
    .refine(
      (x) => Boolean(x.lease_id) !== Boolean(x.application_id),
      "Choose one parent",
    ),
  "read-notification": z.object({ id: uuid }),
  "retry-job": z.object({ id: uuid }),
};
export { actionSchemas };
type Action = keyof typeof actionSchemas;
resources.post("/actions/:action", async (req, res) => {
  const action = z
    .enum(Object.keys(actionSchemas) as [Action, ...Action[]])
    .parse(req.params.action);
  const user = await actor(req);
  const result = await transaction(async (db) => {
    const row = async (sql: string, data: unknown[]) =>
      found((await db.query(sql, data)).rows[0]);
    const get = async (collection: string, id: string) => {
      const c = collections[collection];
      return row(
        `SELECT t.* FROM ${c.table} t ${c.join ?? ""} WHERE ${c.scope} AND t.id=$3 AND $1::uuid IS NOT NULL AND $2::text IS NOT NULL FOR UPDATE OF t`,
        [user.id, user.role, id],
      );
    };
    const insert = async (table: string, values: Record<string, unknown>) => {
      const columns = Object.keys(values);
      return row(
        `INSERT INTO ${table}(${columns.join(",")}) VALUES(${columns.map((_, i) => "$" + (i + 1)).join(",")}) RETURNING *`,
        Object.values(values),
      );
    };
    const update = async (
      table: string,
      id: string,
      values: Record<string, unknown>,
    ) => {
      const columns = Object.keys(values);
      return row(
        `UPDATE ${table} SET ${columns.map((key, i) => key + "=$" + (i + 2)).join(",")} WHERE id=$1 RETURNING *`,
        [id, ...Object.values(values)],
      );
    };
    const notify = async (user_id: string, message: string) =>
      insert("background_jobs", { user_id, message });
    const maintenanceHistory = async (request_id: string, status: string) =>
      insert("maintenance_history", { request_id, status, actor_id: user.id });
    const requireState = (condition: boolean, message: string) => {
      if (!condition) throw new HttpError(409, message);
    };
    const execute = async () => {
      switch (action) {
        case "property": {
          allow(user, operators);
          const property = await insert(
            "properties",
            actionSchemas.property.parse(req.body),
          );
          await insert("property_ownership", {
            property_id: property.id,
            user_id: user.id,
          });
          return property;
        }
        case "edit-property": {
          allow(user, operators);
          const { id, ...input } = actionSchemas[action].parse(req.body);
          await get("properties", id);
          return update("properties", id, input);
        }
        case "assignment": {
          allow(user, operators);
          const input = actionSchemas[action].parse(req.body);
          await get("properties", input.property_id);
          await row(
            "SELECT id FROM users WHERE id=$1 AND role IN ('broker','facility')",
            [input.user_id],
          );
          return insert("property_assignments", input);
        }
        case "unit": {
          allow(user, operators);
          const input = actionSchemas[action].parse(req.body);
          await get("properties", input.property_id);
          return insert("units", input);
        }
        case "edit-unit": {
          allow(user, operators);
          const { id, ...input } = actionSchemas[action].parse(req.body);
          await get("units", id);
          return update("units", id, input);
        }
        case "listing": {
          allow(user, managers);
          const input = actionSchemas[action].parse(req.body);
          await get("units", input.unit_id);
          return insert("listings", input);
        }
        case "edit-listing":
        case "listing-status": {
          allow(user, managers);
          const { id, ...input } = actionSchemas[action].parse(req.body);
          await get("listings", id);
          return update("listings", id, input);
        }
        case "inquiry": {
          allow(user, ["prospect", "tenant"]);
          const input = actionSchemas[action].parse(req.body);
          await row("SELECT id FROM public_listings WHERE id=$1", [
            input.listing_id,
          ]);
          return insert("inquiries", { ...input, user_id: user.id });
        }
        case "visit": {
          allow(user, ["prospect", "tenant", ...managers]);
          const input = actionSchemas[action].parse(req.body);
          await get("inquiries", input.inquiry_id);
          if (Date.parse(input.scheduled_at) <= Date.now())
            throw new HttpError(422, "Schedule a future visit");
          return insert("site_visits", input);
        }
        case "visit-status": {
          const { id, status } = actionSchemas[action].parse(req.body);
          allow(
            user,
            status === "cancelled"
              ? ["prospect", "tenant", ...managers]
              : managers,
          );
          const visit = await get("site-visits", id);
          requireState(
            (visit.status === "requested" && status === "confirmed") ||
              (visit.status === "confirmed" && status === "completed") ||
              (["requested", "confirmed"].includes(visit.status) &&
                status === "cancelled"),
            "Invalid visit transition",
          );
          return update("site_visits", id, { status });
        }
        case "application": {
          allow(user, ["prospect", "tenant"]);
          const { inquiry_id, note } = actionSchemas[action].parse(req.body);
          const inquiry = await get("inquiries", inquiry_id);
          await row(
            "SELECT id FROM site_visits WHERE inquiry_id=$1 AND status='completed' LIMIT 1",
            [inquiry_id],
          );
          const listing = await row(
            "SELECT unit_id FROM public_listings WHERE id=$1",
            [inquiry.listing_id],
          );
          return insert("applications", {
            inquiry_id,
            note,
            unit_id: listing.unit_id,
            user_id: user.id,
          });
        }
        case "review": {
          allow(user, managers);
          const { id, status } = actionSchemas[action].parse(req.body);
          const application = await get("applications", id);
          requireState(
            (application.status === "submitted" && status === "review") ||
              (application.status === "review" &&
                ["approved", "rejected"].includes(status)),
            "Invalid application transition",
          );
          await notify(application.user_id, "Application status: " + status);
          return update("applications", id, { status });
        }
        case "lease": {
          allow(user, managers);
          const input = actionSchemas[action].parse(req.body);
          const application = await get("applications", input.application_id);
          requireState(
            application.status === "approved",
            "Application approval required",
          );
          requireState(
            input.starts_on < input.ends_on,
            "End date must follow start date",
          );
          return insert("leases", {
            ...input,
            unit_id: application.unit_id,
            user_id: application.user_id,
          });
        }
        case "sign": {
          allow(user, ["prospect", "tenant"]);
          const { id } = actionSchemas[action].parse(req.body);
          const lease = await get("leases", id);
          requireState(
            lease.status === "draft" && !lease.signed_at,
            "Lease must be unsigned and in draft",
          );
          return update("leases", id, { signed_at: new Date() });
        }
        case "activate": {
          allow(user, managers);
          const { id } = actionSchemas[action].parse(req.body);
          const lease = await get("leases", id);
          requireState(
            lease.status === "draft" && Boolean(lease.signed_at),
            "Complete contract steps before activation",
          );
          const active = await update("leases", id, { status: "active" });
          await db.query(
            `INSERT INTO rent_schedules(lease_id,due_on,amount_cents)
            SELECT id, due::date, rent_cents FROM leases
            CROSS JOIN LATERAL monthly_due_dates(starts_on,ends_on) due WHERE id=$1`,
            [id],
          );
          await db.query(
            "UPDATE users SET role='tenant' WHERE id=$1 AND role='prospect'",
            [lease.user_id],
          );
          await notify(lease.user_id, "Your lease is active");
          return active;
        }
        case "offer-renewal": {
          allow(user, managers);
          const { id, ends_on } = actionSchemas[action].parse(req.body);
          const lease = await get("leases", id);
          requireState(
            lease.status === "active",
            "Only active leases can be renewed",
          );
          const offer = await row(
            "INSERT INTO renewal_offers(lease_id,current_end,proposed_end,offered_by) SELECT id,ends_on,$2,$3 FROM leases WHERE id=$1 AND ends_on<$2 AND $2::date<=ends_on+interval '5 years' RETURNING *",
            [id, ends_on, user.id],
          );
          await notify(
            lease.user_id,
            "A lease renewal is ready for your review",
          );
          return offer;
        }
        case "renew": {
          allow(user, ["tenant"]);
          const { id } = actionSchemas[action].parse(req.body);
          const offer = await get("renewal-offers", id);
          const lease = await get("leases", offer.lease_id);
          requireState(
            lease.status === "active",
            "Only active leases can be renewed",
          );
          requireState(
            !offer.accepted_at && +offer.current_end === +lease.ends_on,
            "Renewal offer is no longer valid",
          );
          const renewal = await insert("lease_renewals", {
            lease_id: lease.id,
            previous_end: offer.current_end,
            new_end: offer.proposed_end,
          });
          await update("leases", lease.id, { ends_on: offer.proposed_end });
          await update("renewal_offers", id, { accepted_at: new Date() });
          await db.query(
            `INSERT INTO rent_schedules(lease_id,due_on,amount_cents)
            SELECT id,due::date,rent_cents FROM leases
            CROSS JOIN LATERAL monthly_due_dates(starts_on,ends_on) due
            WHERE id=$1 ON CONFLICT (lease_id,due_on) DO NOTHING`,
            [lease.id],
          );
          return renewal;
        }
        case "deposit": {
          allow(user, operators);
          const input = actionSchemas[action].parse(req.body);
          const lease = await get("leases", input.lease_id);
          requireState(
            lease.status === "active",
            "Activate the lease before recording a deposit",
          );
          return insert("deposits", input);
        }
        case "return-deposit": {
          allow(user, operators);
          const { id } = actionSchemas[action].parse(req.body);
          const deposit = await get("deposits", id);
          requireState(deposit.status === "held", "Deposit already returned");
          return update("deposits", id, { status: "returned" });
        }
        case "maintenance": {
          allow(user, ["tenant"]);
          const input = actionSchemas[action].parse(req.body);
          const item = await get("leases", input.lease_id);
          requireState(item.status === "active", "An active lease is required");
          const record = await insert("maintenance_requests", input);
          await maintenanceHistory(record.id, "open");
          return record;
        }
        case "assign": {
          allow(user, ["owner", "facility", "admin"]);
          const { id, user_id } = actionSchemas[action].parse(req.body);
          const record = await get("maintenance", id);
          requireState(
            record.status === "open",
            "Only open requests can be assigned",
          );
          await row(
            `SELECT a.user_id FROM property_assignments a JOIN users f ON f.id=a.user_id
            JOIN units u ON u.property_id=a.property_id JOIN leases l ON l.unit_id=u.id
            WHERE a.user_id=$1 AND f.role='facility' AND l.id=$2`,
            [user_id, record.lease_id],
          );
          await insert("maintenance_assignments", { request_id: id, user_id });
          await maintenanceHistory(id, "assigned");
          await notify(user_id, "A maintenance request was assigned to you");
          return update("maintenance_requests", id, { status: "assigned" });
        }
        case "maintenance-status": {
          allow(user, ["facility", "owner", "admin"]);
          const { id, ...input } = actionSchemas[action].parse(req.body);
          const record = await get("maintenance", id);
          if (user.role === "facility")
            await row(
              "SELECT request_id FROM maintenance_assignments WHERE request_id=$1 AND user_id=$2",
              [id, user.id],
            );
          requireState(
            (record.status === "assigned" && input.status === "in_progress") ||
              (record.status === "in_progress" && input.status === "resolved"),
            "Invalid maintenance transition",
          );
          await maintenanceHistory(id, input.status);
          return update("maintenance_requests", id, input);
        }
        case "document": {
          allow(user, ["owner", "admin", "prospect", "tenant"]);
          const { base64, ...input } = actionSchemas[action].parse(req.body);
          await get(
            input.lease_id ? "leases" : "applications",
            (input.lease_id ?? input.application_id)!,
          );
          const { content, ...metadata } = await insert("documents", {
            ...input,
            uploader_id: user.id,
            content: Buffer.from(base64, "base64"),
          });
          return metadata;
        }
        case "read-notification": {
          const { id } = actionSchemas[action].parse(req.body);
          await get("notifications", id);
          return update("notifications", id, { read_at: new Date() });
        }
        case "retry-job": {
          allow(user, ["admin"]);
          const { id } = actionSchemas[action].parse(req.body);
          return row(
            "UPDATE background_jobs SET status='pending',attempts=0,available_at=now() WHERE id=$1 AND status='failed' RETURNING id",
            [id],
          );
        }
      }
    };
    const item = await execute();
    await insert("audit_logs", {
      actor_id: user.id,
      action,
      request_id: res.locals.requestId,
      resource_id: item.id ?? null,
    });
    return item;
  });
  res.status(200).json({ data: result });
});
