// Saves the last good live catalogue (.local/catalog-live.json, public Store API data read by the running site)
// as the committed fallback, fixtures/catalog/catalog.json. Run after a live read: node scripts/save-catalog-snapshot.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const live = JSON.parse(readFileSync(".local/catalog-live.json", "utf8"));
if (live.source !== "https://peaklabpeptides.com" || !live.raw?.products?.length) {
  throw new Error(`Not a live Peak Lab catalogue (source ${live.source}, ${live.raw?.products?.length || 0} products).`);
}
mkdirSync("fixtures/catalog", { recursive: true });
writeFileSync("fixtures/catalog/catalog.json", JSON.stringify({ source: live.source, fetchedAt: new Date(live.fetchedAt).toISOString(), raw: live.raw }));
console.log(`saved ${live.raw.products.length} products, ${live.raw.variations.length} variations, read ${new Date(live.fetchedAt).toISOString()}`);
