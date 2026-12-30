import { NextResponse } from "next/server";

/* Shipping claims, open to every customer since 30 Dec 2026. As on NG, claims have a site of their own and this address opens it. */
const CLAIMS_SITE = "https://claims.peaklabpeptides.com";

export async function GET() {
  const response = NextResponse.redirect(CLAIMS_SITE, 307);
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
