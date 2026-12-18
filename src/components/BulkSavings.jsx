import React, { useState } from "react";
import { Check, ArrowRight } from "lucide-react";
import { useSite } from "../SiteContext";
import { kitProducts, money } from "../data/products";
import { TIERS, lineTotal } from "../data/pricing";

function KitCard({ product, tier }) {
  const { add } = useSite();
  const [added, setAdded] = useState(false);
  const variant = product.sizes[0];
  const quantity = tier.min;
  const kit = quantity >= 10;
  const total = lineTotal(product, variant.price, quantity);
  const full = variant.price * quantity;
  // Below the 10-vial tier, show what moving up would save on each vial.
  const kitEach = lineTotal(product, variant.price, 10) / 10;
  const more = kit ? 0 : Math.round((total / quantity - kitEach) * 100) / 100;
  const name = kit ? `${product.name} 10-vial kit` : `${product.name} · ${quantity} vials`;

  const addKit = () => {
    add(product.id, variant.size, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <li className="kit-card">
      <a href={`${product.url}?qty=${quantity}`} className="kit-media" aria-label={`View ${name}`}>
        <img
          src={kit ? variant.kit : variant.image || product.image}
          alt={kit ? `Ten ${product.name} ${variant.size} vials` : `${product.name} ${variant.size}`}
          loading="lazy"
        />
        <span className="sale-badge absolute left-2 top-2 sm:left-3 sm:top-3">{tier.saving}</span>
      </a>
      <div className="flex flex-1 flex-col p-2 pt-3 sm:px-3 sm:pb-3">
        <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.02em] sm:text-lg">{name}</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {variant.size} · {money(total / quantity)} a vial
        </p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="tnum text-[18px] font-bold tracking-tight sm:text-xl">{money(total)}</span>
          <s className="tnum text-[13px] text-muted">
            <span className="sr-only">{quantity} single vials cost </span>
            {money(full)}
          </s>
        </p>
        <p className="kit-save" data-more={more > 0 || undefined}>
          {more > 0 ? `Save ${money(more)} more a vial with 10` : `You save ${money(full - total)}`}
        </p>
        <button
          type="button"
          className={`btn mt-auto w-full ${added ? "btn-line" : "btn-ink"}`}
          onClick={addKit}
          aria-label={`Add ${name} to cart`}
        >
          {added ? (
            <>
              <Check size={14} strokeWidth={2.5} aria-hidden="true" /> Added
            </>
          ) : kit ? (
            "Add kit"
          ) : (
            `Add ${quantity} vials`
          )}
        </button>
      </div>
    </li>
  );
}

export default function BulkSavings() {
  // The 10-vial, 40% off tier is selected first: it's the deal we push.
  const [picked, setPicked] = useState(10);
  const tier = TIERS.find((item) => item.min === picked);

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
              size, on top of the sale price. Pick a deal to see the prices.
            </p>
          </div>
          <div className="bulk-steps" role="group" aria-label="Choose a volume discount">
            {TIERS.slice(1).map((item) => (
              <button
                key={item.min}
                type="button"
                aria-pressed={item.min === picked}
                data-top={item.min === 10 || undefined}
                onClick={() => setPicked(item.min)}
              >
                {item.min === 10 && <em>Best deal</em>}
                <span>{item.label}</span>
                <strong>{item.saving}</strong>
              </button>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
          {kitProducts.map((product) => (
            <KitCard key={product.id} product={product} tier={tier} />
          ))}
        </ul>
        <p className="mt-6 text-[14px] text-muted">
          Volume pricing works on every vial in the store.{" "}
          <a
            href="/shop"
            className="inline-flex items-center gap-1 font-semibold text-blue-deep underline underline-offset-4"
          >
            Choose your vials <ArrowRight size={14} aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  );
}
