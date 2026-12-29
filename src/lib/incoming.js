/*
 * Selections on their way into the cart. The shopper sees them at once, marked "Adding…" and without a price; every
 * price, stock check and total is still WooCommerce's answer (src/SiteContext.jsx).
 */

/** How many more of this cart line are on their way. */
export function comingFor(incoming, line) {
  if (!line || line.free) return 0;
  return incoming.reduce((sum, item) => (item.id === line.id ? sum + item.quantity : sum), 0);
}

/** The ones that get a row of their own: not in the cart yet. */
export function newArrivals(incoming, items) {
  return incoming.filter((item) => !items.some((line) => line.id === item.id && !line.free));
}
