import "server-only";
import { certificateAt } from "@/data/certificates";
import { COMPARE_QUESTIONS } from "@/data/compare";
import { dealQuestions } from "@/data/deals";

/*
 * Server-side page metadata and structured data for the storefront.
 *
 * The page itself is server rendered (src/app/Storefront.jsx); its title,
 * description, canonical URL, Open Graph image and Product JSON-LD come from
 * here, in the same HTML. Every value comes from the
 * catalogue (WooCommerce) or the real COA records; nothing is invented.
 */

export const SITE_NAME = "Peak Lab Peptides";
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const STATIC = {
  deals: ["Deals", "Every current Peak Lab Peptides offer on one page: sale prices, promo codes, volume pricing, free shipping levels, membership and rewards."],
  compare: ["Compare Research Peptides", "Compare research peptides side by side: lot purity, molecular weight, vial size, storage, price per mg and the Certificate of Analysis for each lot."],
  shop: ["Shop Research Peptides", "Third-party tested research peptides, blends and atomizers from Peak Lab Peptides. For research use only."],
  coa: ["Certificates of Analysis", "Every Peak Lab batch tested by an independent third-party laboratory. Certificates published as issued."],
  verify: ["Verify Your Batch", "Enter your batch number or order details to view the certificate of analysis for your vial."],
  about: ["About Us", null],
  "peak-lab-standard": ["The Peak Lab Standard", null],
  contact: ["Contact Us", "Questions about an order, a COA or bulk pricing? Contact the Peak Lab Peptides team."],
  wholesale: ["Wholesale & Bulk Peptides", "Volume pricing for research buyers, with lot-level traceability and published batch data."],
  affiliates: ["Affiliate Program", null],
  membership: ["Membership", null],
  rewards: ["Peak Lab Rewards", "Earn points on every order. 100 points = $1, applied at checkout."],
  // The WordPress page's own title and description (Rank Math), shown when a friend's link is shared.
  welcome: ["A friend gave you $25 off", "$25 off your first purchase of $125 or more with Peak Lab Peptides. 99% purity peptides guaranteed. Same-day shipping. Third-party tested."],
  reviews: ["Reviews", null],
  faq: ["Frequently Asked Questions", null],
  "track-order": ["Track Your Order", null],
  "shipping-claims": ["Shipment Protection Claims", null],
  terms: ["Terms & Conditions", null],
  privacy: ["Privacy Policy", null],
  disclaimer: ["Disclaimer & Terms of Sale", null],
  refunds: ["Refund & Return Policy", null],
  shipping: ["Shipping & Delivery Policy", null],
  guarantee: ["Purity Guarantee", null],
  quality: ["Peptide Purity Testing", null],
  "affiliate-terms": ["Affiliate Terms and Conditions", null],
  "lifetime-membership": ["Lifetime Membership", null],
};

// Private or per-visitor pages: never indexed.
const NOINDEX = new Set(["account", "cart", "affiliate-area", "affiliate-login", "affiliate-registration"]);

const clip = (text, max = 160) => {
  const plain = String(text || "").replace(/\s+/g, " ").trim();
  return plain.length > max ? `${plain.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : plain;
};

const findProduct = (catalog, slug) =>
  catalog?.products?.find((product) => product.slug === slug || product.id === slug) || null;

function parts(slug) {
  return (slug || []).map((part) => decodeURIComponent(part)).filter(Boolean);
}

/** Next.js metadata for a catch-all path (`slug` = the [[...slug]] segments). */
export function metadataFor(slug, catalog) {
  const [page, id] = parts(slug);

  if (!page) return { alternates: { canonical: "/" } };

  if (page === "product" && id) {
    const product = findProduct(catalog, id);
    if (!product) return { title: `Product not found | ${SITE_NAME}`, robots: { index: false } };
    const title = `${product.name} | ${SITE_NAME}`;
    const description = clip(product.description || `${product.name}. For laboratory research use only.`);
    const image = product.imageLarge || product.image;
    return {
      title,
      description,
      alternates: { canonical: `/product/${product.slug || product.id}` },
      openGraph: {
        type: "website",
        siteName: SITE_NAME,
        title,
        description,
        url: `/product/${product.slug || product.id}`,
        ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
      },
      twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
    };
  }

  if (page === "coa" && id) {
    const record = certificateAt(id);
    if (!record) return { title: `Certificate not found | ${SITE_NAME}`, robots: { index: false } };
    return {
      title: `${record.name} COA, Batch ${record.batch} | ${SITE_NAME}`,
      description: clip(
        `Certificate of analysis for ${record.name}, batch ${record.batch}: ${record.purity} purity by ${record.method}, tested by ${record.lab}.`
      ),
      alternates: { canonical: `/coa/${id}` },
    };
  }

  if (NOINDEX.has(page)) {
    return { title: `${page === "cart" ? "Your Cart" : "My Account"} | ${SITE_NAME}`, robots: { index: false, follow: false } };
  }

  const known = STATIC[page];
  if (known) {
    const [name, description] = known;
    return {
      title: `${name} | ${SITE_NAME}`,
      ...(description ? { description } : {}),
      alternates: { canonical: `/${page}` },
    };
  }

  return { title: `Page not found | ${SITE_NAME}`, robots: { index: false } };
}

// A page with its own questions: BreadcrumbList and FAQPage, word for word what the page shows.
const pageWithQuestions = (page, questions) => [
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: STATIC[page][0], item: `${SITE_URL}/${page}` },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
  },
];

/** schema.org data for a path: products, and the Deals and Compare pages. Otherwise null. */
export function structuredDataFor(slug, catalog) {
  const [page, id] = parts(slug);
  if (page === "deals" && !id) return pageWithQuestions(page, dealQuestions(Date.now()));
  if (page === "compare" && !id) return pageWithQuestions(page, COMPARE_QUESTIONS);
  if (page !== "product" || !id) return null;
  const product = findProduct(catalog, id);
  if (!product) return null;

  const url = `${SITE_URL}/product/${product.slug || product.id}`;
  const image = product.imageLarge || product.image;
  const offers = (product.sizes || [])
    .filter((size) => Number.isFinite(size.price))
    .map((size) => ({
      "@type": "Offer",
      name: size.size,
      ...(size.sku ? { sku: size.sku } : {}),
      price: size.price.toFixed(2),
      priceCurrency: "USD",
      availability: size.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url,
    }));

  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      ...(product.description ? { description: clip(product.description, 500) } : {}),
      ...(image ? { image: image.startsWith("http") ? image : `${SITE_URL}${image}` } : {}),
      ...(product.sku ? { sku: product.sku } : {}),
      brand: { "@type": "Brand", name: SITE_NAME },
      url,
      ...(offers.length ? { offers } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
        { "@type": "ListItem", position: 3, name: product.name, item: url },
      ],
    },
  ];
}

/* ---------- the blog (WordPress posts, src/lib/wp/posts.js) ---------- */

const BLOG_DESCRIPTION =
  "Clear, referenced overviews of research peptides, how every Peak Lab batch is tested, and how to read a certificate of analysis.";

/** Metadata for /blog and /blog/<slug>. */
export function blogMetadataFor(id, posts) {
  if (!id) {
    return {
      title: `Blog | ${SITE_NAME}`,
      description: BLOG_DESCRIPTION,
      alternates: { canonical: "/blog" },
      openGraph: { type: "website", siteName: SITE_NAME, title: `The Peak Lab Blog | ${SITE_NAME}`, description: BLOG_DESCRIPTION, url: "/blog" },
    };
  }
  const post = (posts || []).find((p) => p.slug === id);
  if (!post) return { title: `Article not found | ${SITE_NAME}`, robots: { index: false } };
  const title = `${post.title} | ${SITE_NAME}`;
  const description = clip(post.excerpt || post.title);
  const image = post.cover?.original;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.modified,
      ...(image ? { images: [{ url: image, alt: post.cover.alt || post.title }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}

/** schema.org BlogPosting + BreadcrumbList for an article, or null. */
export function blogStructuredDataFor(id, posts) {
  const post = id && (posts || []).find((p) => p.slug === id);
  if (!post) return null;
  const url = `${SITE_URL}/blog/${post.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: clip(post.excerpt || post.title, 300),
      datePublished: post.date,
      dateModified: post.modified,
      author: { "@type": "Organization", name: post.author || SITE_NAME },
      publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
      mainEntityOfPage: url,
      url,
      ...(post.cover?.original ? { image: post.cover.original } : {}),
      ...(post.tags?.length ? { keywords: post.tags.join(", ") } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];
}
