/*
 * Can this size be bought? WooCommerce refuses a sold-out one, and a size that is not priced yet (entered at $0, for
 * example one still to come) must never look like it is free.
 */
export const canBuy = (size) => size?.inStock !== false && size?.price > 0;
export const hasPrice = (size) => size?.price > 0;

/*
 * Devin's three options (31 Dec 2026), chosen in WordPress with the plugin Peak Lab Stock Options:
 *   "out"        out of stock, no backorders
 *   "testing"    out of stock, in testing, no backorders
 *   "backorder"  out of stock, but it can be ordered
 * null: on sale as usual.
 */
export const stockState = (size) => (canBuy(size) ? size.stock || null : size?.stock === "testing" ? "testing" : "out");

/** The day a size on backorder is expected to ship again: "January 15, 2027", short "Jan 15". Empty when none is given. */
export function shipDay(size, short = false) {
  if (stockState(size) !== "backorder" || !size.ships) return "";
  const day = new Date(`${size.ships}T12:00:00Z`);
  if (Number.isNaN(day.getTime())) return "";
  return day.toLocaleDateString("en-US", short ? { month: "short", day: "numeric", timeZone: "UTC" } : { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** A cart line's words about a backorder. */
export const backorderText = (size) => `On backorder${shipDay(size) ? `, ships around ${shipDay(size, true)}` : ""}`;

/** The size a card or page opens on: the first one that can be bought. */
export const openingSize = (sizes) => Math.max(0, sizes.findIndex(canBuy));

const plain = (text) => String(text || "").toLowerCase().replace(/\s+/g, "");
/** The size named in a link (?size=10mg), or -1. */
export const sizeNamed = (sizes, name) => (name ? sizes.findIndex((size) => plain(size.size) === plain(name)) : -1);

export const NOTIFY_ID = "notify-me";
/** The product page, open on this size, with the "Notify me" box in view. */
export const notifyHref = (product, size) => `${product.url}?size=${encodeURIComponent(plain(size.size))}#${NOTIFY_ID}`;
