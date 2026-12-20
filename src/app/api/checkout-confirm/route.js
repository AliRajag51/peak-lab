import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi } from "@/lib/wp/store-api";
import { sessionBackend } from "@/lib/wp/backend";
import {
  CHECKOUT_STATE_COOKIE,
  clearedCheckoutStateCookie,
  validCheckoutCode,
  validCheckoutState,
} from "@/lib/wp/checkout-handoff";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Second hop of the checkout handoff (ported from Voltera). WordPress sends
 * the browser here with an `intent`; this route presents it together with the
 * state cookie only this browser holds, and WordPress answers with the final
 * native checkout URL.
 *
 * Voltera also forwarded an AffiliateWP `ref` here. Peak Lab runs
 * AffiliatePress instead; its referral hand-over is not wired yet (see CLAUDE.md).
 */

function finish(response) {
  response.cookies.set(CHECKOUT_STATE_COOKIE, "", clearedCheckoutStateCookie);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

function refused(origin, reason = "blocked") {
  const target = new URL("/cart", origin);
  target.searchParams.set("nvm-handoff", reason);
  return finish(NextResponse.redirect(target, 302));
}

export async function GET(request) {
  const limit = rateLimit(`checkout-confirm:${clientKey(request)}`, { max: 15, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const requestUrl = new URL(request.url);
  const backend = sessionBackend();
  if (!backend.ok) return refused(requestUrl.origin, "unavailable");

  const intent = requestUrl.searchParams.get("intent");
  const jar = await cookies();
  const state = jar.get(CHECKOUT_STATE_COOKIE)?.value;

  if (!validCheckoutCode(intent) || !validCheckoutState(state)) return refused(requestUrl.origin);

  try {
    const confirmed = await bridgeApi("/confirm-handoff", { intent, state });
    const target = new URL(confirmed.checkout_url);
    if (
      target.origin !== new URL(backend.url).origin ||
      target.searchParams.get("nvm-cart-handoff") !== "1" ||
      target.searchParams.get("phase") !== "final"
    ) {
      return refused(requestUrl.origin);
    }
    return finish(NextResponse.redirect(target, 302));
  } catch {
    return refused(requestUrl.origin, "expired");
  }
}
