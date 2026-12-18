import { describe, it, expect } from "vitest";
import { randomBytes } from "node:crypto";
import { signature, validSignature } from "../src/sandbox.ts";
import { passwordHash, digest } from "../src/auth.ts";
import { actionSchemas } from "../src/resources.ts";

describe("domain validation", () => {
  it("rejects invalid dates, missing consent and invalid amounts", () => {
    expect(
      actionSchemas.lease.safeParse({
        application_id: "10000000-0000-4000-8000-000000000001",
        starts_on: "2026-02-30",
        ends_on: "2026-06-01",
        rent_cents: 100,
      }).success,
    ).toBe(false);
    expect(
      actionSchemas.sign.safeParse({
        id: "10000000-0000-4000-8000-000000000001",
        consent: false,
      }).success,
    ).toBe(false);
    expect(
      actionSchemas.deposit.safeParse({
        lease_id: "10000000-0000-4000-8000-000000000001",
        amount_cents: -5,
      }).success,
    ).toBe(false);
  });
  it("detects changes to signed webhook bytes", () => {
    const key = randomBytes(32).toString("hex");
    const raw = Buffer.from('123.{"amount":10}');
    const signed = signature(raw, key);
    expect(validSignature(raw, signed, key)).toBe(true);
    expect(validSignature(Buffer.from('123.{"amount":11}'), signed, key)).toBe(
      false,
    );
    expect(validSignature(raw, "bogus", key)).toBe(false);
  });
  it("uses a random salt for each password hash", () => {
    const one = passwordHash("synthetic-password");
    const two = passwordHash("synthetic-password");
    expect(one).not.toBe(two);
    expect(passwordHash("synthetic-password", one.split(":")[0])).toBe(one);
    expect(digest("token")).toHaveLength(64);
  });
});
