import test from "node:test";
import assert from "node:assert/strict";
import { searchList } from "../src/data/search-core.js";

// Peak Lab's WooCommerce names (live catalogue, 22 Dec 2026).
const list = [
  "GLP-3R", "GLP-3 Research Atomizer", "GLP-3 10-Vial Kit", "GLP-1 T", "GLP-1 T 10-Vial Kit", "GLP-1 S", "GLP-1 C",
  "GLP-1 C + GLP-1 S", "GLP-4 Eloralintide", "BPC-157", "BPC-157 10-Vial Kit", "BPC-157, TB-500 – “Wolverine Stack”",
  "TB-500", "MOTS-c", "GHK-Cu", "Semax", "Bacteriostatic Water",
].map((name, i) => ({ id: String(i), name, className: "" }));
const names = (q) => searchList(q, list).map((p) => p.name);

test("research names and short forms find the coded GLP products, the vial first", () => {
  assert.deepEqual(names("reta"), ["GLP-3R", "GLP-3 10-Vial Kit", "GLP-3 Research Atomizer"]);
  assert.equal(names("retatrutide")[0], "GLP-3R");
  assert.equal(names("tirz")[0], "GLP-1 T");
  assert.equal(names("sema")[0], "GLP-1 S");
  assert.ok(names("sema").includes("GLP-1 C + GLP-1 S"));
  assert.equal(names("cagri")[0], "GLP-1 C");
  assert.deepEqual(names("cagrisema"), ["GLP-1 C + GLP-1 S"]);
  assert.equal(names("eloralintide")[0], "GLP-4 Eloralintide");
  assert.equal(names("wolverine")[0], "BPC-157, TB-500 – “Wolverine Stack”");
  assert.ok(names("bpc157tb500").includes("BPC-157, TB-500 – “Wolverine Stack”"));
});

test("spaces, dashes and case do not matter, and codes do not mix", () => {
  assert.equal(names("glp3r")[0], "GLP-3R");
  assert.equal(names("GLP-3 R")[0], "GLP-3R");
  assert.equal(names("glp1s")[0], "GLP-1 S");
  assert.ok(!names("glp1s").includes("GLP-1 T"));
  assert.equal(names("bpc157")[0], "BPC-157");
  assert.equal(names("motsc")[0], "MOTS-c");
});

test("a one-letter slip still finds it; nonsense finds nothing", () => {
  assert.equal(names("tirzepatyde")[0], "GLP-1 T");
  assert.equal(names("semaglutid")[0], "GLP-1 S");
  assert.deepEqual(names("zzzz"), []);
  assert.equal(names("").length, list.length);
});
