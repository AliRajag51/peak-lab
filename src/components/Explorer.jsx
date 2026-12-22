import React, { useState } from "react";
import { useSite } from "../SiteContext";
import { products, money, price, memberPrice } from "../data/products";
import { BusyLabel } from "./Busy";

export default function Explorer() {
  const { add, adding } = useSite();
  const [selected, setSelected] = useState(0);
  const [sizeIndex, setSizeIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const product = products[selected];
  const variant = product.sizes[sizeIndex];
  const select = (index) => {
    setSelected(index);
    setSizeIndex(0);
    setQuantity(1);
  };
  const specs = [
    ["Purity", product.purity],
    ["Laboratory", product.lab],
    ["Form", product.form],
    ["Storage", product.storage],
    ["Member price", variant?.price > 0 && money(memberPrice(variant.price))],
  ].filter(([, value]) => value);
  return (
    <section
      id="explore"
      className="explorer relative isolate overflow-hidden text-white py-16 md:py-24 scroll-mt-24"
    >
      <div className="wrap">
        <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-end mb-10 md:mb-12">
          <h2 className="h-section reveal">
            Inspect every compound,
            <br />
            <span className="grad-text-light">down to the vial.</span>
          </h2>
          <p className="reveal text-white/60 max-w-[38ch] text-[15px] leading-relaxed">
            <span className="hidden lg:inline">Hover</span>
            <span className="lg:hidden">Tap</span> a compound to load its
            record, pick a size and add it to your cart.
          </p>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-5 lg:gap-6">
          <div
            className="grid grid-cols-2 gap-3 sm:gap-4 content-start"
            id="xtiles"
            role="group"
            aria-label="Compounds"
          >
            {products.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="xtile p-4 sm:p-5 min-h-[150px] sm:min-h-[210px] flex flex-col"
                aria-pressed={index === selected}
                onClick={() => select(index)}
                onFocus={() => select(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") select(index);
                }}
              >
                <span className="bar" />
                <span className="flex justify-between text-[10.5px] font-bold tracking-[.16em] uppercase text-white/45 gap-2">
                  <span className="tnum">0{index + 1}</span>
                  <span className="hidden sm:inline tnum normal-case tracking-normal text-[12px]">
                    {price(item) == null
                      ? "See price in store"
                      : `From ${money(price(item))}`}
                  </span>
                </span>
                <span className="flex items-end justify-between gap-2 mt-auto">
                  <span className="min-w-0">
                    <span
                      className="block font-display font-black text-[clamp(26px,4vw,46px)] tracking-[-0.04em] leading-none"
                      style={{ fontVariationSettings: "'wdth' 118" }}
                    >
                      {item.code}
                    </span>
                    <span className="block text-[12.5px] text-white/55 mt-2">
                      {item.name}
                    </span>
                  </span>
                  <img
                    src={item.vial}
                    alt=""
                    className="xthumb h-16 sm:h-24 w-auto object-contain"
                    loading="lazy"
                  />
                </span>
              </button>
            ))}
          </div>

          <article className="xpanel relative rounded-[24px] overflow-hidden p-5 sm:p-7 lg:min-h-[560px]">
            <div
              className="xcode absolute -right-2 -bottom-4 text-[clamp(120px,19vw,260px)] select-none pointer-events-none"
              id="xCode"
              aria-hidden="true"
            >
              {product.code}
            </div>
            <div className="relative grid sm:grid-cols-[minmax(0,1fr)_minmax(0,.8fr)] gap-6 h-full">
              <div className="flex flex-col" id="xInfo" aria-live="polite">
                <div className="flex items-center gap-2 text-[10.5px] font-bold tracking-[.16em] uppercase text-white/55">
                  <span className="dot-live"></span>
                  <span id="xIdx">
                    Record 0{selected + 1} / 0{products.length}
                  </span>
                </div>
                <h3
                  className="font-display text-[clamp(1.5rem,2.2vw,2.1rem)] font-bold tracking-[-0.03em] leading-none mt-4"
                  id="xName"
                >
                  {product.name}
                </h3>
                <p
                  className="text-blue mt-2 text-[14px] font-semibold"
                  id="xClass"
                >
                  {product.className}
                </p>
                <p
                  className="text-white/65 mt-4 text-[14.5px] leading-relaxed max-w-[44ch]"
                  id="xDesc"
                >
                  {product.description}
                </p>
                <dl
                  className="mt-5 divide-y divide-white/10 border-y border-white/10 text-[13.5px]"
                  id="xSpecs"
                >
                  {specs.map(([key, value]) => (
                    <div
                      key={key}
                      className="flex justify-between gap-4 py-2.5"
                    >
                      <dt className="text-white/55">{key}</dt>
                      <dd className="font-semibold text-right tnum">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5">
                  <p className="text-[11px] font-bold tracking-[.14em] uppercase text-white/50">
                    Size
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2" id="xSizes">
                    {product.sizes.map((size, index) => (
                      <button
                        key={size.size}
                        type="button"
                        className="size-chip size-chip-dark h-9 px-4 rounded-full border border-white/20 text-[13px] font-semibold tnum"
                        aria-pressed={index === sizeIndex}
                        onClick={() => setSizeIndex(index)}
                      >
                        {size.size}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-auto pt-6 flex flex-wrap items-center gap-3">
                  <span
                    className="font-display text-[28px] font-bold tracking-[-0.03em] tnum mr-2"
                    id="xPrice"
                  >
                    <span
                      key={`${selected}-${sizeIndex}`}
                      className="price-swap"
                    >
                      {price(product, variant) == null ? (
                        <span className="text-[16px] font-semibold text-white/65 font-sans tracking-normal">
                          See store
                        </span>
                      ) : (
                        <>
                          {variant.price == null && (
                            <span className="text-[14px] font-semibold text-white/55 font-sans tracking-normal">
                              From{" "}
                            </span>
                          )}
                          {money(price(product, variant))}
                        </>
                      )}
                    </span>
                  </span>
                  <div
                    className="inline-flex items-center h-12 rounded-full border border-white/15"
                    role="group"
                    aria-label="Quantity"
                  >
                    <button
                      type="button"
                      className="h-12 w-11 grid place-items-center text-white/70 hover:text-white text-lg"
                      id="xMinus"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      −
                    </button>
                    <span
                      className="tnum w-6 text-center font-semibold"
                      id="xQty"
                    >
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className="h-12 w-11 grid place-items-center text-white/70 hover:text-white text-lg"
                      id="xPlus"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity(Math.min(20, quantity + 1))}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-white !h-12 magnetic"
                    id="xAdd"
                    onClick={() => add(product.id, variant.size, quantity)}
                    disabled={adding.includes(product.id)}
                    aria-busy={adding.includes(product.id) || undefined}
                  >
                    <BusyLabel busy={adding.includes(product.id)} text="Adding">Add to cart</BusyLabel>
                  </button>
                </div>
              </div>
              <div className="relative grid place-items-center min-h-[300px] sm:min-h-0 order-first sm:order-none">
                <div className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[70%] h-8 bg-[radial-gradient(closest-side,rgb(0_0_0/.55),transparent)]"></div>
                <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(closest-side,rgb(30_155_255/.22),transparent)]"></div>
                <div className="xfloat relative h-[280px] sm:h-[86%] aspect-[423/900]">
                  <img
                    key={product.id}
                    id="xImg"
                    src={product.vial}
                    alt={`${product.name} vial`}
                    className="h-full w-full object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,.45)] swap-vial"
                  />
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
