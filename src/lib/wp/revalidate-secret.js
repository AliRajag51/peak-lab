import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/*
 * Constant-time check of x-revalidate-secret. The Storefront Updates plugin sends a value worked out from the key
 * WordPress and the storefront already share (NVM_BRIDGE_KEY); the key itself is never sent. A REVALIDATE_SECRET of
 * 32 characters or more is taken as well (NVM Headless Core's own sender).
 */
const digest = (value) => createHash("sha256").update(String(value)).digest();
const same = (given, expected) => timingSafeEqual(digest(given), digest(expected));
const long = (value) => String(value || "").length >= 32;

export const updatesSecret = (key) => createHmac("sha256", String(key)).update("storefront-updates").digest("hex");

export function validRevalidateSecret(given, { key = process.env.NVM_BRIDGE_KEY, secret = process.env.REVALIDATE_SECRET } = {}) {
  if (!given) return false;
  return (long(key) && same(given, updatesSecret(key))) || (long(secret) && same(given, secret));
}
