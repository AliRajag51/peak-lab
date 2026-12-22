import "server-only";
import { unstable_cache } from "next/cache";
import { bridgeApi, publicJson } from "../wp/store-api";
import { storeUrl } from "../wp/backend";
import { parseCoaLibrary } from "./parse-library";
import { mergeBatches } from "./merge-batches";

/*
 * The COA library, from the two places Peak Lab keeps it on WordPress:
 *  - the batch list (Batch Verification, wp_pl_batches) through the Peak Lab
 *    Headless Companion's /batches route: every batch the client adds there
 *    shows here by itself, on its product and in the library;
 *  - the certificate-of-analysis page (each card's data-report), read through
 *    the public pages API for its groups, methods and earlier batches. Its own
 *    address cannot be used: since go-live WordPress sends it to this /coa.
 * Either one alone is enough. There is no saved copy: when a read fails the
 * last good one in memory is kept.
 */

export const COA_TAG = "coa-library";
const PAGE = "/wp-json/wp/v2/pages?slug=certificate-of-analysis&_fields=content";
const PAGE_REVALIDATE = Math.max(3600, Number(process.env.COA_REVALIDATE) || 3600);
const LIST_REVALIDATE = 600; // the companion holds its own answer for 10 minutes too
const TIMEOUT_MS = 45_000; // WordPress can take 10 to 20 seconds to answer
const RETRY_MS = 5 * 60_000;

const readList = unstable_cache(
  async () => {
    const answer = await bridgeApi("/batches", {}, TIMEOUT_MS, { namespace: "peaklab/v1", kind: "companion" });
    if (!Array.isArray(answer?.batches) || !answer.batches.length) {
      throw Object.assign(new Error("no batches returned"), { code: "coa_list_empty" });
    }
    return answer.batches;
  },
  ["coa-batch-list"],
  { revalidate: LIST_REVALIDATE, tags: [COA_TAG] },
);

async function readPage() {
  const rows = await publicJson(PAGE, { revalidate: PAGE_REVALIDATE, tags: [COA_TAG], timeoutMs: TIMEOUT_MS });
  const reports = parseCoaLibrary(rows?.[0]?.content?.rendered || "");
  if (!reports.length) throw Object.assign(new Error("no COA cards on the page"), { code: "coa_page_empty" });
  return reports;
}

/* One place with its last good answer; after a failure WordPress is left alone for a few minutes. */
function keep(name, read) {
  let value = null;
  let failedAt = 0;
  return {
    async get() {
      if (Date.now() - failedAt < RETRY_MS) return value;
      try {
        value = await read();
        failedAt = 0;
      } catch (error) {
        failedAt = Date.now();
        console.warn(`[coa] ${name} read failed (${error.code || error.status || error.message})`);
      }
      return value;
    },
    forget() {
      value = null;
      failedAt = 0;
    },
  };
}

const page = keep("library page", readPage);
const list = keep("batch list", readList);
let memo = null; // { until, value }
let reading = null;

export function forgetCoaLibrary() {
  memo = null;
  page.forget();
  list.forget();
}

async function read() {
  const [reports, batches] = await Promise.all([page.get(), list.get()]);
  if (!reports && !batches) return memo?.value || null;
  const value = {
    source: "live",
    fetchedAt: new Date().toISOString(),
    reports: mergeBatches(reports || [], batches || []),
  };
  // With one of the two missing, look again sooner.
  memo = { until: Date.now() + (reports && batches ? LIST_REVALIDATE * 1000 : RETRY_MS), value };
  return value;
}

/** { source, fetchedAt, reports }, or null when WordPress has not answered yet. */
export async function getCoaLibrary() {
  if (!storeUrl()) return null;
  if (memo && Date.now() < memo.until) return memo.value;
  // Pages asked for at the same moment share one read.
  reading ||= read().finally(() => {
    reading = null;
  });
  return reading;
}
