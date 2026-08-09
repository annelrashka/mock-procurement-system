import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

test("ships the Nautica Procure application shell", async () => {
  const [page, app, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/ProcurementApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /Nautica Procure/);
  assert.match(app, /Master Catalog/);
  assert.match(app, /Purchasing Desk/);
  assert.match(app, /localStorage/);
  assert.match(app, /dummyCatalog/);
  assert.match(css, /--navy:\s*#0d1f3c/);
  assert.doesNotMatch(`${page}\n${app}`, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("ships product metadata and social preview", async () => {
  const [layout, page, packageJson, socialCard] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../public/og-en.png", import.meta.url)),
  ]);
  assert.match(layout, /Nautica Procure/);
  assert.match(page, /ProcurementApp/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.ok(socialCard.byteLength > 100_000);
  assert.equal(new Uint8Array(socialCard.subarray(0, 8)).join(","), "137,80,78,71,13,10,26,10");
  const hosting = JSON.parse(await readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"));
  assert.equal(hosting.d1, null);
  assert.ok(templateRoot);
});
