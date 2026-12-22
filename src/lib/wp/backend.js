import "server-only";
import { isProductionUrl, liveCheckoutAllowed, liveSessionsAllowed } from "./production-guard";

/*
 * Is the WooCommerce backend connected for session work (cart, account)?
 * WOOCOMMERCE_URL and NVM_BRIDGE_KEY must be set; for the live store the owner
 * switch ALLOW_LIVE_SESSIONS=on must be set as well (production-guard.js).
 * Without a connection the storefront shows "Store not connected": there is
 * no local stand-in.
 */
export function sessionBackend() {
  const url = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");
  if (!url || !process.env.NVM_BRIDGE_KEY) return { ok: false, reason: "not_configured" };
  if (isProductionUrl(url) && !liveSessionsAllowed()) return { ok: false, reason: "live_sessions_off" };
  return { ok: true, url, production: isProductionUrl(url) };
}

/** Where public catalogue data is read from (the same store). Null when not configured. */
export function storeUrl() {
  const url = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");
  return url || null;
}

/*
 * The checkout handoff (NVM /handoff-code). Against the live store it opens
 * with the go-live switch LIVE_CHECKOUT=on (production-guard.js). NVM must also
 * know this storefront's address (its Frontend URL setting on WordPress).
 */
export function checkoutHandoffAvailable() {
  const backend = sessionBackend();
  return backend.ok && (!backend.production || liveCheckoutAllowed());
}
