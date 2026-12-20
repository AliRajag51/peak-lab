import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activeBatchByCompound,
  compoundOfBatch,
  compoundOfSku,
  isExcludedSku,
} from "../src/lib/coa/batches.js";

// Behaviour documented by the production Batch Verification plugin's README.
const CODES = new Set(["BC", "B12", "HCG", "IGF", "RT", "TR", "SS", "MT", "TSM", "KPV", "KS", "CND", "CP"]);

test("batch numbers yield their compound code", () => {
  assert.equal(compoundOfBatch("BC-202606-001"), "BC");
  assert.equal(compoundOfBatch("b12-202606-001"), "B12");
  assert.equal(compoundOfBatch("COA2880"), null);
  assert.equal(compoundOfBatch("123-202606-001"), null, "pure numeric codes are rejected");
});

test("SKU extraction is longest-match first", () => {
  assert.equal(compoundOfSku("BC10", CODES), "BC");
  assert.equal(compoundOfSku("B1210", CODES), "B12");
  assert.equal(compoundOfSku("HCG5000", CODES), "HCG");
  assert.equal(compoundOfSku("CND10", CODES), "CND");
  assert.equal(compoundOfSku("RT10-10", CODES), "RT", "10-vial kits share the compound batch");
  assert.equal(compoundOfSku("KPV10-1", CODES), "KPV", "atomizers share the compound batch");
  assert.equal(compoundOfSku("DH10", CODES), null);
  assert.equal(compoundOfSku("", CODES), null);
});

test("excluded SKUs never get a batch", () => {
  for (const sku of ["CASE-1", "case-4", "SP-KIT"]) {
    assert.equal(isExcludedSku(sku), true);
    assert.equal(compoundOfSku(sku, new Set(["CASE", "SP"])), null);
  }
});

test("active batch: flagged wins, else newest test date", () => {
  const byCode = activeBatchByCompound([
    { compound: "BC", batch: "BC-202602-001", issued: "2026-02-11", active: false },
    { compound: "BC", batch: "BC-202607-001", issued: "2026-07-23", active: false },
    { compound: "RT", batch: "RT-202601-001", issued: "2026-01-01", active: true },
    { compound: "RT", batch: "RT-202607-001", issued: "2026-07-23", active: false },
  ]);
  assert.equal(byCode.get("BC").batch, "BC-202607-001");
  assert.equal(byCode.get("RT").batch, "RT-202601-001");
});
