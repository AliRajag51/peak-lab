import { NextResponse } from "next/server";
import { getGiftTiers } from "@/lib/wp/gifts";

/* The free gifts by order amount, for a visitor who comes to the home page from another page (src/components/GiftBand.jsx). */
export async function GET() {
  return NextResponse.json({ gifts: await getGiftTiers() }, { headers: { "Cache-Control": "no-store" } });
}
