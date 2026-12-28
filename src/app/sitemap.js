import { getStorefrontCatalog } from "@/lib/wp/catalog";
import { certificates } from "@/data/certificates";
import { SITE_URL } from "@/lib/seo";
import { getPosts } from "@/lib/wp/posts";

/* Public storefront pages, products (WooCommerce catalogue) and COA records. */
const PAGES = [
  "", "shop", "deals", "compare", "coa", "verify", "about", "peak-lab-standard", "contact", "wholesale", "affiliates",
  "membership", "rewards", "reviews", "faq", "track-order", "terms", "privacy", "disclaimer", "refunds",
  "shipping", "guarantee", "quality", "blog",
];

export default async function sitemap() {
  const catalog = await getStorefrontCatalog();
  const products = (catalog?.products || []).filter((product) => product.category !== "membership");
  const posts = await getPosts().catch(() => []);
  return [
    ...PAGES.map((page) => ({ url: `${SITE_URL}/${page}`, changeFrequency: "weekly", priority: page ? 0.6 : 1 })),
    ...products.map((product) => ({
      url: `${SITE_URL}/product/${product.slug || product.id}`,
      changeFrequency: "daily",
      priority: 0.8,
    })),
    ...posts.map((post) => ({ url: `${SITE_URL}/blog/${post.slug}`, lastModified: post.modified, changeFrequency: "monthly", priority: 0.5 })),
    ...certificates.map((record) => ({ url: `${SITE_URL}${record.url}`, changeFrequency: "monthly", priority: 0.4 })),
  ];
}
