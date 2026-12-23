import React, { useState } from "react";
import { Search } from "lucide-react";
import { bestsellersFirst, newArrivals } from "../data/products";
import ProductCard from "../components/ProductCard";
import { PageHead } from "../components/PageKit";
import { searchProducts } from "../data/search";
import { useSearch } from "../router";

const isNew = (product) => product.id === "glp-4e" || newArrivals.some((item) => item.id === product.id);

// A product shows under its own category and any it is also listed in.
const inCategory = (key) => (product) =>
  product.category === key || Boolean(product.also?.includes(key));

const FILTERS = [
  ["all", "All", () => true],
  ["glps", "GLPs", inCategory("glps")],
  ["peptides", "Peptides", inCategory("peptides")],
  ["blends", "Blends", inCategory("blends")],
  ["sprays", "Sprays", inCategory("sprays")],
  ["supplies", "Supplies", inCategory("supplies")],
  ["new", "New", isNew],
];

const price = (product) => product.sizes[0].price;
const SORTS = {
  best: ["Best sellers", null], // bestsellersFirst is already in this order
  low: ["Price, low to high", (a, b) => price(a) - price(b)],
  high: ["Price, high to low", (a, b) => price(b) - price(a)],
  name: ["Name, A to Z", (a, b) => a.name.localeCompare(b.name)],
};

export default function ShopPage() {
  const start = useSearch();
  const [filter, setFilter] = useState(
    FILTERS.some(([key]) => key === start.get("category")) ? start.get("category") : "all"
  );
  const [query, setQuery] = useState(start.get("q") || "");
  const [sort, setSort] = useState("best");

  // Keep the address shareable without adding a history entry per click.
  const choose = (key) => {
    setFilter(key);
    history.replaceState(null, "", key === "all" ? "/shop" : `/shop?category=${key}`);
  };

  const matches = FILTERS.find(([key]) => key === filter)[2];
  const shown = searchProducts(query, bestsellersFirst.filter(matches));
  if (SORTS[sort][1]) shown.sort(SORTS[sort][1]);

  return (
    <>
      <PageHead title="Shop research peptides">
        Third-party tested vials, blends and atomizers. Buy 10 or more of any vial
        and save 40%.
      </PageHead>
      <section className="wrap py-8 md:py-10" aria-label="Products">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="filter-row" role="group" aria-label="Filter by type">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="filter-chip"
                aria-pressed={key === filter}
                onClick={() => choose(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex w-full gap-2 md:w-auto">
            <label className="search-field min-w-0 flex-1 md:w-60">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search products</span>
              <input
                type="search"
                placeholder="Search products"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <label className="shrink-0">
              <span className="sr-only">Sort by</span>
              <select className="sort-select" value={sort} onChange={(event) => setSort(event.target.value)}>
                {Object.entries(SORTS).map(([key, [label]]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <p className="mb-4 mt-6 text-[14px] text-muted" aria-live="polite">
          {shown.length} {shown.length === 1 ? "product" : "products"}
        </p>

        {shown.length ? (
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] md:grid-cols-3 lg:grid-cols-4">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} still />
            ))}
          </ul>
        ) : (
          <div className="py-16 text-center">
            <p className="text-lg font-semibold">No products match “{query}”</p>
            <button
              type="button"
              className="btn btn-line mt-5"
              onClick={() => {
                setQuery("");
                choose("all");
              }}
            >
              Show all products
            </button>
          </div>
        )}
      </section>
    </>
  );
}
