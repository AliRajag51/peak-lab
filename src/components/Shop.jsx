import React from "react";
import ProductCard from "./ProductCard";
import { bestsellers } from "../data/products";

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
          {bestsellers.map((product, index) => (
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
