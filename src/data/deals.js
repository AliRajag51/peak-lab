import { savePercent } from "./pricing.js";
import { PROMO, promoLive } from "./promos.js";

/*
 * The Deals page (/deals): which offers it shows and in what words. Prices, sizes, stock
 * and percentages always come from the live WooCommerce catalogue, never from here.
 */

// The products shown as deal cards, by WooCommerce slug. One that is gone or no longer
// on sale is left out by itself.
export const DEAL_SLUGS = [
  "glp-4-eloralintide",
  "bpc-157",
  "glp-3",
  "wolverine-stack-bpc-157-tb-500",
  "glow-70mg",
  "bacteriostatic-water",
];
export const EXAMPLE_SLUG = "bpc-157"; // "How the savings stack"
export const VOLUME_SLUG = "glp-4-eloralintide"; // the volume pricing calculator

// The page's filter groups, from the storefront's own categories.
export const dealGroup = (product) =>
  product.category === "blends" ? "blends" : product.category === "supplies" ? "supplies" : "peptides";
export const GROUP_NAMES = { peptides: "Peptides", blends: "Blends and stacks", supplies: "Supplies" };

export const onSale = (product) => product.sizes.some((size) => savePercent(size) > 0);

export const dealProducts = (products, slugs = DEAL_SLUGS) =>
  slugs.map((slug) => products.find((product) => product.id === slug)).filter((product) => product && onSale(product));

/** How far the sale reaches: products on sale, the smallest and largest saving, and the most common one. */
export function saleSummary(products) {
  const discounted = products.filter(onSale);
  const percents = discounted.flatMap((product) => product.sizes.map(savePercent)).filter(Boolean);
  if (!percents.length) return null;
  const count = new Map();
  for (const percent of percents) count.set(percent, (count.get(percent) || 0) + 1);
  const [usual, times] = [...count].sort((a, b) => b[1] - a[1])[0];
  return {
    products: discounted.length,
    of: products.length,
    from: Math.min(...percents),
    to: Math.max(...percents),
    // Named only when it really is what most sizes are marked down by.
    usual: times > percents.length / 2 ? usual : null,
    full: products.filter((product) => !onSale(product)).map((product) => product.name),
  };
}

// Codes that have ended (client's list, 28 Dec 2026).
const ENDED = [
  { code: "GMONDAY", offer: "20% off", ended: "December 16, 2026" },
  { code: "PK54GFT", offer: "$54 off orders of $180 or more", ended: "December 12, 2026" },
];
export const endedCodes = (now) =>
  promoLive(now)
    ? ENDED
    : [{ code: PROMO.code, offer: `An extra ${PROMO.percent}% off the sale price`, ended: PROMO.endsDay }, ...ENDED];

/** Questions on the page and in its structured data (src/lib/seo.js). */
export function dealQuestions(now) {
  const { code } = PROMO;
  return [
    [`Can I use ${code} with another promo code?`, `No. ${code} is limited to one code per order.`],
    ["Does volume pricing work on top of the sale price?", "Yes. Volume pricing applies on its own when you add 3, 5, or 10 or more vials of the same size, on top of the sale price."],
    [`Can I use ${code} with volume pricing?`, `No. ${code} takes nothing off vials that already have volume pricing, or off 10-vial kits. It still works on the other products in your cart.`],
    [
      `When does ${code} end?`,
      promoLive(now) ? `${PROMO.endsText}. After that the code no longer works at checkout.` : `${code} ended on ${PROMO.endsText}.`,
    ],
    ["Can I return a product bought on sale?", "No. All sales are final once an order ships. You can ask to cancel before shipment, and you can file a claim for a damaged or incorrect shipment within 48 hours of delivery."],
  ];
}
