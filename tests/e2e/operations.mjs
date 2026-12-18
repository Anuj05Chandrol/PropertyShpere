import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const api = process.env.EVIDENCE_API_ORIGIN ?? "http://127.0.0.1:4000";
const examples = [
  [2, "public-listings", "/api/v1/public/listings?city=Bengaluru", 200],
  [2, "invalid-search", "/api/v1/public/listings?lat=12", 422],
  [
    4,
    "anonymous-document",
    "/api/v1/documents/10000000-0000-4000-8000-000000000001/download",
    401,
  ],
  [
    6,
    "nearby",
    "/api/v1/public/listings?lat=12.9719&lon=77.6412&radius=12",
    200,
  ],
  [9, "api-ready", "/ready", 200],
  [13, "openapi", "/api/openapi.json", 200],
];
for (const [assessment, name, path, status] of examples) {
  const result = await fetch(api + path);
  assert.equal(result.status, status, path);
  const folder =
    "evidence/assessment-" +
    String(assessment).padStart(2, "0") +
    "/api-responses";
  await mkdir(folder, { recursive: true });
  await writeFile(
    folder + "/" + name + ".json",
    JSON.stringify(
      {
        request: { method: "GET", path },
        status: result.status,
        requestId: result.headers.get("x-request-id"),
        body: await result.json(),
      },
      null,
      2,
    ) + "\n",
  );
}
if (process.env.EVIDENCE_HTTPS === "1") {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
    });
    await page.goto("https://127.0.0.1:8443");
    await page.getByRole("heading", { name: "The Fern House" }).waitFor();
    const folder = "evidence/assessment-14/screenshots";
    await mkdir(folder, { recursive: true });
    await page.screenshot({
      path: folder + "/local-https.png",
      fullPage: true,
    });
    await page.goto("http://127.0.0.1:9090/targets");
    await page
      .getByText("propertysphere_api", { exact: false })
      .first()
      .waitFor();
    await page.screenshot({
      path: folder + "/prometheus-targets.png",
      fullPage: true,
    });
  } finally {
    await browser.close();
  }
}
console.log("Captured " + examples.length + " API responses");
