import "server-only";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { storeUrl } from "./backend";
import { publicJson } from "./store-api";
import { atMost, changedAt, keepAlive } from "./changes";
import { mediaUrl } from "../catalog/map";
import { decodeEntities, headingsOf, parseRichText } from "../rich-text";

/*
 * The blog: WordPress posts (public REST, read-only), so whatever is published
 * in WordPress > Posts shows on the storefront by itself.
 *
 * One anonymous wp/v2/posts read (100 a page, pages walked in sequence) with
 * the cover, categories, tags and author embedded. Kept in memory and in
 * .local/wp-posts.json; read again when it is more than 10 minutes old, in the
 * background (visitors get the last good copy at once), with a 5-minute pause
 * after a failure. Only when the store is connected (WOOCOMMERCE_URL).
 *
 * Post HTML is never sent as HTML: it is reduced to a safe tree
 * (src/lib/rich-text.js) when a post is opened.
 */

const FRESH_MS = 10 * 60_000;
const RETRY_MS = 5 * 60_000;
const PER_PAGE = 100;
const MAX_PAGES = 5;
const SAVED = path.join(process.cwd(), ".local", "wp-posts.json");
const FIELDS = "slug,date,modified,link,title,excerpt,content,_links,_embedded";

let state = null; // { fetchedAt, posts }
let attemptedAt = 0;
let refreshing = null;

const strip = (html) => decodeEntities(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function excerptOf(raw) {
  const given = strip(raw.excerpt?.rendered);
  const cut = /\[(…|\.\.\.)\]\s*$/.test(given);
  const text = given.replace(/\s*\[(…|\.\.\.)\]\s*$/, "").trim() || strip(raw.content?.rendered);
  // WordPress cuts excerpts mid-sentence, here without a "[…]": the cut is shown
  if (text.length <= 190) return (cut || given) && !/[.!?…"”)]$/.test(text) ? `${text}…` : text;
  return `${text.slice(0, 190).replace(/\s+\S*$/, "")}…`;
}

/* Minutes to read at 225 words a minute, at least 1. */
const minutesOf = (html) => Math.max(1, Math.round(strip(html).split(" ").filter(Boolean).length / 225));

function toPost(raw) {
  const embedded = raw._embedded || {};
  const media = embedded["wp:featuredmedia"]?.[0];
  const terms = (embedded["wp:term"] || []).flat();
  const named = (taxonomy) =>
    terms.filter((t) => t.taxonomy === taxonomy && t.name && t.name !== "Uncategorized").map((t) => decodeEntities(t.name));
  const author = embedded.author?.[0];
  return {
    slug: raw.slug,
    title: strip(raw.title?.rendered),
    excerpt: excerptOf(raw),
    minutes: minutesOf(raw.content?.rendered),
    date: raw.date,
    modified: raw.modified || raw.date,
    author: author?.name && !author.code ? author.name : "Peak Lab Peptides",
    categories: named("category"),
    tags: named("post_tag"),
    cover: media?.source_url ? { src: mediaUrl(media.source_url, 1200), original: media.source_url, alt: media.alt_text || "" } : null,
    html: raw.content?.rendered || "",
  };
}

async function readAll() {
  const posts = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await publicJson(
      `/wp-json/wp/v2/posts?per_page=${PER_PAGE}&page=${page}&_embed=wp:featuredmedia,wp:term,author&_fields=${FIELDS}`,
      { revalidate: 600, tags: ["wp-posts"], timeoutMs: 30_000 },
    );
    if (!Array.isArray(batch)) throw new Error("posts: not a list");
    posts.push(...batch.map(toPost));
    if (batch.length < PER_PAGE) break;
  }
  return posts.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

async function loadSaved() {
  if (state) return state;
  try {
    const data = JSON.parse(await readFile(SAVED, "utf8"));
    if (Array.isArray(data.posts)) state = { fetchedAt: Date.parse(data.fetchedAt) || 0, posts: data.posts };
  } catch {}
  return state;
}

async function refresh() {
  attemptedAt = Date.now();
  try {
    const posts = await readAll();
    state = { fetchedAt: attemptedAt, posts };
    await mkdir(path.dirname(SAVED), { recursive: true });
    await writeFile(`${SAVED}.tmp`, JSON.stringify({ fetchedAt: new Date().toISOString(), posts }));
    await rename(`${SAVED}.tmp`, SAVED);
  } catch (error) {
    console.warn(`[posts] WordPress posts read failed (${error.code || error.status || error.message}); keeping the last copy`);
  }
}

/** Every published post, newest first (with HTML), or [] when none can be read. */
async function allPosts() {
  if (!storeUrl()) return [];
  await loadSaved();
  // Told by WordPress that something changed: read again now.
  const changed = Boolean(state) && (await changedAt()) > Math.max(state.fetchedAt, attemptedAt);
  const stale = !state || Date.now() - state.fetchedAt > FRESH_MS;
  if (!refreshing && (changed || (stale && Date.now() - attemptedAt > RETRY_MS))) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
    keepAlive(refreshing);
    if (changed) await atMost(refreshing, 3000);
  }
  // Nothing read yet: wait for the first read; afterwards visitors never wait.
  if (!state && refreshing) await refreshing;
  return state?.posts || [];
}

const summary = ({ html, ...post }) => post;

/** The blog list, newest first, without the article bodies. */
export async function getPosts() {
  return (await allPosts()).map(summary);
}

/** One post with its article as a safe tree, table of contents and reading time; null when not published. */
export async function getPost(slug) {
  const posts = await allPosts();
  const post = posts.find((p) => p.slug === slug);
  if (!post) return null;
  const nodes = parseRichText(post.html, {
    siteOrigins: ["https://peaklabpeptides.com", storeUrl()].filter(Boolean),
    imageSrc: (src) => mediaUrl(src, 1080) || src,
    postSlugs: posts.map((p) => p.slug),
  });
  return { ...summary(post), nodes, headings: headingsOf(nodes) };
}

/** The post slugs already known, without asking WordPress (for redirecting old post addresses). */
export async function knownPostSlugs() {
  if (!storeUrl()) return [];
  await loadSaved();
  // a stale or missing copy is refreshed in the background
  allPosts().catch(() => {});
  return (state?.posts || []).map((p) => p.slug);
}
