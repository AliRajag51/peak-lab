import React, { useState } from "react";
import { Check, ArrowRight } from "lucide-react";
import { useSite } from "../SiteContext";
import { kitProducts, kitSaving, money } from "../data/products";

// One real WooCommerce 10-vial kit product: name, size, price, regular price,
// stock and image all come from WooCommerce; nothing is computed here except
// the per-vial figure and the saving shown from those two WooCommerce prices.
function KitCard({ product }) {
  const { add } = useSite();
  const [added, setAdded] = useState(false);
  const variant = product.sizes[0];
  const name = product.name;
  const saved = variant.was ? variant.was - variant.price : 0;
  const off = variant.was ? Math.round((saved / variant.was) * 100) : 0;
  const soldOut = variant.purchasable === false;

  const addKit = () => {
    add(product.id, variant.size, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <li className="kit-card">
      <a href={product.url} className="kit-media" aria-label={`View ${name}`}>
        <img src={variant.image || product.image} alt={`${name} ${variant.size}`} loading="lazy" />
        {off > 0 && <span className="sale-badge absolute left-2 top-2 sm:left-3 sm:top-3">{off}% off</span>}
      </a>
      <div className="flex flex-1 flex-col p-2 pt-3 sm:px-3 sm:pb-3">
        <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.02em] sm:text-lg">{name}</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {variant.size} · {money(variant.price / 10)} a vial
        </p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="tnum text-[18px] font-bold tracking-tight sm:text-xl">{money(variant.price)}</span>
          {variant.was && (
            <s className="tnum text-[13px] text-muted">
              <span className="sr-only">Regular price </span>
              {money(variant.was)}
            </s>
          )}
        </p>
        {saved > 0 && <p className="kit-save">You save {money(saved)}</p>}
        <button
          type="button"
          className={`btn mt-auto w-full ${added ? "btn-line" : "btn-ink"}`}
          onClick={addKit}
          disabled={soldOut}
          aria-label={`Add ${name} to cart`}
        >
          {added ? (
            <>
              <Check size={14} strokeWidth={2.5} aria-hidden="true" /> Added
            </>
          ) : soldOut ? (
            "Sold out"
          ) : (
            "Add kit"
          )}
        </button>
      </div>
    </li>
  );
}

export default function BulkSavings() {
  return (
    <section id="bulk" aria-labelledby="bulk-heading" className="scroll-mt-24 bg-white py-12 md:py-16">
      <div className="wrap">
        <div className="reveal mb-7 grid items-end gap-6 md:mb-9 lg:grid-cols-2 lg:gap-12">
          <div>
            <h2 id="bulk-heading" className="h-section">
              Buy 10 vials
              {kitSaving > 0 ? (
                <>
                  , <span className="grad-text">save up to {kitSaving}%.</span>
                </>
              ) : (
                "."
              )}
            </h2>
            <p className="mt-3 max-w-[52ch] text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
              Ten vials of the same compound in one kit, priced below buying
              the vials one by one.
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
          {kitProducts.map((product) => (
            <KitCard key={product.id} product={product} />
          ))}
        </ul>
        <p className="mt-6 text-[14px] text-muted">
          Kits are available for most compounds in the store.{" "}
          <a
            href="/shop"
            className="inline-flex items-center gap-1 font-semibold text-blue-deep underline underline-offset-4"
          >
            Shop all products <ArrowRight size={14} aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  );
}
