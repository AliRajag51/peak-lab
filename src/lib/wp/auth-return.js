import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { checkoutHandoffAvailable, sessionBackend } from "./backend";

/*
 * Return-from-WordPress sign-in (ported from Voltera src/lib/wp/auth-return.js,
 * NVM Headless Core 2.3.13 "auth_version 2"). A customer who signs in on the
 * WordPress side (e.g. at the native checkout) is sent to /api/auth/begin with
 * an intent; we bind a random state to this browser, WordPress issues a
 * single-use code, and /api/auth/callback redeems it via the bridge.
 *
 * "Continue with Google" (/api/auth/google) uses the same return: WordPress's own
 * Google login, then /api/auth/begin. Against the live store both open with the
 * go-live switch LIVE_CHECKOUT=on, like the checkout handoff (backend.js).
 */

export const AUTH_STATE_COOKIE = "nvm_auth_state";
export const authStateCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
  maxAge: 120,
};

export const validAuthCode = (value) => typeof value === "string" && /^[a-f0-9]{48}$/.test(value);
export const newAuthState = () => randomBytes(32).toString("hex");

export function matchingAuthState(incoming, held) {
  if (
    typeof incoming !== "string" ||
    typeof held !== "string" ||
    !/^[a-f0-9]{64}$/.test(incoming) ||
    !/^[a-f0-9]{64}$/.test(held)
  ) {
    return false;
  }
  return timingSafeEqual(Buffer.from(incoming, "hex"), Buffer.from(held, "hex"));
}

/* The WordPress home address, or null while sign-in through WordPress is not open. */
function wordpress() {
  if (!checkoutHandoffAvailable()) return null;
  const target = new URL(`${sessionBackend().url}/`);
  if (
    target.username ||
    target.password ||
    target.search ||
    target.hash ||
    !["https:", "http:"].includes(target.protocol) ||
    (process.env.NODE_ENV === "production" && target.protocol !== "https:")
  ) {
    throw new Error("WordPress URL is invalid");
  }
  return target;
}

/* The WordPress URL that issues the code, or null when sign-in through WordPress is not open. */
export function authReturnTarget(intent, state, frontend) {
  const target = wordpress();
  if (!target) return null;
  target.searchParams.set("nvm-auth-return", "1");
  target.searchParams.set("auth_version", "2");
  target.searchParams.set("intent", intent);
  target.searchParams.set("state", state);
  target.searchParams.set("frontend", frontend);
  return target;
}

/*
 * WordPress's own Google login (Nextend Social Login, the button WordPress shows),
 * set to come back through the auth return to `to` on the storefront. Null when
 * sign-in through WordPress is not open.
 */
export function googleLoginTarget(to) {
  const back = wordpress();
  if (!back) return null;
  const target = new URL("wp-login.php", back);
  back.searchParams.set("nvm-auth-return", "1");
  back.searchParams.set("auth_version", "2");
  back.searchParams.set("to", to);
  target.searchParams.set("loginSocial", "google");
  target.searchParams.set("redirect", back.href);
  return target;
}
