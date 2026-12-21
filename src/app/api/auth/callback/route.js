import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi } from "@/lib/wp/store-api";
import { sessionBackend } from "@/lib/wp/backend";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  tokenCookieOptions,
  cartOwnerMatches,
  clearCartCookies,
  isSessionUser,
  rebindCartOwner,
  setSessionCookies,
} from "@/lib/wp/session";
import {
  AUTH_STATE_COOKIE,
  authStateCookieOptions,
  matchingAuthState,
  validAuthCode,
} from "@/lib/wp/auth-return";
import { safePath } from "@/lib/wp/safe-path";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Redeem the single-use auth code WordPress issued after /api/auth/begin
 * (ported from Voltera; NVM /redeem-auth). Only against an isolated test
 * WordPress: bridgeApi also refuses peaklabpeptides.com (production guard).
 */

function failed(origin) {
  const target = new URL("/account", origin);
  target.searchParams.set("error", "auth_return_failed");
  const res = NextResponse.redirect(target, 302);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function GET(request) {
  const limit = rateLimit(`auth-callback:${clientKey(request)}`, { max: 20, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();

  if (
    !sessionBackend().ok || sessionBackend().production ||
    !validAuthCode(code) ||
    !matchingAuthState(state, jar.get(AUTH_STATE_COOKIE)?.value)
  ) {
    return failed(url.origin);
  }

  try {
    const result = await bridgeApi("/redeem-auth", { code, state, frontend: url.origin });
    if (!isSessionUser(result?.user)) return failed(url.origin);

    const destination = new URL(safePath(result.to, "/account"), url.origin);
    destination.searchParams.set("signed_in", "1");
    const res = NextResponse.redirect(destination, 302);
    if (!setSessionCookies(res, result)) return failed(url.origin);

    // Keep this browser's basket only when it belongs to the same account.
    const previousAuth = jar.get(AUTH_COOKIE)?.value;
    const sameAccount = !previousAuth || previousAuth.split("|")[0] === result.auth.split("|")[0];
    const cartToken =
      result.cart_token ||
      (sameAccount && cartOwnerMatches(jar, previousAuth) ? jar.get(TOKEN_COOKIE)?.value : null);
    if (cartToken) res.cookies.set(TOKEN_COOKIE, cartToken, tokenCookieOptions);
    else clearCartCookies(res);
    rebindCartOwner(res, result.auth);

    res.cookies.set(AUTH_STATE_COOKIE, "", { ...authStateCookieOptions, maxAge: 0 });
    res.headers.set("Referrer-Policy", "no-referrer");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch {
    return failed(url.origin);
  }
}
