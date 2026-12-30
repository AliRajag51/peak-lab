import test from "node:test";
import assert from "node:assert/strict";
import { hasVolume, lineTotal, nextTier, tierFor } from "../src/data/pricing.js";
import { readFileSync } from "node:fs";
import { REWARDS, shippingFor } from "../src/data/rewards.js";

const vial = { category: "glps" };

test("volume tiers: 3 = 15% off, 5 = 1 free, 10+ = 40% off", () => {
  assert.equal(lineTotal(vial, 100, 1), 100);
  assert.equal(lineTotal(vial, 100, 3), 255);
  assert.equal(lineTotal(vial, 100, 5), 400);
  assert.equal(lineTotal(vial, 100, 10), 600);
  assert.equal(lineTotal(vial, 62.71, 10), 376.3);
  assert.equal(tierFor(12).saving, "40% off");
  assert.equal(nextTier(vial, 5).min, 10);
  assert.equal(nextTier(vial, 10), null);
});

test("kits, atomizers and memberships get no volume pricing", () => {
  assert.equal(hasVolume({ category: "sprays" }), false);
  assert.equal(hasVolume({ category: "kits", volume: false }), false);
  assert.equal(lineTotal({ category: "kits", volume: false }, 560, 10), 5600);
});

test("order rewards at $200, $450 and $800", () => {
  assert.deepEqual(REWARDS.map((reward) => reward.at), [200, 450, 800]);
  assert.equal(REWARDS[1].label, "Free 10 mL BAC"); // the size Peak Lab Deals adds in WooCommerce
  // The amount WooCommerce adds the free water at is the one the meter shows.
  const plugin = readFileSync(new URL("../integrations/wordpress/peak-lab-deals.php", import.meta.url), "utf8");
  assert.equal(Number(plugin.match(/GIFT_MIN\s*=\s*([\d.]+)/)[1]), REWARDS.find((r) => r.key === "bac").at);
  assert.equal(shippingFor(199.99), null);
  assert.equal(shippingFor(200), "Free 2-Day Air");
  assert.equal(shippingFor(800), "Free next business day");
});
