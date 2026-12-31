import { memberPrice } from "./member.js";
import { TIERS, lineTotal, tierFor } from "./pricing.js";
import { stockState } from "./stock.js";

/*
 * The products on /pricing, in the order and under the names of the client's design (blends are named by their
 * compounds there on purpose). Only the choice of products is kept here: sizes, prices, stock and pictures are
 * WooCommerce's, and a product or size that is not sold any more leaves the list by itself. A last entry spells out
 * a size WooCommerce gives short.
 */
export const PRICE_LIST = [
  ["bpc-157", "BPC-157", "Peptides"],
  ["tb-500-peptide", "TB-500", "Peptides"],
  ["ghk-cu", "GHK-Cu", "Peptides"],
  ["mots-c-10mg", "MOTS-c", "Peptides"],
  ["tesamorelin", "Tesamorelin", "Peptides"],
  ["glp-3", "GLP-3R", "GLPs"],
  ["wolverine-stack-bpc-157-tb-500", "BPC-157 and TB-500 blend", "Blends"],
  ["cjc-1295-no-dac-ipamorelin", "CJC-1295 No DAC and Ipamorelin", "Blends", { "5 mg": "5 mg + 5 mg vial (10 mg total)" }],
  ["klow-80mg", "GHK-Cu, TB-500, BPC-157 and KPV blend", "Blends"],
  ["bacteriostatic-water", "Bacteriostatic Water with 0.9% Benzyl Alcohol", "Supplies"],
];
export const PRICE_CATEGORIES = ["All", "Peptides", "GLPs", "Blends", "Supplies"];

const amountIn = (size) => Number.parseFloat(String(size).replace(/,/g, "")) || 0;
const cents = (value) => Math.round(value * 100) / 100;

/** One row per size, smallest first. `find` is the catalogue's findProduct. */
export function priceRows(find) {
  return PRICE_LIST.flatMap(([slug, name, category, sizeText]) => {
    const product = find(slug);
    return [...(product?.sizes || [])]
      .filter((size) => size.price > 0)
      .sort((a, b) => amountIn(a.size) - amountIn(b.size))
      .map((size, index) => ({
        key: `${slug}:${size.variationId || size.size}`,
        slug, name, category, product,
        first: index === 0,
        size: size.size,
        label: sizeText?.[size.size] || `${size.size} ${category === "Supplies" ? "bottle" : "vial"}`,
        image: size.image || product.image,
        inStock: size.inStock !== false,
        stock: stockState(size),
        price: size.price,
        member: memberPrice(size.price),
      }));
  });
}

/**
 * What a number of vials of one size costs, the way WooCommerce charges it (Peak Lab Deals): bulk pricing from 3
 * vials, and for a member 10% off the bulk price, or 20% off 1 or 2 vials.
 */
export function vialQuote(row, quantity) {
  const total = lineTotal(row.product, row.price, quantity);
  const bulk = tierFor(quantity).min > 1;
  return {
    tier: TIERS.indexOf(tierFor(quantity)),
    bulk,
    total,
    each: cents(total / quantity),
    saved: cents(row.price * quantity - total),
    member: { each: cents(lineTotal(row.product, row.price, quantity, true) / quantity), total: lineTotal(row.product, row.price, quantity, true) },
  };
}
