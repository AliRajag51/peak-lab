import { NextResponse } from "next/server";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  CONSENT_COOKIE,
  attributionCookieDomain,
  attributionUpdate,
} from "@/lib/attribution";

/*
 * Request-level rules (ported from the reference storefront's middleware).
 *
 * Only campaign attribution for now (src/lib/attribution.js): a page load that
 * arrives with campaign tags, a click ID or an outside referrer updates one
 * first-party cookie, so orders can keep their real source. Direct and internal
 * visits change nothing; Global Privacy Control removes it. It never redirects
 * and never blocks a page: any error is swallowed.
 *
 * Not ported, pending Peak Lab's own rules (see CLAUDE.md §13):
 *   - affiliate cookie: Peak Lab uses AffiliatePress, not AffiliateWP;
 *   - shop access gate: not known whether Peak Lab has one.
 */

export function middleware(request) {
  const response = NextResponse.next();
  rememberSource(request, response);
  return response;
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
