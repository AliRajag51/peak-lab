import { getStorefrontCatalog } from "@/lib/wp/catalog";
import { certificates } from "@/data/certificates";
import { SITE_URL } from "@/lib/seo";

/* Public storefront pages, products (WooCommerce catalogue) and COA records. */
const PAGES = [
  "", "shop", "coa", "verify", "about", "peak-lab-standard", "contact", "wholesale", "affiliates",
  "membership", "rewards", "reviews", "faq", "track-order", "terms", "privacy", "disclaimer", "refunds",
  "shipping", "guarantee", "quality",
];

export default async function sitemap() {
  const catalog = await getStorefrontCatalog();
  const products = (catalog?.products || []).filter((product) => product.category !== "membership");
  return [
    ...PAGES.map((page) => ({ url: `${SITE_URL}/${page}`, changeFrequency: "weekly", priority: page ? 0.6 : 1 })),
    ...products.map((product) => ({
      url: `${SITE_URL}/product/${product.slug || product.id}`,
      changeFrequency: "daily",
      priority: 0.8,
    })),
    ...certificates.map((record) => ({ url: `${SITE_URL}${record.url}`, changeFrequency: "monthly", priority: 0.4 })),
  ];
}
