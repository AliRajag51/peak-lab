import { NextResponse } from "next/server";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  CONSENT_COOKIE,
  attributionCookieDomain,
  attributionUpdate,
} from "@/lib/attribution";
import { AFFILIATE_COOKIE, AFFILIATE_DAYS, affiliateFrom, encodeAffiliate } from "@/lib/referral";

/*
 * Request-level rules (ported from the reference storefront's middleware).
 *
 * Affiliate links (src/lib/referral.js): ?afref=<affiliate> is kept for 30
 * days, and the first affiliate keeps the credit, as AffiliatePress does. The
 * checkout handoff passes it on to AffiliatePress on WordPress. Friend links
 * (/r/<code>) are a route of their own: src/app/r/[code]/route.js.
 *
 * Campaign attribution (src/lib/attribution.js): a page load that
 * arrives with campaign tags, a click ID or an outside referrer updates one
 * first-party cookie, so orders can keep their real source. Direct and internal
 * visits change nothing; Global Privacy Control removes it. It never redirects
 * and never blocks a page: any error is swallowed.
 *
 * Not ported, pending Peak Lab's own rules (see CLAUDE.md §13):
 *   - shop access gate: not known whether Peak Lab has one.
 */

export function middleware(request) {
  const response = NextResponse.next();
  rememberSource(request, response);
  rememberAffiliate(request, response);
  return response;
}

/* An affiliate's link; never gets in the way of the page. */
function rememberAffiliate(request, response) {
  try {
    if (request.cookies.has(AFFILIATE_COOKIE)) return;
    const affiliate = affiliateFrom(request.nextUrl.searchParams);
    if (!affiliate) return;
    response.cookies.set(AFFILIATE_COOKIE, encodeAffiliate(affiliate), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: AFFILIATE_DAYS * 24 * 60 * 60,
    });
  } catch {
    // Referral only.
  }
}

/* Never lets attribution get in the way of the page. */
function rememberSource(request, response) {
  try {
    const update = attributionUpdate({
      url: request.nextUrl,
      headers: request.headers,
      cookieValue: request.cookies.get(ATTRIBUTION_COOKIE)?.value || "",
      consentValue: request.cookies.get(CONSENT_COOKIE)?.value || "",
    });
    if (!update) return;
    const options = {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      domain: attributionCookieDomain(request.nextUrl.hostname),
    };
    if (update.clear) {
      response.cookies.set(ATTRIBUTION_COOKIE, "", { ...options, maxAge: 0 });
    } else {
      response.cookies.set(ATTRIBUTION_COOKIE, update.set, { ...options, maxAge: ATTRIBUTION_MAX_AGE });
    }
  } catch {
    // Attribution only.
  }
}

export const config = {
  // Pages only: skip assets, images and API routes.
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
