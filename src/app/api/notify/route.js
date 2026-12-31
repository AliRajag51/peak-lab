import { NextResponse } from "next/server";
import { companionAccountApi } from "@/lib/wp/commerce";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * "Notify me when it is back in stock" -> POST /peaklab/v1/restock (plugin Peak Lab Stock Options), which keeps the
 * list and sends one email when the size can be ordered again. Nothing about the address is kept or logged here.
 */

const noStore = { "Cache-Control": "private, no-store" };
const answer = (body, status = 200) => NextResponse.json(body, { status, headers: noStore });
const id = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : -1);

export async function POST(request) {
  if (!sameOrigin(request)) return forbidden();
  const limit = rateLimit(`notify:${clientKey(request)}`, { max: 10, windowMs: 10 * 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const body = (await request.json().catch(() => null)) || {};
  // A hidden field only bots fill in: answer as if it worked, save nothing.
  if (body.website) return answer({ ok: true });

  const email = String(body.email ?? "").trim().toLowerCase();
  const product = id(body.productId);
  const variation = id(body.variationId ?? 0);
  if (product < 1 || variation < 0) return answer({ error: "Please refresh the page and try again." }, 400);
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return answer({ error: "Please enter a valid email address." }, 400);

  try {
    await companionAccountApi("/restock", { product_id: product, variation_id: variation, email });
    return answer({ ok: true });
  } catch (error) {
    if (error?.status === 400) return answer({ error: "Please enter a valid email address." }, 400);
    if (error?.status === 409) return answer({ error: "Good news: it can be ordered now. Refresh the page to add it to your cart." }, 409);
    console.warn(`[notify] not saved (${error?.code || error?.status || error?.name || "error"})`);
    return answer({ error: "That did not work. Please try again in a minute." }, 503);
  }
}
