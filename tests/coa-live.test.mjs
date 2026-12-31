import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCoaLibrary, decodeEntities } from "../src/lib/coa/parse-library.js";
import { updatesSecret, validRevalidateSecret } from "../src/lib/wp/revalidate-secret.js";

const card = (report, { category = "single", type = "Single Peptide", shown = report.batch } = {}) => `
  <div class="coa-card" data-category="${category}" data-report="${JSON.stringify(report).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" onclick="openLightbox(this)">
    <div class="card-body"><div class="card-category">${type}</div><div class="card-name">${report.name}</div>
    <div class="card-meta"><div class="meta-item"><div class="meta-key">Batch</div><div class="meta-val">${shown}</div></div></div></div>
  </div>`;

const base = {
  name: "Glutathione",
  imageUrl: "https://peaklabpeptides.com/wp-content/uploads/2026/07/x-scaled.webp",
  purity: "99.62%",
  method: "HPLC + MS",
  lab: "Bioviridian",
  batch: "GTT-202701-001",
  date: "July 27, 2026",
  history: [{ imageUrl: "https://peaklabpeptides.com/a.webp", purity: "99.1%", batch: "GTT-202604-001", date: "April 1, 2026" }],
};

test("COA cards are read from the published page, printed batch kept", () => {
  const [report] = parseCoaLibrary(`<main>${card(base, { shown: "GTT-202607-001" })}</main>`);
  assert.equal(report.name, "Glutathione");
  assert.equal(report.batch, "GTT-202701-001");
  assert.equal(report.batchShown, "GTT-202607-001");
  assert.equal(report.category, "single");
  assert.equal(report.type, "Single Peptide");
  assert.equal(report.history.length, 1);
  assert.equal(report.history[0].batch, "GTT-202604-001");
});

test("broken or unsafe cards are skipped, never invented", () => {
  const bad = '<div class="coa-card" data-report="{not json}"></div>';
  const noBatch = card({ ...base, batch: "" });
  const reports = parseCoaLibrary(bad + noBatch + card({ ...base, imageUrl: "javascript:alert(1)" }));
  assert.equal(reports.length, 1);
  assert.equal(reports[0].imageUrl, "", "only https document URLs are kept");
  assert.deepEqual(parseCoaLibrary("<html>no cards</html>"), []);
});

test("HTML entities decode", () => {
  assert.equal(decodeEntities("&quot;a&quot; &amp; &#039;b&#x27; &lt;"), "\"a\" & 'b' <");
});

test("revalidate secret: constant-time match, refused when unset or short", () => {
  const secret = "s".repeat(40);
  const key = "k".repeat(64);
  assert.equal(validRevalidateSecret(secret, { key: "", secret }), true);
  assert.equal(validRevalidateSecret("wrong", { key, secret }), false);
  assert.equal(validRevalidateSecret(null, { key, secret }), false);
  assert.equal(validRevalidateSecret("short", { key: "", secret: "short" }), false);
  assert.equal(validRevalidateSecret("x", { key: "", secret: "" }), false);
  // what the Storefront Updates plugin sends; never the key itself
  assert.equal(validRevalidateSecret(updatesSecret(key), { key, secret: "" }), true);
  assert.equal(validRevalidateSecret(key, { key, secret: "" }), false);
  assert.equal(validRevalidateSecret(updatesSecret("short"), { key: "short", secret: "" }), false);
});
