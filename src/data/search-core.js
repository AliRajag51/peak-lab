/*
 * Product search for the header and the shop, the same as StrikePoint's
 * (strike-point-peptides src/lib/search.ts). People search by the compound's
 * research name, a short form or a code, not only by our product name, so each
 * product also answers to the names below. These names are never shown as
 * suggestions: they only find the product. Spaces, dashes and case never matter
 * ("glp3r", "GLP3-R" and "GLP-3 R" are one search), the start of a name is
 * enough ("tirz", "reta"), and a one-letter slip in a longer word still finds it
 * ("semaglutid", "tirzepatyde").
 */

const plain = (text) => String(text ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Other names a product goes by, found by its WooCommerce name (vials, kits and atomizers alike). */
const ALIASES = [
  // retatrutide
  [/\bGLP-3R?\b/i, ["retatrutide", "reta", "ret", "glp3r", "glpr"]],
  // tirzepatide
  [/\bGLP-1 T\b/i, ["tirzepatide", "tirz", "tir", "glp1t", "glp2t", "glpt"]],
  // semaglutide
  [/\bGLP-1 S\b/i, ["semaglutide", "sema", "sem", "glp1s", "glps"]],
  // cagrilintide (often typed "cagrilitide")
  [/\bGLP-1 C\b/i, ["cagrilintide", "cagrilitide", "cagri", "cagr", "cag", "glp1c", "glpc"]],
  // cagrilintide + semaglutide together
  [/\bGLP-1 C \+ GLP-1 S\b/i, ["cagrisema"]],
  // eloralintide
  [/\bGLP-4\b/i, ["eloralintide", "elora", "glp4"]],
  // the BPC-157 + TB-500 blend
  [/BPC-157.{0,4}TB-500|Wolverine/i, ["wolverine", "bpc157tb500"]],
];

function namesOf(product) {
  const text = `${product.name} ${product.className || ""}`;
  const words = text.split(/[\s,()+/–—“”"]+/).map(plain).filter(Boolean);
  const aliases = ALIASES.filter(([pattern]) => pattern.test(product.name)).flatMap(([, names]) => names.map(plain));
  return { whole: plain(product.name), words, aliases };
}

/** At most `max` single-letter changes between a and b (insert, delete, swap one letter for another). */
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}

/** How well a product answers a search, higher is better; 0 is no match. */
export function searchScore(product, query) {
  const q = plain(query);
  if (!q) return 1;
  const { whole, words, aliases } = namesOf(product);
  // a short form ("sema", "tirz") means that compound before anything else spelled alike
  if (aliases.some((alias) => alias === q)) return words.includes(q) ? 8 : 7; // its own name says it too ("Wolverine Stack")
  if (whole.startsWith(q)) return 6;
  if (words.some((word) => word.startsWith(q))) return 4;
  if (aliases.some((alias) => alias.startsWith(q))) return 4;
  if (whole.includes(q) || aliases.some((alias) => alias.includes(q))) return 3;
  // a slip of a letter in a longer word; not for codes with digits ("glp1s" must not find GLP-1 T)
  if (q.length >= 5 && !/\d/.test(q)) {
    const max = q.length >= 9 ? 2 : 1;
    for (const word of [...words, ...aliases]) {
      if (word.length < 4) continue;
      if (near(q, word, max) || near(q, word.slice(0, q.length), max)) return 2;
    }
  }
  return 0;
}

export const matchesQuery = (product, query) => searchScore(product, query) > 0;

/** The products that answer a search, best first; among equals the shortest name (the single vial) first. */
export function searchList(query, list) {
  if (!plain(query)) return list;
  return list
    .map((product, index) => ({ product, index, score: searchScore(product, query) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.product.name.length - b.product.name.length || a.index - b.index)
    .map((hit) => hit.product);
}
