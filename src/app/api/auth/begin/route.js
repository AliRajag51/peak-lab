import { NextResponse } from "next/server";
import {
  AUTH_STATE_COOKIE,
  authStateCookieOptions,
  authReturnTarget,
  newAuthState,
  validAuthCode,
} from "@/lib/wp/auth-return";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * A sign-in that happened on the WordPress side (e.g. at checkout) comes back
 * here first (ported from Voltera). This sets browser-bound state before
 * WordPress issues the auth code, so a transferred link cannot sign a
 * different browser in. Only an isolated test WordPress is ever used.
 */

const noStore = (res) => {
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
};

export function GET(request) {
  const limit = rateLimit(`auth-begin:${clientKey(request)}`, { max: 20, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  const intent = url.searchParams.get("intent");
  if (!validAuthCode(intent)) {
    return noStore(NextResponse.json({ error: "Invalid authentication return." }, { status: 400 }));
  }

  const state = newAuthState();
  let target;
  try {
    target = authReturnTarget(intent, state, url.origin);
  } catch {
    return noStore(NextResponse.json({ error: "Authentication return is unavailable." }, { status: 503 }));
  }

  if (!target) {
    // No test WordPress here: nothing to return from. Back to the account page.
    const account = new URL("/account", url.origin);
    account.searchParams.set("error", "auth_return_unavailable_locally");
    return noStore(NextResponse.redirect(account, 302));
  }

  const res = NextResponse.redirect(target, 302);
  res.cookies.set(AUTH_STATE_COOKIE, state, authStateCookieOptions);
  return noStore(res);
}
