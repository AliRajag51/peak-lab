import "server-only";
import { isProductionUrl } from "./production-guard";

/*
 * Is a WooCommerce backend available for session work (cart, account,
 * checkout handoff)? In this phase only an isolated test WordPress qualifies:
 * WOOCOMMERCE_URL must be set, must not be the live site, and NVM_BRIDGE_KEY
 * must be present. Otherwise the storefront stays on local fixtures and the
 * checkout handoff explains that checkout is unavailable locally.
 */
export function sessionBackend() {
  const url = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");
  if (!url) return { ok: false, reason: "not_configured" };
  if (isProductionUrl(url)) return { ok: false, reason: "production_read_only" };
  if (!process.env.NVM_BRIDGE_KEY) return { ok: false, reason: "not_configured" };
  return { ok: true, url };
}
