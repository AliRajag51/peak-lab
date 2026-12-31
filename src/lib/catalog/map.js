/*
 * WooCommerce Store API catalogue -> the product shape the Peak Lab UI renders.
 * Pure and isomorphic: runs on the server (src/lib/wp/catalog.js) and in tests.
 *
 * WooCommerce is the single source of truth for names, slugs, descriptions,
 * categories, sizes/variations, SKUs, prices, sale prices, stock and images.
 * Nothing here invents a number: a value WooCommerce does not hold stays empty.
 * Local design data (src/data/presentation.js) contributes presentation only:
 * transparent vial cut-outs, kit renders, class/form/storage labels.
 */

import { decodeText, plainText, sizeLabel, amountOf, toMajor } from "./text.js";
import { activeBatchByCompound, compoundOfSku } from "../coa/batches.js";

export const COA_LIBRARY = "/coa";

// WooCommerce category slug -> UI category, in priority order.
const CATEGORY_ORDER = [
  ["memberships", "membership"],
  ["sprays", "sprays"],
  ["bulk-peptide-kits", "kits"],
  ["glps", "glps"],
  ["blends", "blends"],
  ["supplies", "supplies"],
  ["peptides", "peptides"],
];

const LABELS = {
  glps: "GLP research compound",
  blends: "Research blend",
  peptides: "Research peptide",
  supplies: "Laboratory supply",
  sprays: "Research atomizer",
  kits: "10-vial research kit",
  membership: "Peak Lab membership",
};

const FORMS = {
  sprays: "Research atomizer",
  kits: "10-vial kit",
  membership: "Membership",
};

const LIQUID = /\b(water|acid)\b/i;
// B12, L-Carnitine and Lipo-C are not supplies (Jesse, 22 Dec 2026): they sit with Lipo-C w/ B12 under Blends.
const NUTRIENT = /\b(carnitine|lipo-?c|b12)\b/i;

function uiCategories(product) {
  const slugs = new Set((product.categories || []).map((c) => c.slug));
  const mapped = CATEGORY_ORDER.filter(([slug]) => slugs.has(slug)).map(([, ui]) => ui);
  if (!mapped.length) {
    // Uncategorised on WordPress: infer the shelf from the name, never the price.
    if (/storage case/i.test(product.name)) mapped.push("supplies");
    else if (NUTRIENT.test(product.name)) mapped.push("blends");
    else if (LIQUID.test(product.name)) mapped.push("supplies");
    else mapped.push("peptides");
  }
  return { category: mapped[0], also: mapped.slice(1), wcCategories: [...slugs] };
}

const normName = (value) =>
  decodeText(value)
    .toLowerCase()
    .replace(/\bresearch\b|\bpeptide\b|\bacetate\b/g, "")
    .replace(/[^a-z0-9]+/g, "");

/** Index local design products by WooCommerce slug (alias, then name). */
export function buildEnrichment(localProducts, aliases, wcProducts) {
  const bySlug = new Map();
  const wcByName = new Map(wcProducts.map((p) => [normName(p.name), p.slug]));
  const wcSlugs = new Set(wcProducts.map((p) => p.slug));
  const legacy = {};
  for (const local of localProducts) {
    const slug =
      (aliases[local.id] && wcSlugs.has(aliases[local.id]) && aliases[local.id]) ||
      (wcSlugs.has(local.id) && local.id) ||
      wcByName.get(normName(local.name)) ||
      null;
    if (!slug) continue;
    if (!bySlug.has(slug)) bySlug.set(slug, local);
    if (local.id !== slug) legacy[local.id] = slug;
  }
  return { bySlug, legacy };
}

/** First sentence or two, at most ~220 characters, cut at a sentence or word. */
function summary(text, max = 220) {
  if (!text) return null;
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = cut.match(/^[\s\S]*[.!?](?=\s)/);
  if (sentence && sentence[0].length > 80) return sentence[0].trim();
  return `${cut.replace(/\s+\S*$/, "").trim()}…`;
}

function sizeFromName(name) {
  const match = decodeText(name).match(/(\d[\d,.]*)\s*(mg|mcg|ml|iu)\b/i);
  return match ? sizeLabel(match[0]) : null;
}

function priceOf(prices) {
  const minor = Number.isInteger(prices?.currency_minor_unit) ? prices.currency_minor_unit : 2;
  const price = toMajor(prices?.price, minor);
  const regular = toMajor(prices?.regular_price, minor);
  return { price, was: regular != null && price != null && regular > price ? regular : null };
}

/**
 * WooCommerce media is served through Next's image optimizer (same origin):
 * the storefront fetches each file from WordPress once and caches it, so
 * browsers never hotlink peaklabpeptides.com (a page of ~120 cards otherwise
 * fires ~120 parallel requests at the live host, which its firewall can
 * throttle). Widths must be in Next's default deviceSizes/imageSizes.
 */
const UPLOADS = /^https:\/\/(www\.)?peaklabpeptides\.com\/wp-content\/uploads\//;
export function mediaUrl(src, width = 640) {
  if (!src || !UPLOADS.test(src)) return src || null;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=80`;
}

const imageOf = (images) => mediaUrl(images?.[0]?.thumbnail || images?.[0]?.src, 640);
const largeImageOf = (images) => mediaUrl(images?.[0]?.src, 1080);

function variationLabel(variation) {
  const fromAttributes = (variation.attributes || []).map((a) => a?.value).filter(Boolean);
  const raw = fromAttributes.length
    ? fromAttributes.join(" / ")
    : String(variation.variation || "").replace(/^[^:]+:\s*/, "");
  return sizeLabel(raw);
}

function stockOf(entity) {
  // WooCommerce refuses what is not in stock; a size on backorder counts as in stock there.
  const inStock = entity.is_in_stock !== false;
  const { text = "", class: marks = "" } = entity.stock_availability || {};
  // The marks of the plugin Peak Lab Stock Options. Backorder: only where WooCommerce says so to the shopper. A size set
  // to "Allow" without notifying is sold as usual, and many are.
  const stock = !inStock
    ? /\bpl-in-testing\b/.test(marks) ? "testing" : "out"
    : text && /\bavailable-on-backorder\b/.test(marks) ? "backorder" : null;
  // The day it is expected to ship again, where Devin gave one.
  const ships = stock === "backorder" ? marks.match(/\bpl-ships-(\d{4}-\d{2}-\d{2})\b/)?.[1] : null;
  return {
    inStock,
    ...(ships ? { ships } : {}),
    ...(stock ? { stock } : {}),
    ...(!inStock && /\bpl-notify\b/.test(marks) ? { notify: true } : {}),
    purchasable: inStock && entity.is_purchasable !== false,
    lowStock: Number.isFinite(Number(entity.low_stock_remaining)) ? Number(entity.low_stock_remaining) : null,
  };
}

function mapSizes(product, variations, category, local) {
  // Kit render for a WooCommerce size label, where the design has one.
  const kitFor = (label) => {
    const key = label.replace(/\s/g, "");
    const hit = Object.entries(local?.kits || {}).find(([size]) => sizeLabel(size).replace(/\s/g, "") === key);
    return hit ? hit[1] : null;
  };

  if (product.type === "variable" && variations.length) {
    return variations
      .map((variation) => {
        const label = variationLabel(variation) || "Each";
        return {
          size: label,
          ...priceOf(variation.prices),
          image: imageOf(variation.images) || imageOf(product.images),
          imageLarge: largeImageOf(variation.images) || largeImageOf(product.images),
          kit: kitFor(label),
          variationId: variation.id,
          sku: variation.sku || "",
          ...stockOf(variation),
        };
      })
      .sort((a, b) => amountOf(a.size) - amountOf(b.size) || a.size.localeCompare(b.size));
  }

  const fallback = { sprays: "Atomizer", kits: "Kit", membership: "Membership" }[category] || "Each";
  // Cases are cases whatever their name says they hold.
  const label = /storage case/i.test(product.name) ? "Case" : sizeFromName(product.name) || fallback;
  return [
    {
      size: label,
      ...priceOf(product.prices),
      image: imageOf(product.images),
      imageLarge: largeImageOf(product.images),
      kit: kitFor(label),
      variationId: null,
      sku: product.sku || "",
      ...stockOf(product),
    },
  ];
}

function certificateFor(compound, active) {
  return compound ? active.get(compound) || null : null;
}

/**
 * Map the whole Store API catalogue.
 * snapshot: { products, variations }   (raw Store API objects)
 * options:  { localProducts, aliases, certificates }
 */
export function mapCatalog(snapshot, { localProducts = [], aliases = {}, certificates = [], replaced = {} } = {}) {
  const sold = (snapshot.products || []).filter((p) => ["simple", "variable"].includes(p.type));
  // A product another one stands in for is left out, but only while that other one is there.
  const live = new Set(sold.map((p) => p.slug));
  const gone = Object.entries(replaced).filter(([slug, by]) => live.has(slug) && live.has(by));
  const wcProducts = sold.filter((p) => !gone.some(([slug]) => slug === p.slug));
  const byParent = new Map();
  for (const variation of snapshot.variations || []) {
    const list = byParent.get(variation.parent) || [];
    list.push(variation);
    byParent.set(variation.parent, list);
  }

  const { bySlug, legacy } = buildEnrichment(localProducts, aliases, wcProducts);
  const knownCodes = new Set(certificates.map((c) => c.compound).filter(Boolean));
  const active = activeBatchByCompound(certificates);

  const all = wcProducts.map((product, index) => {
    const { category, also, wcCategories } = uiCategories(product);
    const local = bySlug.get(product.slug) || null;
    const sizes = mapSizes(product, byParent.get(product.id) || [], category, local);
    const sku = product.sku || sizes.find((s) => s.sku)?.sku || "";
    const compound = compoundOfSku(sizes.find((s) => s.sku)?.sku || product.sku, knownCodes);
    const certificate = certificateFor(compound, active);
    // WordPress long descriptions are full spec sheets; the UI lead takes a
    // short summary and the whole text is kept for the details section.
    const details = plainText(product.description) || null;
    const description =
      summary(plainText(product.short_description)) ||
      summary(details) ||
      null;
    const liquid = LIQUID.test(product.name) || NUTRIENT.test(product.name);
    const name = decodeText(product.name);

    return {
      id: product.slug,
      wcId: product.id,
      slug: product.slug,
      name,
      sku,
      type: product.type,
      category,
      also,
      wcCategories,
      // WooCommerce's category names, as the tracking tags report them (src/lib/tracking.js)
      wcCategoryNames: (product.categories || []).map((c) => decodeText(c.name || "")).filter(Boolean),
      className: local?.className || LABELS[category],
      description,
      details,
      form: local?.form || FORMS[category] || (liquid ? "Liquid" : "Lyophilised powder"),
      storage: category === "peptides" || category === "glps" || category === "blends"
        ? local?.storage === undefined ? "−20°C (−4°F) long term" : local.storage
        : local?.storage ?? null,
      image: sizes[0]?.image || imageOf(product.images),
      imageLarge: largeImageOf(product.images),
      gallery: (product.images || []).map((img) => ({ src: mediaUrl(img.src, 1080), thumbnail: mediaUrl(img.thumbnail || img.src, 384), alt: img.alt || name })),
      // Approved transparent cut-out from the design, where one exists.
      vial: local?.vial || null,
      sizes,
      onSale: product.on_sale === true,
      inStock: sizes.some((s) => s.inStock),
      compound,
      purity: certificate?.purity || null,
      batch: certificate?.batch || null,
      lab: certificate?.lab || null,
      coa: certificate?.url || COA_LIBRARY,
      url: `/product/${product.slug}`,
      permalink: product.permalink || null,
      menuOrder: index,
      ...(category === "membership" ? { single: true, volume: false, url: "/membership" } : {}),
      ...(/storage case/i.test(product.name) || category === "sprays" || category === "kits" ? { volume: false } : {}),
    };
  });

  for (const [slug, by] of Object.entries(replaced)) if (live.has(by)) legacy[slug] = by;
  return { products: all, legacy };
}
