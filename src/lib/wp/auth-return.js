import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { sessionBackend } from "./backend";

/*
 * Return-from-WordPress sign-in (ported from Voltera src/lib/wp/auth-return.js,
 * NVM Headless Core 2.3.13 "auth_version 2"). A customer who signs in on the
 * WordPress side (e.g. at the native checkout) is sent to /api/auth/begin with
 * an intent; we bind a random state to this browser, WordPress issues a
 * single-use code, and /api/auth/callback redeems it via the bridge.
 *
 * Peak Lab difference: the WordPress address comes from sessionBackend(), which
 * only ever returns an isolated test WordPress, never peaklabpeptides.com
 * (CLAUDE.md §6.0). Without one, nothing is redirected anywhere.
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

/* The WordPress URL that issues the code, or null when no test WordPress is configured. */
export function authReturnTarget(intent, state, frontend) {
  const backend = sessionBackend();
  // Same WordPress setting as the checkout handoff: waits for go-live on the live store.
  if (!backend.ok || backend.production) return null;
  const target = new URL(`${backend.url}/`);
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
  target.searchParams.set("nvm-auth-return", "1");
  target.searchParams.set("auth_version", "2");
  target.searchParams.set("intent", intent);
  target.searchParams.set("state", state);
  target.searchParams.set("frontend", frontend);
  return target;
}
