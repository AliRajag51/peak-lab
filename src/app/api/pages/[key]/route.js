import { NextResponse } from "next/server";
import { getPolicy } from "@/lib/wp/pages";

/* Public policy text from the WordPress pages (no customer data). */
export async function GET(_request, { params }) {
  const { key } = await params;
  const policy = await getPolicy(String(key || "").slice(0, 40));
  if (!policy) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(policy, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
