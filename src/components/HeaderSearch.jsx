import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { follow } from "../router";
import { money, price } from "../data/products";
import { searchProducts } from "../data/search";

const SHOWN = 6;
// Product names only: the research names in data/search.js find products but are never suggested.
const SUGGESTIONS = ["BPC-157", "GHK-Cu", "MOTS-c", "TB-500", "Atomizer", "BAC water"];

// Search in the main nav: a field on wide screens, an icon below that. Either
// opens a panel under the header with live results.
export default function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const panel = useRef(null);

  const results = useMemo(() => (query.trim() ? searchProducts(query) : []), [query]);
  const shown = results.slice(0, SHOWN);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const away = (event) => {
      if (!panel.current?.contains(event.target) && !event.target.closest?.("[data-search-open]"))
        setOpen(false);
    };
    const escape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  // Leaving the page closes the panel.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("peak:navigate", close);
    window.addEventListener("popstate", close);
    return () => {
      window.removeEventListener("peak:navigate", close);
      window.removeEventListener("popstate", close);
    };
  }, []);

  const go = (to) => {
    setOpen(false);
    setQuery("");
    follow(to);
  };

  const submit = (event) => {
    event.preventDefault();
    if (shown[active] && query.trim()) go(shown[active].url);
    else if (query.trim()) go(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const keys = (event) => {
    if (!shown.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % shown.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + shown.length) % shown.length);
    }
  };

  return (
    <>
      <button
        type="button"
        data-search-open
        aria-label="Search products"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="nav-search-trigger"
      >
        <Search size={18} strokeWidth={1.9} aria-hidden="true" />
        <span className="nav-search-label">Search peptides</span>
      </button>

      {open && (
        <div ref={panel} className="nav-search-panel" role="dialog" aria-label="Search products">
          <form onSubmit={submit} role="search" className="nav-search-form">
            <Search size={19} strokeWidth={1.9} aria-hidden="true" />
            <label className="sr-only" htmlFor="nav-search">
              Search products
            </label>
            <input
              id="nav-search"
              ref={input}
              type="search"
              autoComplete="off"
              placeholder="Search peptides, e.g. MOTS-c"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={keys}
              aria-controls="nav-search-results"
            />
            <button type="button" aria-label="Close search" onClick={() => setOpen(false)}>
              <X size={18} strokeWidth={1.9} />
            </button>
          </form>

          {!query.trim() ? (
            <div className="nav-search-hints">
              <p>Popular searches</p>
              <div>
                {SUGGESTIONS.map((word) => (
                  <button key={word} type="button" onClick={() => setQuery(word)}>
                    {word}
                  </button>
                ))}
              </div>
            </div>
          ) : shown.length ? (
            <>
              <ul id="nav-search-results" className="nav-search-results">
                {shown.map((product, index) => (
                  <li key={product.id}>
                    <a
                      href={product.url}
                      aria-current={index === active ? "true" : undefined}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => setOpen(false)}
                    >
                      <img src={product.image} alt="" loading="lazy" />
                      <span>
                        <strong>{product.name}</strong>
                        <small>{product.className}</small>
                      </span>
                      {price(product) != null && <em>{money(price(product))}</em>}
                    </a>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="nav-search-all"
                onClick={() => go(`/shop?q=${encodeURIComponent(query.trim())}`)}
              >
                See all {results.length} {results.length === 1 ? "result" : "results"}
                <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </>
          ) : (
            <p className="nav-search-empty">
              No products match “{query}”. Try another product name.
            </p>
          )}
        </div>
      )}
    </>
  );
}
