import { NextResponse } from "next/server";
import { companionApi } from "@/lib/wp/store-api";
import { attributionCookieDomain } from "@/lib/attribution";
import {
  FRIEND_COOKIE,
  FRIEND_DAYS,
  FRIEND_LANDING,
  FRIEND_SKIP_COOKIE,
  friendCode,
  friendCookieValue,
  looksLikeBot,
} from "@/lib/referral";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * A friend's link, /r/<code> (src/lib/referral.js), handled the way the Peak Lab
 * Credit plugin's own /r/ route does it: an active code is kept in the plugin's
 * cookie for 30 days and the visitor goes to the Welcome page; a code that is not
 * active goes to the shop, because the Welcome page would promise a discount
 * that never comes.
 *
 * WordPress is asked through the companion plugin (peaklab/v1/referral-visit),
 * which also counts the click for the friend's statistics. When it cannot be
 * asked (companion not installed yet), a well-formed code is kept: WooCommerce
 * still checks the code itself before it takes $25 off.
 */

export const dynamic = "force-dynamic";

const noStore = "no-store, no-cache, must-revalidate, max-age=0";

function go(request, path) {
  const response = NextResponse.redirect(new URL(path, request.url), 302);
  response.headers.set("Cache-Control", noStore);
  return response;
}

export async function GET(request, { params }) {
  const limit = rateLimit(`friend-link:${clientKey(request)}`, { max: 30, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const { code: raw } = await params;
  const code = friendCode(raw);
  if (!code) return go(request, "/shop");

  const bot = looksLikeBot(request.headers.get("user-agent"));
  let valid = true;
  try {
    const answer = await companionApi("/referral-visit", { code, bot });
    if (answer && answer.valid === false) valid = false;
  } catch {
    // WordPress could not be asked; WooCommerce checks the code before applying it.
  }
  if (!valid) return go(request, "/shop");

  const response = go(request, FRIEND_LANDING);
  if (!bot) {
    const domain = attributionCookieDomain(new URL(request.url).hostname);
    const options = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" };
    // On the whole domain, so the WordPress checkout reads it and pays the friend.
    response.cookies.set(FRIEND_COOKIE, friendCookieValue(code), {
      ...options,
      ...(domain ? { domain } : {}),
      maxAge: FRIEND_DAYS * 24 * 60 * 60,
    });
    // A new link starts afresh, even if an earlier $25 was taken off the cart.
    response.cookies.set(FRIEND_SKIP_COOKIE, "", { ...options, maxAge: 0 });
  }
  return response;
}
