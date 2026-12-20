import { NextResponse } from "next/server";
import { getBatches } from "@/lib/coa/source";

/* Public COA batch records (no customer data). */
export async function GET() {
  try {
    const { source, batches } = await getBatches();
    return NextResponse.json(
      { source, batches },
      { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Certificates are temporarily unavailable.", code: error.code },
      { status: error.status === 503 ? 503 : 502 },
    );
  }
}
