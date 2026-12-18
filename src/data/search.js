import { products } from "./products";

// Research names people type for the coded GLP products. Keys are product
// ids; atomizers of a coded compound pick up the same names.
const ALSO_KNOWN_AS = {
  glp: ["retatrutide", "reta", "glp3"],
  "glp-1-t": ["tirzepatide", "tirz", "tirze"],
  "glp-1-s": ["semaglutide", "sema"],
  "glp-1-c": ["cagrilintide", "cagri"],
  "glp-1-c-s": ["cagrilintide", "semaglutide", "cagrisema", "cagri", "sema"],
  "glp-4e": ["eloralintide", "elora"],
  "glp-3-atomizer": ["retatrutide", "reta", "glp3"],
  wolverine: ["bpc157", "tb500"],
};

const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const haystack = new Map(
  products.map((product) => [
    product.id,
    plain(
      [product.name, product.className, product.id, ...(ALSO_KNOWN_AS[product.id] || [])].join(" ")
    ),
  ])
);

export const matchesQuery = (product, query) =>
  haystack.get(product.id)?.includes(plain(query)) ?? false;

// Best matches first: names that start with the query, then any match.
export function searchProducts(query, list = products) {
  const wanted = plain(query);
  if (!wanted) return list;
  const hits = list.filter((product) => matchesQuery(product, wanted));
  const starts = (product) =>
    plain(product.name).startsWith(wanted) ||
    (ALSO_KNOWN_AS[product.id] || []).some((name) => plain(name).startsWith(wanted));
  return [...hits.filter(starts), ...hits.filter((product) => !starts(product))];
}
