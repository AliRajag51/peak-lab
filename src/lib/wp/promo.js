import "server-only";
import { storeUrl } from "./backend";
import { publicJson } from "./store-api";
import { changedAt } from "./changes";
import { promoEnds } from "../../data/promos";

/*
 * When the sale in the announcement bar ends: the coupon's own end in WooCommerce, from the Peak Lab Storefront Skin
 * plugin, GET /wp-json/peaklab/v1/promo → { code, active, ends }. Asked at most every five minutes, and no page waits
 * long for it: until WordPress answers, the date in src/data/promos.js counts.
 */

const EVERY = 300_000;
let answer = null;
let askedAt = 0;
let asking = null;

export async function getPromoEnds() {
  if (storeUrl() && !asking && (Date.now() - askedAt >= EVERY || (await changedAt()) > askedAt)) {
    askedAt = Date.now();
    asking = publicJson("/wp-json/peaklab/v1/promo", { revalidate: 300, tags: ["promo"] })
      .then((data) => {
        answer = data;
      })
      .catch((error) => console.warn(`[promo] read failed (${error.code || error.status || error.message})`))
      .finally(() => {
        asking = null;
      });
  }
  if (asking) await Promise.race([asking, new Promise((resolve) => setTimeout(resolve, 1500))]);
  return promoEnds(answer);
}
