import { useSite } from "./SiteContext";
import { findProduct, MEMBER_DISCOUNT } from "./data/products";
import { lineTotal, nextTier, tierFor, hasVolume } from "./data/pricing";
import { FREE_GIFT } from "./data/rewards";

// The cart as priced lines, shared by the drawer, cart page and checkout.
export default function useCartLines() {
  const { cart } = useSite();
  const lines = Object.entries(cart).flatMap(([key, quantity]) => {
    const [id, size] = key.split("|");
    const product = findProduct(id);
    if (!product || quantity <= 0) return [];
    const variant = product.sizes.find((s) => s.size === size) || product.sizes[0];
    return {
      key,
      product,
      variant,
      quantity,
      total: lineTotal(product, variant.price, quantity),
      full: variant.price * quantity,
      tier: hasVolume(product) ? tierFor(quantity) : null,
      next: nextTier(product, quantity),
    };
  });
  const membership = lines.find((line) => line.product.category === "membership") || null;
  // Products only, after volume pricing. Shipping and order rewards go by this.
  const goods = lines
    .filter((line) => line !== membership)
    .reduce((sum, line) => sum + line.total, 0);
  const memberSaved = membership ? Math.round(goods * MEMBER_DISCOUNT * 100) / 100 : 0;
  const subtotal = goods - memberSaved + (membership?.total || 0);
  const saved = lines.reduce((sum, line) => sum + line.full - line.total, 0);

  // The free BAC water that comes with larger orders, as a $0 line.
  const bac = findProduct(FREE_GIFT.product);
  const gift =
    goods >= FREE_GIFT.at && bac
      ? {
          key: "gift",
          name: `${bac.name}, free gift`,
          size: FREE_GIFT.size.replace("ml", "mL"),
          image: (bac.sizes.find((s) => s.size === FREE_GIFT.size) || bac.sizes[0]).image,
          quantity: 1,
          total: 0,
          gift: true,
        }
      : null;

  return { lines, goods, membership, memberSaved, subtotal, saved, gift };
}
