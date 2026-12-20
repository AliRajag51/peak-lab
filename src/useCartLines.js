import { useSite } from "./SiteContext";
import { findProduct } from "./data/products";
import { nextTier, tierFor, hasVolume } from "./data/pricing";

/*
 * The cart as priced lines, in the shape the approved drawer, cart page and
 * order summary have always used. The lines and every amount now come from
 * WooCommerce (via /api/cart and src/lib/wp/cart.js normalizeCart): the
 * storefront no longer prices anything itself.
 *
 *   total   WooCommerce's line total
 *   full    WooCommerce's unit price × quantity, so `full - total` is only a
 *           reduction WooCommerce itself applied to the line
 *   gift    a $0 line WooCommerce added (none unless a store rule adds one)
 *   memberSaved  always 0 here: a member price is already in WooCommerce's line
 */
export default function useCartLines() {
  const { cart } = useSite();

  const lines = [];
  let gift = null;

  for (const item of cart.items) {
    const product = (item.slug && findProduct(item.slug)) || {
      id: item.slug || String(item.id),
      name: item.name,
      url: item.slug ? `/product/${item.slug}` : "/shop",
      image: item.image,
      sizes: [],
    };
    const size =
      product.sizes.find((s) => s.variationId === item.id) ||
      (product.sizes.length === 1 ? product.sizes[0] : null);
    const variant = {
      ...size,
      size: item.variantLabel || size?.size || "",
      price: item.unitPrice ?? size?.price ?? 0,
      image: item.image || size?.image || product.image,
    };

    if (item.free) {
      gift = {
        key: item.key,
        name: `${item.name}, free gift`,
        size: variant.size,
        image: variant.image,
        quantity: item.quantity,
        total: 0,
        gift: true,
      };
      continue;
    }

    const full = Math.round(variant.price * item.quantity * 100) / 100;
    lines.push({
      key: item.key,
      product,
      variant,
      quantity: item.quantity,
      total: item.lineTotal,
      full,
      // "15% off applied" only when WooCommerce really charged the line less.
      tier: product.sizes.length && hasVolume(product) && full - item.lineTotal > 0.004 ? tierFor(item.quantity) : null,
      next: product.sizes.length ? nextTier(product, item.quantity) : null,
      // Used by the order summary's item list.
      name: product.name,
      size: variant.size,
      image: variant.image,
    });
  }

  const membership = lines.find((line) => line.product.category === "membership") || null;
  const goods = lines
    .filter((line) => line !== membership)
    .reduce((sum, line) => sum + line.total, 0);
  const memberSaved = 0;
  const subtotal = Math.round(lines.reduce((sum, line) => sum + line.total, 0) * 100) / 100;
  const saved = lines.reduce((sum, line) => sum + Math.max(0, line.full - line.total), 0);

  return { lines, goods, membership, memberSaved, subtotal, saved, gift };
}
