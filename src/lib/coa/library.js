import "server-only";
import { publicPage } from "../wp/store-api";
import { parseCoaLibrary } from "./parse-library";

import { storeUrl } from "../wp/backend";

/*
 * The COA library as Peak Lab publishes it: GET /certificate-of-analysis/ on
 * WordPress, anonymously, exactly what a visitor loads (each card's
 * data-report). Cached by Next for COA_REVALIDATE seconds (default 1 h, min
 * 1 h) and held in memory for the same time. There is no saved copy: on a
 * failure the last good read in memory is kept, and without one the COA
 * pages show no certificates.
 *
 * The record store (wp_pl_batches) has no read API; the published page is its
 * public view (docs/production-requirements.md, R1).
 */

export const COA_TAG = "coa-library";
const PATH = "/certificate-of-analysis/";
const REVALIDATE = Math.max(3600, Number(process.env.COA_REVALIDATE) || 3600);
let memo = null; // { at, value }
let failedAt = 0;

export function forgetCoaLibrary() {
  memo = null;
  failedAt = 0;
}

/** { source, fetchedAt, reports } from the live page, or null. */
export async function getCoaLibrary() {
  if (!storeUrl()) return null;
  const now = Date.now();
  if (memo && now - memo.at < REVALIDATE * 1000) return memo.value;
  // After a failure, wait 30 minutes before asking WordPress again.
  if (now - failedAt < 30 * 60_000) return memo?.value || null;

  try {
    const html = await publicPage(PATH, { revalidate: REVALIDATE, tags: [COA_TAG] });
    const reports = parseCoaLibrary(html);
    if (!reports.length) throw Object.assign(new Error("no COA cards on the page"), { code: "coa_page_empty" });
    const value = { source: "live", fetchedAt: new Date().toISOString(), reports };
    memo = { at: now, value };
    return value;
  } catch (error) {
    failedAt = now;
    console.warn(`[coa] live library read failed (${error.code || error.status || error.message})`);
    return memo?.value || null;
  }
}
