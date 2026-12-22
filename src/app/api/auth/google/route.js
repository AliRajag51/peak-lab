import { NextResponse } from "next/server";
import { googleLoginTarget } from "@/lib/wp/auth-return";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { safePath } from "@/lib/wp/safe-path";

/*
 * "Continue with Google": WordPress's own Google login (Nextend Social Login),
 * which comes back signed in through /api/auth/begin and /api/auth/callback.
 * Ported from StrikePoint.
 */
export function GET(request) {
  const limit = rateLimit(`auth-google:${clientKey(request)}`, { max: 20, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  let target = null;
  try {
    target = googleLoginTarget(safePath(url.searchParams.get("to"), "/account"));
  } catch {
    // A bad WordPress address answers like a sign-in that did not finish.
  }
  const res = NextResponse.redirect(target || new URL("/account?error=google_unavailable", url.origin), 302);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
