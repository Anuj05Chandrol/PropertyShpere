import { mkdir, writeFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
import { chromium } from "playwright";
const web = process.env.EVIDENCE_WEB_ORIGIN ?? "http://127.0.0.1:3100";
const api = process.env.EVIDENCE_API_ORIGIN ?? "http://127.0.0.1:4000";
const password = process.env.DEMO_PASSWORD ?? "LocalDemo-2026!";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.EVIDENCE_CHROME_PATH || undefined,
});
const report = [];
async function shot(page, n, name) {
  const folder = "evidence/assessment-" + n + "/screenshots";
  await mkdir(folder, { recursive: true });
  await page.screenshot({
    path: folder + "/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
  report.push(folder + "/" + name + ".png");
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(web);
  await page.getByRole("heading", { name: "The Fern House" }).waitFor();
  assert.equal(await page.locator(".photo").count(), 4);
  for (const asset of [
    "fern-house",
    "canopy-residence",
    "courtyard-east",
    "studio-42",
  ]) {
    assert.equal(
      (await page.request.get(web + "/properties/" + asset + ".png")).status(),
      200,
    );
  }
  await shot(page, "01", "public-catalog");
  await page.getByLabel("City").selectOption("Bengaluru");
  await page.getByRole("button", { name: "Search homes" }).click();
  await page.getByText("2 matching rentals", { exact: true }).waitFor();
  await shot(page, "01", "property-search");
  await page
    .getByRole("article")
    .filter({ hasText: "The Fern House" })
    .getByRole("button", { name: "View home" })
    .click();
  await page.getByRole("dialog", { name: "The Fern House" }).waitFor();
  await shot(page, "01", "listing-detail");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill("owner@propertysphere.test");
  await page.getByLabel("Password").fill("short");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Sign in" })
    .click();
  await page.getByRole("dialog").getByRole("alert").waitFor();
  await shot(page, "01", "form-validation");
  await page.close();
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 1,
    hasTouch: true,
  });
  await mobile.goto(web);
  await mobile.getByRole("heading", { name: "The Fern House" }).waitFor();
  assert(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "mobile content must not overflow",
  );
  await shot(mobile, "01", "public-mobile");
  await mobile.close();
  const roles = {
    owner: ["Property owner", ["Properties", "Units", "Listings"]],
    broker: ["Broker", ["Inquiries", "Site visits", "Applications"]],
    prospect: ["Prospective tenant", ["Documents"]],
    tenant: [
      "Active tenant",
      ["Leases", "Rent schedule", "Payments", "Deposits", "Maintenance"],
    ],
    facility: ["Facility manager", ["Maintenance"]],
    admin: ["Administrator", ["Users", "Audit history"]],
  };
  for (const [role, [title, tabs]] of Object.entries(roles)) {
    const portal = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    await portal.goto(web);
    await portal.getByRole("button", { name: "Sign in" }).click();
    await portal.getByLabel("Email").fill(role + "@propertysphere.test");
    await portal.getByLabel("Password").fill(password);
    await portal
      .getByRole("dialog")
      .getByRole("button", { name: "Sign in" })
      .click();
    await portal.getByText(title + " workspace", { exact: true }).waitFor();
    await portal.locator(".metrics button").first().waitFor();
    if (role === "owner") {
      await portal
        .getByRole("heading", { name: "Portfolio performance" })
        .waitFor();
      assert(
        await portal
          .locator(".analytics .metrics > div")
          .evaluateAll((cards) =>
            cards.every((card) => card.scrollWidth <= card.clientWidth),
          ),
        "portfolio metrics must fit inside their cards",
      );
    }
    await shot(portal, "01", "dashboard-" + role);
    for (const tab of tabs) {
      await portal
        .locator("aside")
        .getByRole("button", { name: tab, exact: true })
        .click();
      await portal.getByRole("heading", { name: tab, exact: true }).waitFor();
      await portal.locator(".table-wrap,.empty").first().waitFor();
      await shot(
        portal,
        [
          "Leases",
          "Rent schedule",
          "Payments",
          "Deposits",
          "Site visits",
          "Applications",
        ].includes(tab)
          ? "07"
          : "01",
        role + "-" + tab.toLowerCase().replaceAll(" ", "-"),
      );
    }
    if (role === "prospect") {
      await portal.getByRole("button", { name: "Explore rentals" }).click();
      await portal
        .getByRole("article")
        .filter({ hasText: "The Fern House" })
        .getByRole("button", { name: "View home" })
        .click();
      await portal.getByRole("button", { name: "Send an inquiry" }).click();
      const form = portal.getByRole("dialog", { name: "Send inquiry" });
      await form
        .getByLabel("Message")
        .fill("Synthetic evidence inquiry about a weekend tour.");
      await form.getByRole("button", { name: "Save" }).click();
      await form.getByText("Saved successfully.").waitFor();
      await shot(portal, "07", "prospect-inquiry-confirmed");
      await form.getByRole("button", { name: "Done" }).click();
      await portal.getByRole("button", { name: "Workspace" }).click();
      await portal
        .locator("aside")
        .getByRole("button", { name: "Inquiries" })
        .click();
      await portal
        .getByText("Synthetic evidence inquiry about a weekend tour.")
        .first()
        .waitFor();
    }
    await portal.close();
  }
  const docs = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await docs.goto(api + "/api/docs");
  await docs.locator(".opblock").first().waitFor();
  await shot(docs, "13", "swagger");
  await docs.goto(api + "/api/v1/leases");
  await docs.getByText("Authentication required", { exact: false }).waitFor();
  await shot(docs, "04", "unauthorized-api");
  await docs.close();
  await writeFile(
    "reports/browser-evidence.json",
    JSON.stringify({ status: "passed", screenshots: report }, null, 2) + "\n",
  );
  console.log("Saved " + report.length + " Playwright screenshots");
} finally {
  await browser.close();
}
