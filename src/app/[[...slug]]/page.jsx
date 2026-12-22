import { permanentRedirect } from "next/navigation";
import { getStorefrontCatalog } from "@/lib/wp/catalog";
import { checkoutHandoffAvailable } from "@/lib/wp/backend";
import { getPosts, knownPostSlugs } from "@/lib/wp/posts";
import { blogMetadataFor, blogStructuredDataFor, metadataFor, structuredDataFor } from "@/lib/seo";
import Storefront from "../Storefront";

/*
 * Every path renders the approved Peak Lab UI (client-side, with its own
 * router), fed the live WooCommerce catalogue loaded here on the server. With
 * no connected store there is no catalogue and the page says so. The server
 * HTML also carries each page's own title, description, canonical URL and, on
 * product pages, Product JSON-LD (src/lib/seo.js), so search engines and link
 * previews get real page data without changing the UI. Blog pages get the
 * same from the WordPress posts (src/lib/wp/posts.js).
 */

const segments = (slug) => (slug || []).map((part) => decodeURIComponent(part)).filter(Boolean);

// Storefront sections a post's old address can never be.
const SECTIONS = new Set(["blog", "product", "coa", "account", "shop", "cart", "checkout", "api", "r"]);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [page, id] = segments(slug);
  if (page === "blog") return blogMetadataFor(id, await getPosts());
  return metadataFor(slug, await getStorefrontCatalog());
}

// JSON-LD must not let "</script>" close the tag early.
const asJsonLd = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

export default async function CatchAll({ params }) {
  const { slug } = await params;
  const parts = segments(slug);

  // A WordPress post's old address (/what-is-bpc-157/, or under a category) moves to the blog for good.
  const last = parts.at(-1);
  if (parts.length && parts.length <= 2 && !SECTIONS.has(parts[0]) && /^[a-z0-9-]+$/.test(last || "")) {
    if ((await knownPostSlugs()).includes(last)) permanentRedirect(`/blog/${last}`);
  }

  const live = await getStorefrontCatalog();
  // Null when the store is not connected: the storefront then shows only a notice.
  const catalog = live ? { ...live, checkout: checkoutHandoffAvailable() } : null;
  const structured = parts[0] === "blog" ? blogStructuredDataFor(parts[1], await getPosts()) : structuredDataFor(slug, catalog);
  return (
    <>
      {structured && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: asJsonLd(structured) }} />
      )}
      <Storefront catalog={catalog} />
    </>
  );
}
