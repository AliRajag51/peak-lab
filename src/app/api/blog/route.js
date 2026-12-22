import { NextResponse } from "next/server";
import { getPosts } from "@/lib/wp/posts";

/* The blog list from WordPress posts (public, no customer data). */
export async function GET() {
  const posts = await getPosts();
  return NextResponse.json(
    { posts },
    { headers: { "Cache-Control": "public, max-age=120, stale-while-revalidate=600" } },
  );
}
