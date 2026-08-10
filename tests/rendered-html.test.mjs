import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("ships the Nautica Procure application shell", async () => {
  const [page, app, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/ProcurementApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /Nautica Procure/);
  assert.match(app, /Parts catalog/);
  assert.match(app, /Technical approval queue/);
  assert.match(app, /Marine Technical/);
  assert.match(app, /Mechanic \/ Operations/);
  assert.match(app, /Logistics HO/);
  assert.match(app, /Site Logistics/);
  assert.match(app, /DPM ready/);
  assert.match(app, /localStorage/);
  assert.match(app, /dummyCatalog/);
  assert.match(app, /RITA 107/);
  assert.match(app, /Marunda/);
  assert.match(app, /Adrian Farhan/);
  assert.match(app, /Management Trainee/);
  assert.match(app, /Other deck item/);
  assert.doesNotMatch(app, /LCT BERLY/);
  assert.doesNotMatch(app, /Purchasing will|PURCHASING OFFICE|verified by purchasing/i);
  assert.match(app, /726650-22502/);
  assert.match(app, /126634-13212/);
  assert.match(app, /126650-01334/);
  assert.match(app, /129900-02340/);
  assert.match(app, /Work service/);
  assert.match(app, /Deck request/);
  assert.match(app, /Machinery part/);
  assert.match(app, /Urgent — 1 week/);
  assert.match(app, /Normal — 2–3 weeks/);
  assert.match(app, /Routine — 4 weeks/);
  assert.match(app, /Request by Project/);
  assert.doesNotMatch(app, /MJM\/004\/07\/26|210-H03-004|Zichai/);
  assert.match(app, /BulkRequestCard/);
  assert.match(app, /catalog-table/);
  assert.match(css, /--navy-950:\s*#07182f/);
  assert.doesNotMatch(`${page}\n${app}`, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("ships product metadata and social preview", async () => {
  const [layout, page, packageJsonSource, socialCard] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../public/og-en.png", import.meta.url)),
  ]);
  assert.match(layout, /Nautica Procure/);
  assert.match(page, /ProcurementApp/);
  assert.doesNotMatch(packageJsonSource, /react-loading-skeleton/);
  assert.ok(socialCard.byteLength > 100_000);
  assert.equal(new Uint8Array(socialCard.subarray(0, 8)).join(","), "137,80,78,71,13,10,26,10");
});

test("uses the native Next.js build expected by Vercel", async () => {
  const [packageJsonSource, vercelSource] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../vercel.json", import.meta.url), "utf8"),
  ]);
  const packageJson = JSON.parse(packageJsonSource);
  const vercel = JSON.parse(vercelSource);

  assert.equal(packageJson.scripts.build, "next build");
  assert.equal(vercel.framework, "nextjs");
  assert.equal(vercel.buildCommand, "npm run build");
  await access(new URL("../.next/routes-manifest.json", import.meta.url));
});
