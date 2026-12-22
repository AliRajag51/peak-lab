import "server-only";
import { companionAccountApi } from "@/lib/wp/commerce";

/*
 * Peak Lab Rewards for the signed-in customer, read through our companion plugin
 * (POST peaklab/v1/me/rewards), which reads the Peak Lab Credit plugin's own ledger.
 *
 * Rules (peak-lab-credit v3.9.1, read 2026-12-20/22): ledger in user meta
 * _peak_lab_balance_ledger, 100 points = $1, 1,000-point minimum, 90-day expiry,
 * earned when an order is Completed (500 per $100 by Zelle, 200 per $100 by card,
 * 2,500 per friend's first order), applied automatically at WooCommerce's own
 * checkout for a logged-in customer. Until the companion is on WordPress the
 * balance is reported as unavailable instead of a made-up number.
 */

export const REWARDS_RULES = Object.freeze({
  pointsRate: 100,
  minRedeem: 1000,
  expiryDays: 90,
});

const iso = (seconds) => (Number(seconds) > 0 ? new Date(Number(seconds) * 1000).toISOString() : null);

export async function getRewards(auth) {
  let data;
  try {
    data = await companionAccountApi("/me/rewards", { auth });
  } catch (error) {
    if (error?.status === 401) throw error;
    return { available: false, reason: "companion_unavailable" };
  }
  const rate = Number(data?.points_rate) || REWARDS_RULES.pointsRate;
  const entries = (Array.isArray(data?.entries) ? data.entries : []).map((e) => ({
    points: Number(e.points) || 0,
    remaining: Number(e.remaining) || 0,
    earned: iso(e.earned_at),
    expires: iso(e.expires_at),
    order: Number(e.order_id) || null,
    status: e.status === "active" ? "active" : e.status === "used" ? "used" : "expired",
  }));
  const points = Number(data?.points) || 0;
  const minRedeem = Number(data?.min_redeem) || REWARDS_RULES.minRedeem;
  // The plugin's own line under the balance: soonest expiry within 30 days, else how far from the minimum.
  const soon = Date.now() + 30 * 86_400_000;
  const expiring = entries
    .filter((e) => e.status === "active" && e.remaining > 0 && e.expires && Date.parse(e.expires) <= soon)
    .sort((a, b) => Date.parse(a.expires) - Date.parse(b.expires));
  const first = expiring[0];
  return {
    available: true,
    points,
    dollars: Math.round((points / rate) * 100) / 100,
    pointsRate: rate,
    minRedeem,
    nextExpiry: iso(data?.next_expiry),
    expiringSoon: first ? { points: expiring.filter((e) => e.expires === first.expires).reduce((n, e) => n + e.remaining, 0), date: first.expires } : null,
    entries,
  };
}

/** The customer's "Refer & Earn" data (POST peaklab/v1/me/referral), the share link on this storefront. */
export async function getReferral(auth, origin) {
  let data;
  try {
    data = await companionAccountApi("/me/referral", { auth });
  } catch (error) {
    if (error?.status === 401) throw error;
    return { available: false };
  }
  if (!data?.enabled) return { available: true, enabled: false };
  const code = String(data.code || "");
  return {
    available: true,
    enabled: true,
    code,
    link: `${origin}/r/${encodeURIComponent(code)}`,
    discount: Number(data.discount) || 25,
    minimum: Number(data.minimum) || 125,
    reward: Number(data.reward) || 2500,
    worth: Number(data.worth) || 25,
    expiryDays: Number(data.expiry_days) || 90,
    termsUrl: typeof data.terms_url === "string" ? data.terms_url : "",
    stats: {
      clicks: Number(data.stats?.clicks) || 0,
      orders: Number(data.stats?.orders) || 0,
      points: Number(data.stats?.points) || 0,
    },
    recent: (Array.isArray(data.recent) ? data.recent : []).map((r) => ({ friend: String(r.friend || "•••"), status: String(r.status || "Pending"), date: r.date || null })),
  };
}
