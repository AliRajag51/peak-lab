import { useSite } from "./SiteContext";
import { products } from "./data/products";
import { lineTotal, nextTier, tierFor, hasVolume } from "./data/pricing";

// The cart as priced lines, shared by the drawer, cart page and checkout.
export default function useCartLines() {
  const { cart } = useSite();
  const lines = Object.entries(cart).flatMap(([key, quantity]) => {
    const [id, size] = key.split("|");
    const product = products.find((item) => item.id === id);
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
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const saved = lines.reduce((sum, line) => sum + line.full - line.total, 0);
  return { lines, subtotal, saved };
}
