import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG, forgetLiveCatalog } from "@/lib/wp/catalog";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { validRevalidateSecret } from "@/lib/wp/revalidate-secret";

/*
 * Catalogue change notice from WordPress (NVM Headless Core 2.3.13,
 * includes/catalogue-revalidation.php): POST {frontend}/api/revalidate with
 * `x-revalidate-secret`. It fires when a product's price, sale, stock status,
 * name, slug, visibility, images or descriptions change, so the storefront
 * shows the change without waiting for CATALOG_REVALIDATE.
 *
 * Off on WordPress until wp-config.php defines NVM_REVALIDATE_SECRET with the
 * same value as REVALIDATE_SECRET here (a production change: not made in this
 * phase, docs/production-requirements.md R9). Without REVALIDATE_SECRET this
 * route refuses everything. The body (product ids/slugs) is not trusted or
 * needed: the whole catalogue is refreshed on the next page view.
 */

const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request) {
  const limit = rateLimit(`revalidate:${clientKey(request)}`, { max: 30, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!validRevalidateSecret(request.headers.get("x-revalidate-secret"))) return json({ ok: false }, 401);

  revalidateTag(CATALOG_TAG);
  await forgetLiveCatalog();
  return json({ ok: true, revalidated: CATALOG_TAG });
}
