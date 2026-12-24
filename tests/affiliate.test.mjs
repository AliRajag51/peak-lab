import test from "node:test";
import assert from "node:assert/strict";
import { commissionFor, commissionTier } from "../src/data/affiliate.js";

test("affiliate tiers: 15% to $5,000, 20% to $20,000, 25% above", () => {
  assert.equal(commissionTier(0).percent, 15);
  assert.equal(commissionTier(4999).percent, 15);
  assert.equal(commissionTier(5000).percent, 20);
  assert.equal(commissionTier(19999).percent, 20);
  assert.equal(commissionTier(20000).percent, 25);
});

test("each rate applies only to the sales inside its tier", () => {
  assert.equal(commissionFor(0), 0);
  assert.equal(commissionFor(2500), 375);
  assert.equal(commissionFor(5000), 750);
  assert.equal(commissionFor(10000), 1750);
  assert.equal(commissionFor(20000), 3750);
  assert.equal(commissionFor(30000), 6250);
});
