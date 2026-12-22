/*
 * Storefront merchandising: which WooCommerce products the design features
 * where. This is presentation only. Every name, price, stock state and image
 * shown for these products comes from WooCommerce; only the choice and order
 * of featured items lives here (client-curated, as in the original design).
 * Slugs are WooCommerce product slugs. A slug missing from the catalogue is
 * skipped, never invented.
 */

// Client's order: GLP-3 first, then GLP-1 T.
export const BESTSELLER_SLUGS = [
  "glp-3",
  "glp-1-t",
  "tesamorelin",
  "klow-80mg",
  "bacteriostatic-water",
  "wolverine-stack-bpc-157-tb-500",
  "mots-c-10mg",
  "nad-peptide",
];

// Devin, 22 Dec 2026: not shown among the home page's bestsellers (still in the shop and search).
export const HOME_HIDDEN_SLUGS = ["hgh-191aa"];

// Devin, 22 Dec 2026: one BAC water. The separate 30 mL product is left out of the
// storefront; its address and carts that hold it lead to the 3 / 10 / 30 mL product.
export const REPLACED_SLUGS = {
  "bacteriostatic-water-with-9-benzyl-alcohol-30ml": "bacteriostatic-water",
};

// Hero lineup: GLP-3 opens in front.
export const HERO_SLUGS = ["glp-3", "bpc-157", "ghk-cu", "mots-c-10mg"];

// Vials pushed as 3, 5 and 10-vial deals on the home page (BulkSavings).
export const KIT_SLUGS = ["glp-3", "glp-1-t", "klow-80mg", "tesamorelin"];

/*
 * Local design ids (src/data/local-catalog.js) -> WooCommerce slugs, where the
 * names differ. Used to (1) carry approved design assets such as transparent
 * vial cut-outs and kit renders onto the live product, and (2) resolve old cart
 * entries and links that still use a design id. Pairs not listed here are
 * matched by normalised product name.
 */
export const LOCAL_ALIASES = {
  glp: "glp-3",
  klow: "klow-80mg",
  "bac-water": "bacteriostatic-water",
  wolverine: "wolverine-stack-bpc-157-tb-500",
  mots: "mots-c-10mg",
  nad: "nad-peptide",
  bpc: "bpc-157",
  ghk: "ghk-cu",
  "glp-4e": "glp-4-eloralintide",
  "tb-500": "tb-500-peptide",
  glow: "glow-70mg",
  "cjc-ipamorelin": "cjc-1295-no-dac-ipamorelin",
  "glp-1-c-s": "glp-1-c-glp-1-s",
  epithalon: "epithalon-10mg",
  semax: "semax-peptide",
  selank: "selank-peptide",
  "pt-141": "pt-141-10mg",
  "igf-des": "igf-des-2-mg",
  hcg: "hcg-peptide",
  hmg: "hmg-75iu",
  "ghrp-6": "ghrp-6-acetate",
  "ahk-cu": "ahk-cu-peptide",
  "ss-31": "ss-31-peptide",
  "slu-pp-332": "slu-pp-332-peptide",
  "thymosin-alpha-1": "thymosin-alpha-1-peptide",
  vip: "vip-peptide",
  "melanotan-1": "melanotan",
  cerebroprotein: "cerebroprotein-hydrolysate",
  dihexa: "dihexa-10mg",
  humanin: "humanin-10mg",
  cartalax: "cartalax-20mg",
  "follistatin-344": "follistatin-344-peptide",
  oxytocin: "oxytocin-acetate-2",
  "peg-mgf": "peg-mgf-2-mg",
  "acetic-acid": "acetic-acid-0-6",
  "hgh-fragment": "hgh-fragment-176-191",
  "case-compact": "peptide-storage-case-compact",
  "case-large": "peptide-storage-case-large",
  "case-mid-size": "peptide-storage-case-mid-size",
  "case-ultimate": "peptide-storage-case-ultimate",
  "membership-3-month": "monthly-membership",
  "membership-yearly": "yearly-membership-2-months-free",
};
