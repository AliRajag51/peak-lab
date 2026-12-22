import "server-only";
import { publicJson } from "../wp/store-api";
import { parseCoaLibrary } from "./parse-library";

import { storeUrl } from "../wp/backend";

/*
 * The COA library as Peak Lab publishes it: the content of WordPress's
 * certificate-of-analysis page (each card's data-report), read anonymously
 * through the public pages API. The page's own address cannot be used: since
 * go-live WordPress sends it to this site's /coa. Cached by Next for COA_REVALIDATE seconds (default 1 h, min
 * 1 h) and held in memory for the same time. There is no saved copy: on a
 * failure the last good read in memory is kept, and without one the COA
 * pages show no certificates.
 *
 * The record store (wp_pl_batches) has no read API; the published page is its
 * public view (docs/production-requirements.md, R1).
 */

export const COA_TAG = "coa-library";
const PATH = "/wp-json/wp/v2/pages?slug=certificate-of-analysis&_fields=content";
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
    // WordPress can take 10 to 20 seconds to build this page.
    const rows = await publicJson(PATH, { revalidate: REVALIDATE, tags: [COA_TAG], timeoutMs: 45_000 });
    const reports = parseCoaLibrary(rows?.[0]?.content?.rendered || "");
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
