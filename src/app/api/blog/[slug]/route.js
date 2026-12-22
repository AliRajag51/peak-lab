import { NextResponse } from "next/server";
import { getPost } from "@/lib/wp/posts";

/* One blog post, its article as a safe tree (src/lib/rich-text.js). Public, no customer data. */
export async function GET(_request, { params }) {
  const { slug } = await params;
  const post = /^[a-z0-9-]{1,120}$/.test(slug || "") ? await getPost(slug) : null;
  if (!post) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(
    { post },
    { headers: { "Cache-Control": "public, max-age=120, stale-while-revalidate=600" } },
  );
}
