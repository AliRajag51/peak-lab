import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeBatches } from "../src/lib/coa/merge-batches.js";
import { certificates, setCoaLibrary } from "../src/data/certificates.js";
import { mapCatalog } from "../src/lib/catalog/map.js";

const up = "https://peaklabpeptides.com/wp-content/uploads/2026/12/";
const row = (batch, name, extra = {}) => ({
  batch_number: batch, compound_code: batch.split("-")[0], product_name: name, test_date: "2026-12-16",
  lab_name: "Bioviridian", purity_result: "99.83", coa_file_url: `${up}${batch}.webp`, is_active: true, ...extra,
});
const card = (batch, name, extra = {}) => ({
  name, batch, batchShown: batch, category: "single", type: "Single Peptide", purity: "99.7%", method: "HPLC + MS",
  lab: "Bioviridian", date: "July 27, 2026", imageUrl: `${up}${batch}.webp`, history: [], ...extra,
});

test("a batch added in WordPress shows without the page being edited", () => {
  const merged = mergeBatches([card("BC-202607-001", "BPC-157"), card("HM-202604-001", "Humanin")], [row("EL-202612-001", "GLP-4 Eloralintide")]);
  assert.deepEqual(merged.map((r) => r.name), ["BPC-157", "GLP-4 Eloralintide", "Humanin"], "in alphabetical place");
  assert.equal(merged[1].purity, "99.83%");
  assert.equal(merged[1].category, "single");
});

test("batches already on the page are left as the page has them", () => {
  const reports = [card("BC-202607-001", "BPC-157")];
  assert.deepEqual(mergeBatches(reports, [row("bc-202607-001", "BPC-157")]), reports);
  // The page's hidden number can differ from the printed one.
  const odd = [card("GTT-202701-001", "Glutathione", { batchShown: "GTT-202607-001" })];
  assert.deepEqual(mergeBatches(odd, [row("GTT-202607-001", "Glutathione")]), odd);
});

test("a newer active batch replaces the page's, which becomes an earlier one", () => {
  const old = { batch: "BPC206", purity: "99%", date: "February 6, 2026", imageUrl: `${up}old.webp` };
  const [report] = mergeBatches([card("BC-202607-001", "BPC-157", { history: [old] })], [row("BC-202612-001", "BPC-157"), row("BC-202607-001", "BPC-157", { is_active: false })]);
  assert.equal(report.batch, "BC-202612-001");
  assert.equal(report.name, "BPC-157");
  assert.deepEqual(report.history.map((h) => h.batch), ["BC-202607-001", "BPC206"]);
});

test("a batch without a document is left out; the list alone is enough when the page cannot be read", () => {
  assert.deepEqual(mergeBatches([], [row("ZZ-202612-001", "Nothing", { coa_file_url: "" })]), []);
  const merged = mergeBatches([], [row("LB-202607-001", "Lipo-C w/ B12"), row("WV-202612-001", "GLOW Blend")]);
  assert.deepEqual(merged.map((r) => [r.name, r.category]), [["GLOW Blend", "blend"], ["Lipo-C w/ B12", "liquid"]]);
});

test("the product gets its certificate from the batch list, by SKU", () => {
  setCoaLibrary({ reports: mergeBatches([card("BC-202607-001", "BPC-157")], [row("EL-202612-001", "GLP-4 Eloralintide"), row("CD-202612-001", "CJC-1295 with DAC")]) });
  assert.equal(certificates.find((c) => c.batch === "EL-202612-001").issued, "2026-12-16");
  const product = (id, slug, sku) => ({ id, slug, sku, name: slug, type: "simple", prices: { price: "100", regular_price: "100", currency_minor_unit: 2 }, categories: [], images: [], is_in_stock: true, is_purchasable: true });
  const { products } = mapCatalog({ products: [product(1, "glp-4-eloralintide", "EL5"), product(2, "cjc-1295-dac", "CD5"), product(3, "cjc-1295-no-dac", "CND5")], variations: [] }, { certificates });
  assert.deepEqual(products.map((p) => p.batch || p.coa || null).map((b) => String(b?.batch || b || "")).map((b) => b.toUpperCase().match(/(EL|CD)-202612-001/)?.[0] || ""), ["EL-202612-001", "CD-202612-001", ""]);
});

test("a certificate added as a PDF, over http or as a resized picture keeps the file chosen in WordPress", () => {
  const merged = mergeBatches([], [
    row("OT-202612-001", "Oxytocin", { coa_file_url: "http://peaklabpeptides.com/wp-content/uploads/2026/12/a.pdf" }),
    row("CR-202612-001", "Cartalax", { coa_file_url: `${up}scan-700x906.webp` }),
  ]);
  setCoaLibrary({ reports: merged });
  assert.deepEqual(certificates.map((c) => c.file).sort(), [`${up}a.pdf`, `${up}scan-700x906.webp`]);
});
