import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
import { nvmPathAliases, oldLinkRedirects } from "./src/old-links.js";
import { REPLACED_SLUGS } from "./src/data/merchandising.js";

/** @type {import("next").NextConfig} */
// Owner, 22 Dec 2026: the Vercel address (peak-lab-six.vercel.app) opens the same page on www, and the
// WordPress admin and its sign-in (/wp-admin, /wp-login.php) go to WordPress, as on StrikePoint and NG.
function siteRedirects() {
  const site = (process.env.SITE_URL || "").replace(/\/$/, "");
  const wordpress = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");
  const list = Object.entries(REPLACED_SLUGS).map(([slug, by]) => ({
    source: `/product/${slug}`,
    destination: `/product/${by}`,
    permanent: false,
  }));
  // Hidden 24 Dec 2026: the claims form is only a front-end preview and sends nothing to the team. The page's code
  // stays (src/screens/ClaimsPage.jsx) for when the claims site is online; until then its address opens Contact.
  list.push({ source: "/shipping-claims", destination: "/contact", permanent: false });
  if (wordpress) {
    for (const source of ["/wp-admin", "/wp-admin/:rest*", "/wp-login.php"]) {
      list.push({ source, destination: `${wordpress}${source}`, permanent: false });
    }
  }
  if (/^https:\/\/www\./.test(site)) {
    list.push({
      source: "/:path*",
      has: [{ type: "host", value: "peak-lab-six.vercel.app" }],
      destination: `${site}/:path*`,
      permanent: false,
    });
  }
  return list;
}

const config = {
  // Mirrors Voltera: builds read the cached catalogue rather than many pages
  // asking WordPress at once.
  staticPageGenerationTimeout: 180,
  // Title, description and canonical go into <head> for every visitor and crawler (AI crawlers too), instead of
  // being streamed into a hidden <div> at the top of <body>, which outside scripts could also upset.
  htmlLimitedBots: /.*/,
  experimental: {
    cpus: 2,
    staticGenerationMaxConcurrency: 2,
  },
  images: {
    // Product photography is served by WooCommerce.
    remotePatterns: [
      { protocol: "https", hostname: "peaklabpeptides.com", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "www.peaklabpeptides.com", pathname: "/wp-content/uploads/**" },
    ],
    // Product photos rarely change: keep optimised copies for 30 days so the
    // live host is asked for each file about once a month at most.
    minimumCacheTTL: 2592000,
  },
  // The SEO 301 map from the WordPress URLs (src/old-links.js) is served only
  // with OLD_LINKS=on, for the approved cutover. NVM's default path names are
  // always aliased. Redirects here only affect this Next.js app, never WordPress.
  async redirects() {
    return [...siteRedirects(), ...(process.env.OLD_LINKS === "on" ? oldLinkRedirects() : []), ...nvmPathAliases()];
  },
};

export default (phase) => ({
  ...config,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
