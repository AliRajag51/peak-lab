/*
 * The affiliate programme runs on WordPress (AffiliatePress Pro + Coupon Code):
 * sign-up, login, the affiliate dashboard, links, coupons, commissions and
 * payouts all stay there. The storefront's programme page links to those
 * WordPress pages; it has no affiliate data of its own (no sample figures).
 * At go-live, change WORDPRESS if WordPress moves to another address.
 */
const WORDPRESS = "https://peaklabpeptides.com";

export const AFFILIATE = {
  program: "/affiliates",
  register: `${WORDPRESS}/affiliate-signup/`,
  login: `${WORDPRESS}/affiliate-panel/`,
  area: `${WORDPRESS}/affiliate-panel/`,
  terms: "/affiliate-terms",
};

// Commission tiers the programme page advertises (client request, 2026-12-25).
// ADVERTISED ONLY: AffiliatePress on WordPress calculates what affiliates are paid.
// Set the same tiers up there before this goes live (R21 in
// docs/production-requirements.md). Each rate applies to the sales inside its
// tier, as in AffiliatePress: a higher rate never changes earlier sales.
// Sales are counted per month; tiers restart every month (client, 2026-12-25).
export const COMMISSION_TIERS = [
  { from: 0, percent: 15, label: "$0\u2013$5,000" },
  { from: 5000, percent: 20, label: "$5,000\u2013$20,000" },
  { from: 20000, percent: 25, label: "$20,000+" },
];

// The page says "Instant approval" (client request, 2026-12-29). True only while WordPress has
// WooCommerce > Affiliate Program > Settings > "Approve new affiliates automatically" ticked.
// Set this to false if it is not: every mention on the page then goes.
export const INSTANT_APPROVAL = true;

export const commissionTier = (sales) =>
  COMMISSION_TIERS.findLast((tier) => sales >= tier.from) || COMMISSION_TIERS[0];

export const commissionFor = (sales) =>
  COMMISSION_TIERS.reduce((total, { from, percent }, index) => {
    const upTo = COMMISSION_TIERS[index + 1]?.from ?? Infinity;
    return total + (Math.max(0, Math.min(sales, upTo) - from) * percent) / 100;
  }, 0);
