import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { kitProducts } from "../data/products";
import { TIERS } from "../data/pricing";
import ProductCard from "./ProductCard";

// The volume deal on the home page: the deal steps, then the real products, drawn with the shop's own
// product card (owner, 22 Dec 2026: the separate 10-vial kit cards are gone, as on StrikePoint). The
// volume price is taken off in the cart when 3, 5 or 10 of one size are added.
export default function BulkSavings() {
  // 10 vials, 40% off is picked first: the deal we push. The pick sets how many each card adds.
  const [picked, setPicked] = useState(10);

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
              size, on top of the sale price. Pick a deal: each card adds that many.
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
          {kitProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} pack={picked} />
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
