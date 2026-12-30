/*
 * Delivery prices as WooCommerce offers them in the cart (read from a US address on 31 Dec 2026). WooCommerce only
 * gives them for a cart with an address, so unlike product prices they are written here: change them when the
 * shipping zones in WooCommerce change. The free-shipping amount is read live (FREE_SHIPPING in rewards.js).
 */
export const DELIVERY = {
  standard: 15, // Standard Shipping (5 business days)
  twoDay: 25, // 2-Day Air
  overnight: 49, // Next Business Day
};
