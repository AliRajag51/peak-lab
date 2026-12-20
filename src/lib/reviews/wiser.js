import "server-only";
import { parseWiserSummary } from "./parse-wiser";

/*
 * Store rating and review count from WiserReview, the service the live site's
 * review badge uses. Read from WiserReview's own CDN (not from WordPress), at
 * most every 6 hours, 10 s timeout; on any failure the design's figures stay.
 * Only with CATALOG_SOURCE=live, like the other live reads.
 */

const EMBED_ID = (process.env.WISERREVIEW_EMBED_ID || "69fcd3bc21d4edbcc3977ff1").replace(/[^a-f0-9]/gi, "");
const URL = `https://embed.wiserreview.com/embed/${EMBED_ID}/widget.js`;
const TTL = 6 * 3_600_000;

let memo = null; // { at, value }
let attemptedAt = 0;

export async function getReviewSummary() {
  if (String(process.env.CATALOG_SOURCE || "").toLowerCase() !== "live" || !EMBED_ID) return null;
  const now = Date.now();
  if (memo && now - memo.at < TTL) return memo.value;
  if (now - attemptedAt < 30 * 60_000) return memo?.value || null;
  attemptedAt = now;
  try {
    const res = await fetch(URL, {
      headers: { Referer: "https://peaklabpeptides.com/", "User-Agent": "PeakLabStorefront/0.1" },
      next: { revalidate: TTL / 1000 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`WiserReview answered ${res.status}`);
    const value = parseWiserSummary(await res.text());
    if (!value) throw new Error("no review totals in the embed script");
    memo = { at: now, value };
  } catch (error) {
    console.warn(`[reviews] WiserReview read failed (${error.message}); keeping the current figures`);
  }
  return memo?.value || null;
}
