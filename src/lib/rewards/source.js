import "server-only";

/*
 * Peak Lab Rewards balance for the signed-in customer.
 *
 * Production rules (peak-lab-credit v3.9.1, read 2026-12-20): ledger in user
 * meta _peak_lab_balance_ledger, 100 points = $1, 1,000-point minimum, 90-day
 * expiry, earned when an order is Completed, applied automatically at
 * WooCommerce's own checkout as a negative fee for a logged-in customer.
 *
 * WordPress exposes no read route for the balance (neither WooCommerce nor NVM
 * Headless Core), and nothing is installed on WordPress in this phase, so the
 * storefront reports it as unavailable instead of showing a made-up number.
 * Customers still earn and redeem through WordPress's own checkout and the
 * /peak-lab-rewards/ page. See docs/production-requirements.md (R2).
 */

export const REWARDS_RULES = Object.freeze({
  pointsRate: 100,
  minRedeem: 1000,
  expiryDays: 90,
});

export async function getRewards() {
  return { available: false, reason: "no_wordpress_read_route" };
}
