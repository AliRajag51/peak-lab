import { useSite } from "./SiteContext";
import { findProduct } from "./data/products";
import { lineTotal, nextTier, tierFor, hasVolume } from "./data/pricing";
import { beforeMemberDiscount } from "./data/member";
import { codesOnCart } from "./data/codes";
import { FREE_GIFT } from "./data/rewards";

/*
 * The cart as priced lines, in the shape the approved drawer, cart page and
 * order summary have always used. Lines, quantities and unit prices come from
 * WooCommerce (via /api/cart and src/lib/wp/cart.js normalizeCart). Volume
 * pricing and the free BAC water are then shown on top, on the storefront only:
 * WooCommerce does not have them yet (see src/data/pricing.js). The member
 * discount is WooCommerce's own (see src/data/member.js).
 *
 *   total   the lower of WooCommerce's line total and the volume price, so a
 *           discount WooCommerce already applied is never stacked. For members
 *           a bulk line gets the volume price only, without the 20%
 *           (22 Dec 2026); the 20% applies to lines without a bulk deal.
 *   full    WooCommerce's unit price × quantity
 *   gift    a $0 line WooCommerce added, or the free BAC water from $450
 *   memberSaved  the 20% WooCommerce takes off for members (membership in the
 *           cart, or an active member), shown as its own row. Line prices are
 *           shown before it.
 */
export default function useCartLines() {
  const { cart, edits = {} } = useSite();

  const lines = [];
  let gift = null;
  let memberTotal = 0;
  const withMembership = cart.items.some(
    (item) => item.slug && findProduct(item.slug)?.category === "membership"
  );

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
    // Before coupons: the order summary lists those on their own rows.
    const charged = { unit: item.unitPrice ?? size?.price ?? 0, subtotal: item.lineSubtotal ?? item.lineTotal, rate: 0 };
    const volumeLine = product.sizes.length > 0 && hasVolume(product);
    // WooCommerce already charged the volume price (Peak Lab Deals): nothing of the member 20% is in it.
    const chargedVolume =
      volumeLine && size?.price != null &&
      Math.abs(charged.subtotal - lineTotal(product, size.price, item.quantity)) <= 0.01 * item.quantity + 0.01 &&
      Math.abs(charged.subtotal - size.price * item.quantity) > 0.01;
    const list = item.free || product.category === "membership" || chargedVolume
      ? charged
      : beforeMemberDiscount({
          unitPrice: charged.unit,
          subtotal: charged.subtotal,
          quantity: item.quantity,
          listPrice: size?.price ?? null,
          withMembership,
        });
    const variant = {
      ...size,
      size: item.variantLabel || size?.size || "",
      price: list.unit,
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
    const volume = product.sizes.length > 0 && hasVolume(product);
    const store = list.subtotal;
    const volumeTotal = volume ? lineTotal(product, variant.price, item.quantity) : store;
    let total = Math.min(store, volumeTotal);
    if (list.rate) {
      // A member: a bulk line gets the volume price only; the 20% is for lines without a bulk deal.
      if (volumeTotal < store - 0.004) total = volumeTotal;
      else {
        total = store;
        memberTotal += store - charged.subtotal;
      }
    }
    // A change WooCommerce has not answered yet: the new quantity shows at once, the price waits.
    const wanted = edits[item.key];
    lines.push({
      key: item.key,
      shown: wanted && wanted > 0 ? wanted : item.quantity,
      pending: wanted !== undefined && wanted !== item.quantity,
      removing: wanted === 0,
      product,
      variant,
      quantity: item.quantity,
      total,
      full,
      tier: volume ? tierFor(item.quantity) : null,
      next: volume ? nextTier(product, item.quantity) : null,
      // What WooCommerce's codes took off this line (see src/data/codes.js).
      code: Math.max(0, (item.lineSubtotal ?? item.lineTotal) - item.lineTotal),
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
  const memberSaved = Math.round(memberTotal * 100) / 100;
  const subtotal =
    Math.round((lines.reduce((sum, line) => sum + line.total, 0) - memberSaved) * 100) / 100;
  const saved = lines.reduce((sum, line) => sum + Math.max(0, line.full - line.total), 0);

  // The free BAC water that comes with larger orders, as a $0 line.
  const bac = !gift && goods >= FREE_GIFT.at ? findProduct(FREE_GIFT.product) : null;
  if (bac) {
    gift = {
      key: "gift",
      name: `${bac.name}, free gift`,
      size: FREE_GIFT.size.replace("ml", "mL"),
      image: (bac.sizes.find((s) => s.size === FREE_GIFT.size) || bac.sizes[0])?.image || bac.image,
      quantity: 1,
      total: 0,
      gift: true,
    };
  }

  const codes = codesOnCart(lines, cart.coupons);
  // WooCommerce priced the cart as a member's without a membership in it: a signed-in member.
  const isMember = !membership && memberTotal > 0;

  return { lines, goods, membership, memberSaved, subtotal, saved, gift, codes, isMember };
}
