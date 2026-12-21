import { NextResponse } from "next/server";
import { getStorefrontCatalog } from "@/lib/wp/catalog";

/* The mapped catalogue (public product data only). */
export async function GET() {
  try {
    const catalog = await getStorefrontCatalog();
    return NextResponse.json(
      catalog ? { products: catalog.products, meta: catalog.meta } : { products: [], meta: { source: "not_connected" } },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ error: "The catalogue is temporarily unavailable.", products: [] }, { status: 502 });
  }
}
