import React, { useState } from "react";
import { Check, ArrowRight } from "lucide-react";
import { useSite } from "../SiteContext";
import { kitProducts, money } from "../data/products";
import { TIERS, lineTotal } from "../data/pricing";

function KitCard({ product }) {
  const { add } = useSite();
  const [added, setAdded] = useState(false);
  const variant = product.sizes[0];
  const total = lineTotal(product, variant.price, 10);

  const addKit = () => {
    add(product.id, variant.size, 10);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <li className="kit-card">
      <a
        href={`${product.url}?qty=10`}
        className="kit-media"
        aria-label={`View the ${product.name} 10-vial kit`}
      >
        <img src={variant.kit} alt={`Ten ${product.name} ${variant.size} vials`} loading="lazy" />
        <span className="sale-badge absolute left-2 top-2 sm:left-3 sm:top-3">40% off</span>
      </a>
      <div className="flex flex-1 flex-col p-2 pt-3 sm:px-3 sm:pb-3">
        <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.02em] sm:text-lg">
          {product.name} 10-vial kit
        </h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {variant.size} · {money(total / 10)} a vial
        </p>
        <p className="mb-3 mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="tnum text-[18px] font-bold tracking-tight sm:text-xl">{money(total)}</span>
          <s className="tnum text-[13px] text-muted">
            <span className="sr-only">Ten single vials cost </span>
            {money(variant.price * 10)}
          </s>
        </p>
        <button
          type="button"
          className={`btn mt-auto w-full ${added ? "btn-line" : "btn-ink"}`}
          onClick={addKit}
          aria-label={`Add ${product.name} 10-vial kit to cart`}
        >
          {added ? (
            <>
              <Check size={14} strokeWidth={2.5} aria-hidden="true" /> Added
            </>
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
              Buy 10 vials, <span className="grad-text">save 40%.</span>
            </h2>
            <p className="mt-3 max-w-[52ch] text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
              Volume pricing applies on its own when you add vials of the same
              size, on top of the sale price.
            </p>
          </div>
          <ul className="bulk-steps" aria-label="Volume discounts">
            {TIERS.slice(1).map((tier) => (
              <li key={tier.min} data-top={tier.min === 10 || undefined}>
                <span>{tier.label}</span>
                <strong>{tier.saving}</strong>
              </li>
            ))}
          </ul>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
          {kitProducts.map((product) => (
            <KitCard key={product.id} product={product} />
          ))}
        </ul>
        <p className="mt-6 text-[14px] text-muted">
          Volume pricing works on every vial in the store.{" "}
          <a
            href="/#shop"
            className="inline-flex items-center gap-1 font-semibold text-blue-deep underline underline-offset-4"
          >
            Choose your vials <ArrowRight size={14} aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  );
}
