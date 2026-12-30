/*
 * Old WordPress addresses -> the matching storefront page (Voltera pattern),
 * so bookmarks, search results and partner links keep working after cutover.
 * Query strings (?ref=, utm_*) are carried over by Next. First match wins.
 *
 * NOT ACTIVE. These are served only when OLD_LINKS=on, which must be set only
 * for the cutover, with the owner's approval (CLAUDE.md §2, §9, R6). They only
 * ever redirect requests that reach this Next.js app; they never change
 * anything on WordPress.
 *
 * Sources: WordPress permalinks /products/<slug>/ and /product-category/<slug>/
 * (Store API snapshot), and the public page paths linked from the live site's
 * own pages (read once, read-only). Paths the storefront serves under the same
 * name (/shop, /verify, /wholesale, /affiliates, /peak-lab-standard,
 * /disclaimer) need no entry.
 */

const CATEGORY_TABS = ["glps", "peptides", "blends", "sprays", "supplies"];

/* WordPress path -> storefront path. */
const MOVED = [
  // Products and categories. ":rest*" keeps anything after the slug.
  ["/products/:slug/:rest*", "/product/:slug"],
  ...CATEGORY_TABS.map((slug) => [`/product-category/${slug}/:rest*`, `/shop?category=${slug}`]),
  ["/product-category/new-arrivals/:rest*", "/shop?category=new"],
  ["/product-category/memberships/:rest*", "/membership"],
  ["/product-category/:rest*", "/shop"],
  ["/product-tag/:rest*", "/shop"],
  ["/shop/page/:rest*", "/shop"],

  // Certificates
  ["/certificate-of-analysis/:rest*", "/coa"],

  // Account (WooCommerce My Account endpoints)
  ["/my-account/orders/:rest*", "/account/orders"],
  ["/my-account/view-order/:rest*", "/account/orders"],
  ["/my-account/downloads/:rest*", "/account/downloads"],
  ["/my-account/edit-address/:rest*", "/account/addresses"],
  ["/my-account/edit-account/:rest*", "/account/details"],
  ["/my-account/payment-methods/:rest*", "/account/payment-methods"],
  ["/my-account/lost-password/:rest*", "/account/lost-password"],
  ["/my-account/:rest*", "/account"],

  // Pages and policies
  ["/about-me/:rest*", "/about"],
  ["/contact-us/:rest*", "/contact"],
  ["/members/:rest*", "/membership"],
  ["/peak-lab-rewards/:rest*", "/rewards"],
  ["/terms-of-use/:rest*", "/terms"],
  ["/privacy-policy-2/:rest*", "/privacy"],
  ["/shipping-delivery-policy/:rest*", "/shipping"],
];

/*
 * NVM Headless Core's default storefront paths (path_defaults(), v2.3.13) that
 * this storefront names differently. WordPress builds links with these (e.g.
 * policy links), so they are always on: they only redirect inside this app.
 */
export const NVM_PATH_ALIASES = [
  ["/contact-us", "/contact"],
  ["/privacy-policy", "/privacy"],
  ["/terms-and-conditions", "/terms"],
  ["/shipping-returns-policy", "/shipping"],
];

// Sign-in addresses WordPress sends people to; here they are all under /account. Always on.
const SIGN_IN_ALIASES = [
  { source: "/login", destination: "/account" },
  { source: "/register", destination: "/account" },
  // A password-reset link from a WordPress email carries its key.
  { source: "/lost-password", has: [{ type: "query", key: "key" }], destination: "/account/reset-password" },
  { source: "/lost-password", destination: "/account/lost-password" },
];

/*
 * Products that got their earlier address back in WooCommerce, because Google ranks it: the address used in between
 * leads there for good. Always on. [address in between, address now]
 */
const PRODUCTS_MOVED = [
  ["mt-2-melanotan-2-10mg-research-atomizer", "mt-2-melanotan-2-10mg-spray"], // 31 Dec 2026
];

export function movedProducts() {
  return PRODUCTS_MOVED.map(([from, to]) => ({ source: `/product/${from}`, destination: `/product/${to}`, permanent: true }));
}

export function nvmPathAliases() {
  return [
    ...NVM_PATH_ALIASES.map(([source, destination]) => ({ source, destination, permanent: false })),
    ...SIGN_IN_ALIASES.map((alias) => ({ ...alias, permanent: false })),
  ];
}

export function oldLinkRedirects() {
  return [
    // A password-reset link from a WooCommerce email.
    {
      source: "/my-account/lost-password",
      has: [{ type: "query", key: "key" }],
      destination: "/account/reset-password",
      permanent: true,
    },
    // WordPress's search: /?s=bpc&post_type=product
    {
      source: "/",
      has: [{ type: "query", key: "s", value: "(?<term>.+)" }],
      destination: "/shop?search=:term",
      permanent: true,
    },
    ...MOVED.map(([source, destination]) => ({ source, destination, permanent: true })),
  ];
}
