import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";

/*
 * Changes WordPress reports (the Storefront Updates plugin, POST /api/revalidate).
 *
 * The readers keep their last copy in the memory of each server, and the message reaches only one of them. So the
 * moment of the last change is kept in Next's shared cache: every server sees it, and reads again what is older.
 * What WordPress is really asked for again is decided by the tag of each read below.
 */

export const CHANGE_TAGS = {
  catalog: "catalog",
  coas: "coa-library",
  posts: "wp-posts",
  pages: "wp-pages",
  banner: "promo",
};
export const CHANGED_TAG = "wp-changed";

const stamp = unstable_cache(async () => Date.now(), ["wp-changed-at"], { tags: [CHANGED_TAG], revalidate: false });

/** When WordPress last reported a change (ms). A copy read before it is out of date. */
export const changedAt = () => stamp().catch(() => 0);

/** A refresh goes on after the page has been sent, also where the server sleeps between visits. */
export function keepAlive(work) {
  try {
    after(() => work);
  } catch {
    // Not inside a request: nothing to keep open.
  }
}

/** The new copy when it is there within `ms`; otherwise the visitor gets the last one and the next has the new. */
export const atMost = (work, ms) => Promise.race([work, new Promise((resolve) => setTimeout(resolve, ms))]);
