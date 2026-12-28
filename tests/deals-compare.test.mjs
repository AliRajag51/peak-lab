import test from "node:test";
import assert from "node:assert/strict";
import { PROMO, promoLive, promoTimeLeft, withPromo } from "../src/data/promos.js";
import { dealProducts, dealQuestions, endedCodes, saleSummary } from "../src/data/deals.js";
import { COMPOUNDS, GROUPS, NOT_PUBLISHED, compareItems, isSame, readCompared, toCsv, topValues, valueOf } from "../src/data/compare.js";

const END = Date.parse(PROMO.ends);
const size = (price, was = null, extra = {}) => ({ size: "5 mg", price, was, inStock: true, purchasable: true, ...extra });
const product = (id, sizes, extra = {}) => ({ id, name: id, category: "peptides", url: `/product/${id}`, storage: "cold", sizes, ...extra });

test("the code ends at midnight Pacific after December 30", () => {
  assert.equal(new Date(END).toLocaleString("en-US", { timeZone: "America/Los_Angeles" }), "12/31/2026, 12:00:00 AM");
  assert.equal(promoLive(END - 1), true);
  assert.equal(promoLive(END), false);
  assert.deepEqual(promoTimeLeft(END - 90_061_000), { days: 1, hours: 1, minutes: 1, seconds: 1 });
  assert.deepEqual(promoTimeLeft(END + 5000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("an ended code moves to the ended list and its answer changes", () => {
  assert.ok(!endedCodes(END - 1).some((item) => item.code === PROMO.code));
  assert.equal(endedCodes(END)[0].code, PROMO.code);
  const answer = (now) => dealQuestions(now).find(([question]) => question.startsWith("When does"))[1];
  assert.match(answer(END - 1), /no longer works/);
  assert.match(answer(END), /ended on/);
});

test("the estimate with the code is 20% off, to the cent", () => {
  assert.equal(withPromo(29.73), 23.78);
  assert.equal(withPromo(108.5), 86.8);
});

test("the sale is described from the catalogue's own prices", () => {
  const list = [product("a", [size(73, 100), size(73, 100)]), product("b", [size(70, 100)]), product("c", [size(10)])];
  assert.deepEqual(saleSummary(list), { products: 2, of: 3, from: 27, to: 30, usual: 27, full: ["c"] });
  assert.equal(saleSummary([product("c", [size(10)])]), null);
  assert.deepEqual(dealProducts(list, ["c", "b", "gone"]).map((item) => item.id), ["b"]);
});

const catalogue = COMPOUNDS.map((compound, index) => product(compound.slug, [size(10 + index)]));
const lots = { "bpc-157": { batch: "BC-202607-001", purity: "99.70%", lab: "Lab", url: "/coa/x" }, "tb-500-peptide": { batch: "TB-209901-001", purity: "99.90%", lab: "Lab", url: "/coa/y" } };
const items = compareItems(catalogue, (id) => lots[id], () => "Jul 23, 2026");
const by = (id) => items.find((item) => item.id === id);
const row = (key) => GROUPS.flatMap((group) => group.rows).find((entry) => entry.key === key);

test("compare reads ?compounds= safely", () => {
  assert.deepEqual(readCompared("dsip, DSIP,ghk-cu,<script>,nope", items), ["dsip", "ghk-cu"]);
  assert.equal(readCompared("bpc-157,tb-500,dsip,ghk-cu,mots-c", items).length, 4);
  assert.deepEqual(readCompared(null, items), ["bpc-157", "tb-500", "tesamorelin", "mots-c"]);
  assert.deepEqual(readCompared("bpc-157", []), []);
});

test("compare leaves out what the store does not sell, and sizes come from WooCommerce", () => {
  assert.deepEqual(compareItems([], () => null, () => ""), []);
  const [bigger] = compareItems([product("bpc-157", [size(40, null, { size: "10 mg" })])], () => null, () => "");
  assert.equal(bigger.perMg, 4);
  const [unnamed] = compareItems([product("aod-9604", [size(40, null, { size: "Each" })])], () => null, () => "");
  assert.deepEqual([unnamed.size, unnamed.cartSize, unnamed.perMg], ["5 mg", "Each", 8]);
});

test("a lot result is never carried over to another lot, and a gap says so", () => {
  assert.equal(valueOf(row("ms"), by("bpc-157")), "Confirmed by LC-MS/MS");
  assert.equal(valueOf(row("ms"), by("tb-500")), NOT_PUBLISHED);
  assert.equal(valueOf(row("purity"), by("dsip")), NOT_PUBLISHED);
  assert.equal(valueOf(row("cas"), by("dsip")), NOT_PUBLISHED);
});

test("top values and differences", () => {
  const pair = [by("bpc-157"), by("tb-500")];
  assert.deepEqual([...topValues(pair).purity], ["tb-500"]);
  assert.deepEqual([...topValues(pair).perMg], ["bpc-157"]);
  assert.equal(topValues([by("bpc-157")]).purity.size, 0);
  assert.equal(topValues([by("dsip"), by("ghk-cu")]).purity.size, 0);
  assert.equal(isSame(row("form"), pair), true);
  assert.equal(isSame(row("price"), pair), false);
});

test("the CSV has every row, quoted", () => {
  const lines = toCsv([{ ...by("bpc-157"), name: 'A "b", c' }]).split("\r\n");
  assert.equal(lines[0], '"Specification","A ""b"", c"');
  assert.equal(lines.length, 1 + GROUPS.length + GROUPS.flatMap((group) => group.rows).length);
});
