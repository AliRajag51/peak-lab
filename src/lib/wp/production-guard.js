/*
 * Production protection, enforced in code (CLAUDE.md §6.0, owner decision of
 * 2026-12-21).
 *
 * The storefront talks to the live Peak Lab WordPress only through what is
 * already installed there (WooCommerce Store API, NVM Headless Core 2.3.13)
 * and changes nothing on WordPress. Every request to a production host passes
 * through assertAllowed():
 *
 *  Always allowed (anonymous, read-only, what any visitor can fetch):
 *    - GET /wp-json/wc/store/v1/products…      catalogue
 *    - GET /certificate-of-analysis/           COA library page
 *    - GET /wp-json/nvm/v1/shipping-rule       free-shipping threshold
 *    - GET /wp-json/peaklab/v1/promo           when the advertised sale code ends
 *    - GET /wp-json/wp/v2/pages?slug=…         published page text
 *
 *  Only with ALLOW_LIVE_SESSIONS=on (owner accepts real customer accounts and
 *  normal WooCommerce cart sessions, exactly like the WordPress site itself):
 *    - Store API cart routes (GET/POST /wp-json/wc/store/v1/cart…, and DELETE
 *      /cart/items to empty the cart), never
 *      /checkout: orders are placed only on WooCommerce's own checkout page.
 *    - NVM Headless Core account routes listed in LIVE_BRIDGE_ROUTES.
 *
 *  Never allowed against production, whatever the switch says:
 *    - Store API /checkout (would place orders), batch and anything else.
 *    - Without LIVE_CHECKOUT=on (go-live switch): NVM handoff-code / confirm-handoff /
 *      redeem-code / redeem-auth and the contact relay. With it they are allowed. Before that: these
 *      need a WordPress setting (Frontend URL or NVM_BRIDGE_DEV_ORIGINS) that
 *      is not changed in this phase. Checkout opens at go-live.
 *    - Any other NVM route (contact relay, downloads, payment methods, …).
 */

const DEFAULT_PRODUCTION_HOSTS = ["peaklabpeptides.com", "www.peaklabpeptides.com"];

export function productionHosts() {
  const extra = String(process.env.PRODUCTION_WP_HOSTS || "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_PRODUCTION_HOSTS, ...extra]);
}

export function isProductionUrl(url) {
  try {
    return productionHosts().has(new URL(url).hostname.toLowerCase());
  } catch {
    // An unparsable target is never trusted.
    return true;
  }
}

/** Go-live switch (owner, 22 Dec 2026): checkout hand-off to WooCommerce and the contact relay on the live store. */
export function liveCheckoutAllowed() {
  return String(process.env.LIVE_CHECKOUT || "").trim().toLowerCase() === "on";
}
// The NVM routes the hand-off and the contact form use; allowed on production only with LIVE_CHECKOUT=on.
export const LIVE_CHECKOUT_ROUTES = new Set(["handoff-code", "confirm-handoff", "redeem-code", "redeem-auth", "contact"]);

/** Owner switch: real carts and customer accounts on the live store. */
export function liveSessionsAllowed() {
  return String(process.env.ALLOW_LIVE_SESSIONS || "").trim().toLowerCase() === "on";
}

const PUBLIC_CATALOGUE = /^\/wp-json\/wc\/store\/v1\/products(?:[/?]|$)/;
// Published WordPress pages by slug (public REST, read-only): ?slug=a,b&_fields=…&per_page=N only.
const PAGES_QUERY = /^\?(?:(?:slug=[a-z0-9_,%-]+|_fields=[a-z_,.]+|per_page=\d{1,3})&?)+$/i;
// Published posts for the blog (public REST, read-only): ?per_page=N&page=N&_embed=…&_fields=… only.
const POSTS_QUERY = /^\?(?:(?:per_page=\d{1,3}|page=\d{1,2}|_embed=[a-z:,_]+|_fields=[a-z_,.]+)&?)+$/i;
// Public pages read as an anonymous visitor would (exact paths, no query).
const PUBLIC_PAGES = new Set([
  "/certificate-of-analysis/",
  // NVM Headless Core's public free-shipping rule (GET, no key, cached by WordPress).
  "/wp-json/nvm/v1/shipping-rule",
  // When the advertised sale code ends (Peak Lab Storefront Skin; GET, no key).
  "/wp-json/peaklab/v1/promo",
]);

// Store API cart: the cart itself and its documented sub-routes.
const STORE_CART =
  /^\/wp-json\/wc\/store\/v1\/cart(?:\/(?:add-item|update-item|remove-item|apply-coupon|remove-coupon|extensions|select-shipping-rate|update-customer|items(?:\/[a-z0-9]+)?|coupons(?:\/[A-Za-z0-9_-]+)?))?\/?$/;

// NVM Headless Core routes the storefront may call on production (owner list).
export const LIVE_BRIDGE_ROUTES = new Set([
  "signin",
  "register",
  "logout",
  "lost-password",
  "reset-password",
  "me",
  "me/update",
  "me/orders",
  "me/order",
  "me/addresses",
  "me/address",
  "me/password",
  "track-order",
  // a signed-in customer's own cart (NVM 2.3.13), so member pricing reaches the storefront cart
  "account-cart-token",
]);

// Peak Lab Headless Companion routes (R2, R13), allowed only with COMPANION_INSTALLED=on.
// "batches" is the COA batch list (read-only, no customer data); "restock" the "Notify me" list (Peak Lab Stock Options).
export const LIVE_COMPANION_ROUTES = new Set(["batches", "me/membership", "me/membership/cancel", "me/rewards", "me/referral", "me/staff", "referral-visit", "restock"]);

function companionRoute(pathname) {
  const match = pathname.match(/^\/wp-json\/peaklab\/v1\/([a-z/-]+?)\/?$/);
  return match ? match[1] : null;
}

function bridgeRoute(pathname) {
  const match = pathname.match(/^\/wp-json\/nvm\/v1\/([a-z/-]+?)\/?$/);
  return match ? match[1] : null;
}

function refuse(method, pathname, kind, why) {
  const error = new Error(`Blocked by production guard: ${method} ${pathname} (${kind}). ${why}`);
  error.status = 503;
  error.code = "production_read_only";
  throw error;
}

/**
 * Throws unless the request is allowed against production.
 * kind: "store" | "bridge" | "rest" | "page"
 */
export function assertAllowed(url, { kind, method = "GET", token = null, credentials = false } = {}) {
  if (!isProductionUrl(url)) return;

  const { pathname, search } = new URL(url);
  const anonymous = !token && !credentials;

  // Public reads: always.
  if (kind === "store" && method === "GET" && anonymous && PUBLIC_CATALOGUE.test(pathname + search)) return;
  if (
    kind === "page" && method === "GET" && anonymous &&
    ((!search && PUBLIC_PAGES.has(pathname)) ||
      (pathname === "/wp-json/wp/v2/pages" && PAGES_QUERY.test(search)) ||
      (pathname === "/wp-json/wp/v2/posts" && POSTS_QUERY.test(search)))
  ) {
    return;
  }

  if (!liveSessionsAllowed()) {
    refuse(method, pathname, kind, "Live carts and accounts need ALLOW_LIVE_SESSIONS=on.");
  }

  if (kind === "store" && ["GET", "POST"].includes(method) && STORE_CART.test(pathname)) return;
  // Emptying the cart is DELETE /cart/items (the Store API's own route); nothing else may be deleted.
  if (kind === "store" && method === "DELETE" && /^\/wp-json\/wc\/store\/v1\/cart\/items\/?$/.test(pathname)) return;
  if (kind === "store" && method === "GET" && PUBLIC_CATALOGUE.test(pathname + search)) return;
  if (kind === "bridge" && method === "POST" && LIVE_BRIDGE_ROUTES.has(bridgeRoute(pathname))) return;
  if (kind === "bridge" && method === "POST" && liveCheckoutAllowed() && LIVE_CHECKOUT_ROUTES.has(bridgeRoute(pathname))) return;
  if (
    kind === "companion" && method === "POST" && process.env.COMPANION_INSTALLED === "on" &&
    LIVE_COMPANION_ROUTES.has(companionRoute(pathname))
  ) {
    return;
  }

  refuse(method, pathname, kind, "Not on the list of live routes (checkout handoff waits for go-live).");
}
