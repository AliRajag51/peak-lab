import { NextResponse } from "next/server";
import { readAuth } from "@/lib/wp/session";
import { isAdministrator } from "@/lib/wp/staff";

/*
 * Shipping claims, administrators only for now (owner, 24 Dec 2026). As on NG, claims have a site of their own and
 * this address opens it. Everyone else gets Contact, as before. To open it to customers: leave out the check here
 * and give the footer link to everyone (src/components/Footer.jsx).
 */
const CLAIMS_SITE = "https://claims.peaklabpeptides.com";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const allowed = (await isAdministrator(await readAuth())) === true;
  const response = NextResponse.redirect(allowed ? CLAIMS_SITE : new URL("/contact", request.url), 307);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
