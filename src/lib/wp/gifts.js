import { unstable_cache } from "next/cache";
import { storeApi } from "./store-api";
import { giftTiers } from "./cart";

/*
 * The free gifts by order amount for the home page, as every new cart gets them from the Gift Tiers plugin.
 * Kept for five minutes; a failed read is thrown, so it is never kept, and the page then has no gifts section.
 */
const read = unstable_cache(async () => giftTiers((await storeApi("/cart", { retry: false })).data), ["gift-tiers"], { revalidate: 300, tags: ["catalog"] });

export async function getGiftTiers() {
  // The home page does not wait for a slow WordPress; the next view has it.
  const late = new Promise((resolve) => setTimeout(resolve, 4000, null));
  return Promise.race([read().catch(() => null), late]);
}
