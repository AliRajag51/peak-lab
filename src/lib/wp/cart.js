import { decodeText } from "../catalog/text.js";
import { mediaUrl } from "../catalog/map.js";

/*
 * WooCommerce Store API cart -> the shape the storefront renders. Ported from
 * Voltera's src/lib/wp/cart.js without its kit / BOGO / gift plugin fields
 * (Voltera business rules that Peak Lab does not have).
 *
 * Every figure comes from WooCommerce. Store API amounts are integer strings in
 * the currency's minor unit ("5599" = $55.99); nothing here re-computes a
 * price, discount, shipping or tax — it only converts units.
 */

function toMajor(value, minorUnit = 2) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return number / 10 ** minorUnit;
}

/** Peak Lab's WordPress permalinks are /products/<slug>/ (Voltera: /product/). */
export function slugFromPermalink(permalink = "") {
  const match = String(permalink).match(/\/products?\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function variantLabel(item) {
  return (item.variation || [])
    .map((row) => row?.value)
    .filter(Boolean)
    .map((value) =>
      decodeText(value).replace(/(\d+(?:\.\d+)?)\s*(mg|ml|mcg|iu)\b/gi, (_, amount, unit) =>
        `${amount} ${unit.toLowerCase() === "iu" ? "IU" : unit.toLowerCase()}`,
      ),
    )
    .join(" / ");
}

const isGift = (item, minor) =>
  toMajor(item.prices?.price, minor) === 0 &&
  (toMajor(item.prices?.regular_price, minor) ?? 0) > 0 &&
  !(toMajor(item.totals?.line_subtotal, minor) > 0);

export const EMPTY_CART = Object.freeze({
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  shipping: null,
  tax: 0,
  total: 0,
  fees: [],
  coupons: [],
  needsShipping: true,
  currency: "USD",
});

export function normalizeCart(cart) {
  if (!cart || typeof cart !== "object" || Array.isArray(cart)) return { ...EMPTY_CART };

  const totals = cart.totals || {};
  const minor = Number.isInteger(totals.currency_minor_unit) ? totals.currency_minor_unit : 2;
  const amount = (value) => toMajor(value, minor);

  const items = (cart.items || []).map((item) => {
    const itemMinor = Number.isInteger(item.prices?.currency_minor_unit) ? item.prices.currency_minor_unit : minor;
    const unitPrice = toMajor(item.prices?.price, itemMinor);
    const regular = toMajor(item.prices?.regular_price, itemMinor);
    const maximum = Number(item.quantity_limits?.maximum);
    const quantity = Number(item.quantity) || 0;
    const lineSubtotal = toMajor(item.totals?.line_subtotal, itemMinor);
    const lineTotal = toMajor(item.totals?.line_total, itemMinor) ?? 0;
    // What the line would cost at the regular price, when WooCommerce sells it lower.
    const was = Math.max(lineSubtotal ?? 0, regular != null ? regular * quantity : 0);
    const wasTotal = was > lineTotal + 0.004 ? Math.round(was * 100) / 100 : null;
    const image = item.images?.[0]?.thumbnail || item.images?.[0]?.src || null;

    return {
      key: item.key,
      id: item.id,
      slug: slugFromPermalink(item.permalink),
      name: decodeText(item.name),
      sku: item.sku || "",
      variantLabel: variantLabel(item),
      image: mediaUrl(image, 384),
      quantity,
      unitPrice,
      regularPrice: regular != null && unitPrice != null && regular > unitPrice ? regular : null,
      lineSubtotal,
      lineTotal,
      wasTotal,
      // A gift WooCommerce prices at $0, not a line a code or credit happens to cover in full.
      free: isGift(item, itemMinor),
      maxStock: Number.isFinite(maximum) && maximum > 0 && maximum < 9999 ? maximum : null,
      editable: item.quantity_limits?.editable !== false,
    };
  });

  return {
    items,
    // What the shopper chose: the free gift is not counted.
    itemCount: items.reduce((sum, item) => sum + (item.free ? 0 : item.quantity), 0),
    subtotal: amount(totals.total_items) ?? 0,
    discount: amount(totals.total_discount) ?? 0,
    shipping: amount(totals.total_shipping),
    tax: amount(totals.total_tax) ?? 0,
    total: amount(totals.total_price) ?? 0,
    // Fees WooCommerce adds (e.g. Route shipping protection) — shown, never guessed.
    fees: (cart.fees || [])
      .map((fee) => ({
        key: fee.key || fee.name,
        name: decodeText(fee.name || "Fee"),
        amount: toMajor(fee.totals?.total, minor) ?? 0,
      }))
      .filter((fee) => fee.amount !== 0),
    coupons: (cart.coupons || []).map((coupon) => ({
      code: coupon.code,
      type: coupon.discount_type || "percent",
      discount: toMajor(coupon.totals?.total_discount, minor) ?? 0,
    })),
    needsShipping: cart.needs_shipping !== false,
    currency: totals.currency_code || "USD",
  };
}
