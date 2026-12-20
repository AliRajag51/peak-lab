import "server-only";
import { companionApi } from "../wp/store-api";

/*
 * Peak Lab Rewards balance for the signed-in customer.
 *
 * Production rules (peak-lab-credit v3.9.1, read 2026-12-20): ledger in user
 * meta _peak_lab_balance_ledger, 100 points = $1, 1,000-point minimum, 90-day
 * expiry, earned when an order is Completed (5% Zelle, 2% otherwise), applied
 * automatically at checkout as a negative fee — only for a logged-in WordPress
 * user, i.e. at the native checkout after the handoff, never in Store API cart
 * totals. The storefront therefore displays the balance; it never computes or
 * applies a discount.
 *
 * REWARDS_SOURCE
 *   fixture (default) — a clearly marked sample balance for local UI work.
 *   companion         — POST /wp-json/peaklab/v1/me/rewards on an ISOLATED test
 *                       WordPress (refused against production by the guard).
 */

export const REWARDS_RULES = Object.freeze({
  pointsRate: 100,
  minRedeem: 1000,
  expiryDays: 90,
  earnRates: { zelle: 0.05, other: 0.02 },
});

const FIXTURE = {
  points: 1250,
  dollars: 12.5,
  points_rate: 100,
  min_redeem: 1000,
  next_expiry: null,
  entries: [],
};

export async function getRewards(auth) {
  const source = String(process.env.REWARDS_SOURCE || "fixture").toLowerCase();
  if (source === "companion") {
    if (!auth) return null;
    return { source, ...(await companionApi("/me/rewards", { auth })) };
  }
  return { source: "fixture", sample: true, ...FIXTURE };
}
