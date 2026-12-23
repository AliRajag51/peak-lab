/*
 * WordPress lists what was ordered by name, as it was called on that day. A
 * product that was renamed since then is still found by its earlier name.
 */
const EARLIER_NAMES = {
  "glp-3": ["GLP-3"], // GLP-3R since 22 Dec 2026 (Jesse)
};

/* Orders write "80mg - GHK-Cu" with a hyphen where the catalogue's name has a dash (KLOW). */
const plain = (name) => String(name || "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, " ").trim();

/** The catalogue product an ordered item is ("GLP-3 - 5mg"), or null. The longest name that fits wins. */
export function productOfItem(itemName, products) {
  if (!itemName) return null;
  const ordered = plain(itemName);
  let best = null;
  let length = 0;
  for (const product of products) {
    for (const name of [product.name, ...(EARLIER_NAMES[product.id] || [])].map(plain)) {
      if (name && name.length > length && ordered.startsWith(name)) {
        best = product;
        length = name.length;
      }
    }
  }
  return best;
}
