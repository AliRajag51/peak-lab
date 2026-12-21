import React from "react";
import { money } from "../data/products";
import { FREE_SHIPPING } from "../data/rewards";

/* Closing call to action, after Live Pure USA's: a soft ice-blue band with two
   tilted vials at its corners, one centred line with an animated underlined
   phrase, and a single pill button with a long arrow. */
export default function FinalCta() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className="bg-white px-3 py-10 sm:px-5 md:py-14"
    >
      <div className="cta-band relative isolate mx-auto max-w-7xl overflow-hidden">
        <span aria-hidden="true" className="cta-corner cta-corner-left">
          <img
            src="/assets/vials/ghk-cu-50mg.webp"
            alt=""
            loading="lazy"
            className="cta-vial"
            data-d="14"
          />
        </span>
        <span aria-hidden="true" className="cta-corner cta-corner-right">
          <img
            src="/assets/vials/bpc-157-5mg.webp"
            alt=""
            loading="lazy"
            className="cta-vial"
            data-d="-14"
          />
        </span>

        <div className="cta-inner reveal">
          <h2 id="cta-heading" className="cta-title">
            Research-grade peptides at 99%+ purity, independently lab tested.
            We cut costs, <span className="cta-mark">not corners.</span>
          </h2>

          <a href="/shop" className="cta-button">
            Shop now
            <svg aria-hidden="true" fill="none" viewBox="0 0 45 12">
              <path d="M0 6h43M38 1l5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </a>

          <p className="mt-5 text-[13.5px] text-ink/60">
            Free shipping on orders {money(FREE_SHIPPING).replace(/\.00$/, "")}+ ·{" "}
            <a
              href="/membership"
              className="font-semibold text-blue-deep underline underline-offset-4 hover:text-ink"
            >
              Members save 20%
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
