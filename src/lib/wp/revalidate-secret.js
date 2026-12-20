import { createHash, timingSafeEqual } from "node:crypto";

/* Constant-time check of NVM's x-revalidate-secret (min 32 characters configured). */
const digest = (value) => createHash("sha256").update(String(value)).digest();

export function validRevalidateSecret(given, expected = process.env.REVALIDATE_SECRET) {
  if (!expected || String(expected).length < 32 || !given) return false;
  return timingSafeEqual(digest(given), digest(expected));
}
