import { transaction } from "../backend/src/db.ts";
import { passwordHash } from "../backend/src/auth.ts";
const roles = ["owner", "broker", "prospect", "tenant", "facility", "admin"];
const ids = Object.fromEntries(
  roles.map((role, index) => [
    role,
    "00000000-0000-4000-8000-00000000000" + (index + 1),
  ]),
);
await transaction(async (db) => {
  for (const role of roles)
    await db.query(
      "INSERT INTO users(id,email,name,role,password_hash) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING",
      [
        ids[role],
        role + "@propertysphere.test",
        role[0].toUpperCase() + role.slice(1) + " Demo",
        role,
        passwordHash(process.env.DEMO_PASSWORD ?? "LocalDemo-2026!"),
      ],
    );
  const properties = [
    [
      "The Fern House",
      "Bengaluru",
      "18 Fern Road, Indiranagar",
      12.9719,
      77.6412,
      1250000000,
      "A two-bedroom home with shaded balconies, an open kitchen and room to work from home.",
      6800000,
      2,
    ],
    [
      "Courtyard East",
      "Pune",
      "7 Grove Lane, Koregaon Park",
      18.5362,
      73.8998,
      940000000,
      "A quiet apartment facing a planted courtyard, with a separate dining area and secure parking.",
      5200000,
      2,
    ],
    [
      "Studio 42",
      "Mumbai",
      "42 Juniper Street, Bandra",
      19.0544,
      72.8402,
      710000000,
      "An efficient studio with built-in storage and west-facing windows.",
      4500000,
      0,
    ],
    [
      "Canopy Residence",
      "Bengaluru",
      "12 Canopy Avenue, Jayanagar",
      12.925,
      77.5938,
      1120000000,
      "A light-filled three-bedroom home near parks, shops and transit.",
      6300000,
      3,
    ],
  ] as const;
  for (const [
    index,
    [
      name,
      city,
      address,
      latitude,
      longitude,
      value,
      description,
      rent,
      bedrooms,
    ],
  ] of properties.entries()) {
    const property = "10000000-0000-4000-8000-00000000000" + (index + 1);
    const unit = "20000000-0000-4000-8000-00000000000" + (index + 1);
    const listing = "30000000-0000-4000-8000-00000000000" + (index + 1);
    await db.query(
      "INSERT INTO properties(id,name,city,address,latitude,longitude,valuation_cents) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING",
      [property, name, city, address, latitude, longitude, value],
    );
    await db.query(
      "INSERT INTO property_ownership VALUES($1,$2) ON CONFLICT DO NOTHING",
      [property, ids.owner],
    );
    const image = [
      "fern-house",
      "courtyard-east",
      "studio-42",
      "canopy-residence",
    ][index];
    await db.query(
      "INSERT INTO property_images(id,property_id,url,alt) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING",
      [
        "90000000-0000-4000-8000-00000000000" + (index + 1),
        property,
        "/properties/" + image + ".png",
        "Synthetic listing image for " + name,
      ],
    );
    for (const role of ["facility", "broker"])
      await db.query(
        "INSERT INTO property_assignments VALUES($1,$2) ON CONFLICT DO NOTHING",
        [property, ids[role]],
      );
    await db.query(
      "INSERT INTO units(id,property_id,label,bedrooms) VALUES($1,$2,'A-101',$3) ON CONFLICT(id) DO NOTHING",
      [unit, property, bedrooms],
    );
    await db.query(
      "INSERT INTO listings(id,unit_id,title,description,rent_cents,status) VALUES($1,$2,$3,$4,$5,'published') ON CONFLICT(id) DO NOTHING",
      [listing, unit, name, description, rent],
    );
  }
  const unit = "20000000-0000-4000-8000-000000000099";
  const listing = "30000000-0000-4000-8000-000000000099";
  const inquiry = "40000000-0000-4000-8000-000000000099";
  const application = "50000000-0000-4000-8000-000000000099";
  const lease = "60000000-0000-4000-8000-000000000099";
  await db.query(
    "INSERT INTO units(id,property_id,label,bedrooms) VALUES($1,'10000000-0000-4000-8000-000000000001','B-204',1) ON CONFLICT(id) DO NOTHING",
    [unit],
  );
  await db.query(
    "INSERT INTO listings(id,unit_id,title,description,rent_cents) VALUES($1,$2,'Fern House B-204','Current tenancy',4800000) ON CONFLICT(id) DO NOTHING",
    [listing, unit],
  );
  await db.query(
    "INSERT INTO inquiries(id,listing_id,user_id,message) VALUES($1,$2,$3,'I would like a tour') ON CONFLICT(id) DO NOTHING",
    [inquiry, listing, ids.tenant],
  );
  await db.query(
    "INSERT INTO applications(id,inquiry_id,unit_id,user_id,status) VALUES($1,$2,$3,$4,'approved') ON CONFLICT(id) DO NOTHING",
    [application, inquiry, unit, ids.tenant],
  );
  await db.query(
    "INSERT INTO leases(id,application_id,unit_id,user_id,starts_on,ends_on,rent_cents,status,signed_at) VALUES($1,$2,$3,$4,current_date-10,current_date+355,4800000,'active',now()) ON CONFLICT(id) DO NOTHING",
    [lease, application, unit, ids.tenant],
  );
  await db.query(
    "INSERT INTO rent_schedules(lease_id,due_on,amount_cents) VALUES($1,current_date-5,4800000) ON CONFLICT DO NOTHING",
    [lease],
  );
  await db.query(
    "INSERT INTO maintenance_requests(id,lease_id,description) VALUES('70000000-0000-4000-8000-000000000099',$1,'Kitchen faucet is dripping') ON CONFLICT(id) DO NOTHING",
    [lease],
  );
  await db.query(
    "INSERT INTO deposits(lease_id,amount_cents) VALUES($1,4800000) ON CONFLICT DO NOTHING",
    [lease],
  );
});
console.log("Synthetic seed data available");
