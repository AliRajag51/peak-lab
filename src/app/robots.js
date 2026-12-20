import { SITE_URL } from "@/lib/seo";

/*
 * Only the real storefront domain may be indexed. Local runs and preview
 * deployments (any other SITE_URL) ask crawlers to stay out entirely.
 */
const LIVE = "https://www.peaklabpeptides.com";

export default function robots() {
  if (SITE_URL !== LIVE) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/checkout", "/account", "/cart", "/affiliate-area"] }],
    sitemap: `${LIVE}/sitemap.xml`,
    host: LIVE,
  };
}
