/*
 * Production protection, enforced in code (see CLAUDE.md §6.0).
 *
 * During this development phase the live Peak Lab WordPress site is strictly
 * read-only. The ONLY request this storefront may send to a production host is
 * a public, anonymous catalogue read: GET /wp-json/wc/store/v1/products...
 * (no Cart-Token, no credentials). Store API cart routes create WooCommerce
 * sessions and NVM bridge routes sign people in, mint handoff codes or send
 * emails, so both are refused against production.
 *
 * Cart, account and checkout work runs against an isolated test WordPress
 * (WOOCOMMERCE_URL pointing elsewhere) or the local fixtures. There is
 * deliberately no environment switch to lift this: allowing production traffic
 * is a cutover decision that needs the owner's explicit sign-off and a code
 * change reviewed for that purpose.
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

const PUBLIC_CATALOGUE = /^\/wp-json\/wc\/store\/v1\/products(?:[/?]|$)/;

/**
 * Throws unless the request is allowed under the production directive.
 * kind: "store" | "bridge" | "rest"
 */
export function assertAllowed(url, { kind, method = "GET", token = null, credentials = false } = {}) {
  if (!isProductionUrl(url)) return;

  const { pathname, search } = new URL(url);
  const publicRead =
    kind === "store" &&
    method === "GET" &&
    !token &&
    !credentials &&
    PUBLIC_CATALOGUE.test(pathname + search);

  if (!publicRead) {
    const error = new Error(
      `Blocked by production guard: ${method} ${pathname} (${kind}) is not a public catalogue read. ` +
        "The live site is read-only in this phase; use an isolated test WordPress or local fixtures.",
    );
    error.status = 503;
    error.code = "production_read_only";
    throw error;
  }
}
