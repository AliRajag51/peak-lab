/*
 * WordPress lists what was ordered by name, as it was called on that day. A
 * product that was renamed since then is still found by its earlier name.
 */
const EARLIER_NAMES = {
  "glp-3": ["GLP-3"], // GLP-3R since 22 Dec 2026 (Jesse)
};

/** The catalogue product an ordered item is ("GLP-3 - 5mg"), or null. The longest name that fits wins. */
export function productOfItem(itemName, products) {
  if (!itemName) return null;
  let best = null;
  let length = 0;
  for (const product of products) {
    for (const name of [product.name, ...(EARLIER_NAMES[product.id] || [])]) {
      if (name && name.length > length && itemName.startsWith(name)) {
        best = product;
        length = name.length;
      }
    }
  }
  return best;
}
