import { NextResponse } from "next/server";
import { giftTiers } from "@/lib/wp/cart";
import { accountApi, cartApi } from "@/lib/wp/commerce";
import { getGiftTiers } from "@/lib/wp/gifts";
import { readAuth } from "@/lib/wp/session";
import { isAdministrator } from "@/lib/wp/staff";

/* While the offer is for administrators only (Gift Tiers in WordPress), an administrator still sees it: WordPress
   says who is one, and gives the gifts only to an administrator's own cart. */
async function staffGifts() {
  try {
    const auth = await readAuth();
    if (!auth || !(await isAdministrator(auth))) return null;
    const { cart_token: token } = await accountApi("/account-cart-token", { auth });
    return token ? giftTiers((await cartApi("/cart", { token })).data) : null;
  } catch {
    return null;
  }
}

/* The free gifts by order amount, for a visitor who comes to the home page from another page (src/components/GiftBand.jsx). */
export async function GET() {
  const everyone = await getGiftTiers();
  const gifts = everyone || (await staffGifts());
  return NextResponse.json({ gifts, staff: !everyone && !!gifts }, { headers: { "Cache-Control": "no-store" } });
}
