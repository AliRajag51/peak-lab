import "server-only";
import { publicJson } from "./store-api";

/*
 * WooCommerce's real free-shipping threshold, published by NVM Headless Core
 * 2.3.13 (includes/shipping-rules.php): public GET /wp-json/nvm/v1/shipping-rule
 * → { enabled, min_amount, currency }. WordPress caches it itself (5 min
 * transient, cleared on any zone edit). Voltera's /api/shipping-rule pattern.
 *
 * Read only with CATALOG_SOURCE=live, at most once an hour (success or not),
 * 15 s timeout. Until a read succeeds the design's threshold stays (R5).
 */

const HOUR = 3_600_000;
let memo = null; // { at, value }
let attemptedAt = 0;

export function normaliseShippingRule(data) {
  if (!data || typeof data.enabled !== "boolean") return null;
  const min = Number(data.min_amount);
  return {
    enabled: data.enabled,
    minAmount: data.enabled && Number.isFinite(min) && min >= 0 ? min : null,
    currency: typeof data.currency === "string" ? data.currency : "USD",
  };
}

export async function getShippingRule() {
  if (String(process.env.CATALOG_SOURCE || "").toLowerCase() !== "live") return null;
  const now = Date.now();
  if (memo && now - memo.at < HOUR) return memo.value;
  if (now - attemptedAt < HOUR) return memo?.value || null;
  attemptedAt = now;
  try {
    const value = normaliseShippingRule(await publicJson("/wp-json/nvm/v1/shipping-rule", { revalidate: 3600 }));
    if (value) memo = { at: now, value };
  } catch (error) {
    console.warn(`[shipping-rule] read failed (${error.code || error.status || error.message}); keeping the current threshold`);
  }
  return memo?.value || null;
}
