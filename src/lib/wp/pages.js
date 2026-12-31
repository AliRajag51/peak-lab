import "server-only";
import { storeUrl } from "./backend";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { publicJson } from "./store-api";
import { pageBlocks } from "./page-blocks";
import { atMost, changedAt, keepAlive } from "./changes";

/*
 * Policy page text from the live WordPress pages (public REST, read-only):
 * one GET for all of them, at most once a day, 30 min back-off after a failure.
 * The last good read is kept in .local/wp-pages.json; the committed snapshot
 * fixtures/wp-pages/policies.json (same public data) is the fallback.
 * Only when the store is connected (WOOCOMMERCE_URL).
 */

// storefront policy key -> WordPress page slug
export const POLICY_SLUGS = {
  terms: "terms-of-use",
  privacy: "privacy-policy-2",
  disclaimer: "disclaimer",
  refunds: "refund_returns",
  shipping: "shipping-delivery-policy",
  guarantee: "guarantee",
  quality: "quality",
  "affiliate-terms": "affiliate-terms-and-conditions",
  "lifetime-membership": "lifetime-membership",
};

const DAY = 24 * 3_600_000;
const SAVED = path.join(process.cwd(), ".local", "wp-pages.json");
const FIXTURE = path.join(process.cwd(), "fixtures", "wp-pages", "policies.json");

let state = null; // { fetchedAt, pages: [{ slug, title, modified, content }] }
let attemptedAt = 0;
let refreshing = null;

async function load() {
  if (state) return state;
  for (const file of [SAVED, FIXTURE]) {
    try {
      const data = JSON.parse(await readFile(file, "utf8"));
      if (Array.isArray(data.pages) && data.pages.length) {
        state = { fetchedAt: Date.parse(data.fetchedAt) || 0, pages: data.pages, source: file === SAVED ? "live" : "snapshot" };
        return state;
      }
    } catch {}
  }
  state = { fetchedAt: 0, pages: [], source: "none" };
  return state;
}

async function refresh() {
  attemptedAt = Date.now();
  try {
    const slugs = Object.values(POLICY_SLUGS).join(",");
    const rows = await publicJson(
      `/wp-json/wp/v2/pages?slug=${slugs}&per_page=20&_fields=slug,title,content,modified`,
      { revalidate: DAY / 1000, tags: ["wp-pages"], timeoutMs: 45_000 },
    );
    if (!Array.isArray(rows) || !rows.length) throw new Error("no pages returned");
    const pages = rows.map((p) => ({ slug: p.slug, title: p.title?.rendered || "", modified: p.modified, content: p.content?.rendered || "" }));
    state = { fetchedAt: attemptedAt, pages, source: "live" };
    await mkdir(path.dirname(SAVED), { recursive: true });
    await writeFile(`${SAVED}.tmp`, JSON.stringify({ fetchedAt: new Date().toISOString(), pages }));
    await rename(`${SAVED}.tmp`, SAVED);
  } catch (error) {
    console.warn(`[pages] WordPress page read failed (${error.code || error.status || error.message}); keeping the last copy`);
  }
}

/** { title, modified, blocks, source } for a storefront policy key, or null. */
export async function getPolicy(key) {
  const slug = POLICY_SLUGS[key];
  if (!slug) return null;
  await load();
  const live = Boolean(storeUrl());
  // Told by WordPress that something changed: read again now.
  const changed = live && (await changedAt()) > Math.max(state.fetchedAt, attemptedAt);
  const stale = Date.now() - state.fetchedAt > DAY;
  if (live && !refreshing && (changed || (stale && Date.now() - attemptedAt > 30 * 60_000))) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
    keepAlive(refreshing);
    if (changed) await atMost(refreshing, 3000);
  }
  const current = state;
  const page = current.pages.find((p) => p.slug === slug);
  if (!page) return null;
  const blocks = pageBlocks(page.content);
  return blocks.length ? { title: page.title, modified: page.modified, blocks, source: current.source } : null;
}
