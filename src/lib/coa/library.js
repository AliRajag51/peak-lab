import "server-only";
import { publicPage } from "../wp/store-api";
import { parseCoaLibrary } from "./parse-library";

/*
 * The COA library as Peak Lab publishes it.
 *
 * COA_SOURCE
 *   fixture (default) — fixtures/coa/live-coa-library.json (no production traffic)
 *   live              — GET /certificate-of-analysis/ on WordPress, anonymously,
 *                       exactly what a visitor loads. Cached by Next for
 *                       COA_REVALIDATE seconds (default 12 h, min 1 h) and held
 *                       in memory for the same time, so WordPress sees about two
 *                       reads a day per server. Any failure (timeout, 5xx, a page
 *                       with no cards) keeps the snapshot.
 *   companion         — batch records from the prepared companion plugin on an
 *                       ISOLATED test WordPress (src/lib/coa/source.js); the
 *                       library itself stays the snapshot.
 *
 * The production record store (wp_pl_batches) has no read API in this phase
 * (docs/production-requirements.md, R1); the published page is its public view.
 */

export const COA_TAG = "coa-library";
const PATH = "/certificate-of-analysis/";
const REVALIDATE = Math.max(3600, Number(process.env.COA_REVALIDATE) || 43_200);

export const coaSource = () => String(process.env.COA_SOURCE || "fixture").toLowerCase();

let memo = null; // { at, value }
let failedAt = 0;

export function forgetCoaLibrary() {
  memo = null;
  failedAt = 0;
}

/** { source, fetchedAt, reports } from the live page, or null (keep the snapshot). */
export async function getCoaLibrary() {
  if (coaSource() !== "live") return null;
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
    console.warn(`[coa] live library read failed (${error.code || error.status || error.message}); using snapshot`);
    return memo?.value || null;
  }
}
