import { getStorefrontCatalog } from "@/lib/wp/catalog";
import { checkoutHandoffAvailable } from "@/lib/wp/backend";
import { metadataFor, structuredDataFor } from "@/lib/seo";
import Storefront from "../Storefront";

/*
 * Every path renders the approved Peak Lab UI (client-side, with its own
 * router), fed the live WooCommerce catalogue loaded here on the server. With
 * no connected store there is no catalogue and the page says so. The server
 * HTML also carries each page's own title, description, canonical URL and, on
 * product pages, Product JSON-LD (src/lib/seo.js), so search engines and link
 * previews get real page data without changing the UI.
 */

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return metadataFor(slug, await getStorefrontCatalog());
}

// JSON-LD must not let "</script>" close the tag early.
const asJsonLd = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

export default async function CatchAll({ params }) {
  const { slug } = await params;
  const live = await getStorefrontCatalog();
  // Null when the store is not connected: the storefront then shows only a notice.
  const catalog = live ? { ...live, checkout: checkoutHandoffAvailable() } : null;
  const structured = structuredDataFor(slug, catalog);
  return (
    <>
      {structured && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: asJsonLd(structured) }} />
      )}
      <Storefront catalog={catalog} />
    </>
  );
}
