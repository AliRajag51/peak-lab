import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CHANGED_TAG, CHANGE_TAGS } from "@/lib/wp/changes";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { validRevalidateSecret } from "@/lib/wp/revalidate-secret";

/*
 * WordPress tells the storefront that something it shows has changed: POST { areas: ["catalog", "coas", "posts",
 * "pages", "banner"] } with x-revalidate-secret, from the Storefront Updates plugin
 * (integrations/wordpress/storefront-updates), as NextGen Peptides does it. Those parts are read again on the next
 * view (src/lib/wp/changes.js). Without a list, or with a part this shop does not know, everything is.
 *
 * Called by WordPress, so not same-origin: the secret is the whole check. The body is only used to choose tags.
 */

const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request) {
  const limit = rateLimit(`revalidate:${clientKey(request)}`, { max: 60, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!validRevalidateSecret(request.headers.get("x-revalidate-secret"))) return json({ ok: false }, 401);

  const body = await request.json().catch(() => null);
  const asked = Array.isArray(body?.areas) ? body.areas : [];
  const known = asked.length > 0 && asked.every((area) => Object.hasOwn(CHANGE_TAGS, area));
  const areas = known ? [...new Set(asked)] : Object.keys(CHANGE_TAGS);

  for (const area of areas) revalidateTag(CHANGE_TAGS[area]);
  revalidateTag(CHANGED_TAG);
  console.info(`[changes] WordPress changed: ${areas.join(", ")}`);
  return json({ ok: true, areas });
}
