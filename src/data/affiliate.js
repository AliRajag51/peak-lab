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

// The commission rate the programme page advertises (client copy).
export const COMMISSION = 0.15;
