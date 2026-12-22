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
 * The checkout handoff (NVM /handoff-code) only accepts a storefront WordPress
 * knows about: NVM's Frontend URL setting, or NVM_BRIDGE_DEV_ORIGINS in
 * wp-config for localhost. Neither is changed in this phase, so against the
 * live store checkout opens at go-live. A non-production WordPress that has
 * been configured for it may use the handoff.
 */
export function checkoutHandoffAvailable() {
  const backend = sessionBackend();
  return backend.ok && !backend.production;
}
