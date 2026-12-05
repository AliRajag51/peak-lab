import React from "react";
import ProductCard from "./ProductCard";
import { products, moreProducts } from "../data/products";

export default function Shop(props) {
  return (
    <section id="shop" className="bg-ground py-12 md:py-16 scroll-mt-24">
      <div className="wrap">
        <div className="reveal max-w-[640px] mb-8 md:mb-12">
          <h2 className="h-section">Bestseller</h2>
          <p className="mt-3 text-muted text-[15.5px] sm:text-[17px] leading-relaxed">
            Our most-ordered research peptides. 99%+ purity, third-party tested
            and shipped same day.
          </p>
        </div>
        <ul
          className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-[15px]"
          id="grid"
        >
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </ul>

        <div className="reveal mt-10 rounded-[22px] bg-white border border-ink/[.07] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center gap-5 justify-between">
          <div className="min-w-0">
            <p className="font-display font-bold text-[18px] tracking-[-0.02em]">
              125 products in the full catalog
            </p>
            <div className="mt-3 flex flex-wrap gap-2" id="more">
              {moreProducts.map((name) => (
                <a
                  key={name}
                  href="https://peaklabpeptides.com/shop/"
                  className="h-9 px-3.5 inline-flex items-center rounded-full bg-ground text-[13px] font-semibold text-ink/80 hover:bg-ink hover:text-white transition-colors"
                >
                  {name}
                </a>
              ))}
            </div>
          </div>
          <a
            href="https://peaklabpeptides.com/shop/"
            className="btn btn-ink shrink-0 magnetic"
          >
            Shop all peptides
            <span className="bubble" aria-hidden="true">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
