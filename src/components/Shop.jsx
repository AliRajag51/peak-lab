import React from "react";
import ProductCard from "./ProductCard";
import { homeBestsellers } from "../data/products";

export default function Shop(props) {
  return (
    <section id="shop" className="bg-ground py-12 md:py-16 lg:pt-8 scroll-mt-24">
      <div className="wrap">
        <div className="reveal mb-8 max-w-[640px] md:mb-12 lg:mb-6 lg:flex lg:max-w-none lg:items-end lg:justify-between lg:gap-10">
          <h2 className="h-section">Bestsellers</h2>
          <p className="mt-3 text-muted text-[15.5px] sm:text-[17px] leading-relaxed lg:mt-0 lg:max-w-[460px] lg:text-right lg:text-[15.5px]">
            Our most-ordered research peptides. 99%+ purity, third-party tested
            and shipped same day.
          </p>
        </div>
        <ul
          className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-[15px]"
          id="grid"
        >
          {homeBestsellers.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </ul>
        <div className="mt-8 text-center">
          <a href="/shop" className="btn btn-line">
            Shop all products
          </a>
        </div>
      </div>
    </section>
  );
}
