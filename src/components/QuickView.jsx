import React, { useEffect, useRef, useState } from "react";
import { Bell, X, Minus, Plus } from "lucide-react";
import { useSite } from "../SiteContext";
import { products, money, memberPrice } from "../data/products";
import { VOLUME_TIERS, hasVolume, lineTotal } from "../data/pricing";
import { canBuy, hasPrice, notifyHref, stockState } from "../data/stock";
import { CoaLink, SaleBadge, VolumePicker, WasPrice } from "./ProductBits";
import { StockBadges, StockNote } from "./StockBits";

export default function QuickView() {
  const { quickView, setQuickView, add } = useSite();

  const [sizeIndex, setSizeIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const closeRef = useRef(null);

  const product = products.find((p) => p.id === quickView?.id) || products[0];

  const close = () => {
    const focus = quickView?.returnFocus;
    setQuickView(null);
    setTimeout(() => focus?.focus(), 0);
  };

  useEffect(() => {
    if (quickView) {
      setSizeIndex(quickView.sizeIndex || 0);
      setQuantity(1);
      setTimeout(() => closeRef.current?.focus(), 60);
    }
  }, [quickView?.id]);

  const variant = product.sizes[sizeIndex] || product.sizes[0];

  const buyable = canBuy(variant);

  const totalPrice = lineTotal(product, variant.price, quantity);

  const specs = [
    ...(product.purity ? [["Purity", product.purity]] : []),
    ...(product.batch ? [["Batch", product.batch]] : []),
    ...(product.batch && product.lab ? [["Lab", product.lab]] : []),
    ["Form", product.form],
    ...(variant?.price > 0 ? [["Member price", money(memberPrice(variant.price))]] : []),
  ];

  return (
    <div
      className={`qv${quickView ? " on" : ""}`}
      id="qv"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qvName"
      aria-hidden={!quickView}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="qv-card relative grid max-h-[90dvh] w-full max-w-[850px] grid-cols-1 overflow-y-auto rounded-[20px] bg-white shadow-[0_30px_80px_-20px_rgb(var(--ink)/0.35)] md:grid-cols-[0.95fr_1.05fr] md:rounded-[24px]">
        {/* Close Button */}
        <button
          ref={closeRef}
          type="button"
          id="qvClose"
          className="absolute right-3 top-3 z-30 grid size-9 place-items-center rounded-full border border-ink/10 bg-white text-ink transition-all duration-300 hover:border-blue hover:bg-blue hover:text-white"
          aria-label="Close quick view"
          onClick={close}
        >
          <X size={17} strokeWidth={1.8} />
        </button>

        {/* Product Image */}
        <figure className="relative m-2 h-[220px] overflow-hidden rounded-[15px] bg-[#E2E3EE] sm:h-[280px] md:m-3 md:h-auto md:min-h-[430px] md:rounded-[18px]">
          <img
            id="qvImg"
            src={variant.image || product.image}
            alt={`${product.name} vial, Peak Lab Peptides`}
            className={`absolute inset-0 h-full w-full object-cover${buyable ? "" : " opacity-45"}`}
          />

          <span className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            {buyable && <SaleBadge variant={variant} />}
            <StockBadges size={variant} />
          </span>
          {stockState(variant) !== "testing" && <CoaLink product={product} className="absolute bottom-2.5 left-2.5" />}
        </figure>

        {/* Product Information */}
        <div className="flex min-w-0 flex-col px-4 pb-4 pt-2 md:px-6 md:py-6">
          {/* Heading */}
          <header className="md:pr-10">
            <h3
              id="qvName"
              className="font-display text-[22px] font-bold leading-tight tracking-[-0.03em] text-ink md:text-[28px]"
            >
              {product.name}
            </h3>

            <p
              id="qvClass"
              className="mt-0.5 text-xs font-semibold text-blue md:text-sm"
            >
              {product.className}
            </p>
          </header>

          {/* Specifications */}
          <dl
            id="qvSpecs"
            className="mt-3 divide-y divide-ink/[0.06] rounded-xl border border-ink/[0.08] bg-ink/[0.015] px-3 md:mt-4"
          >
            {specs.map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 py-2 text-[11px] md:py-2.5 md:text-[13px]"
              >
                <dt className="shrink-0 text-muted">{key}</dt>

                <dd className="tnum text-right font-semibold text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Variants & Quantity */}
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3 md:mt-4">
            {/* Variants */}
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-muted">
                Select size
              </p>

              <div
                id="qvSizes"
                role="group"
                aria-label="Product size"
                className="flex flex-wrap items-center gap-1.5"
              >
                {product.sizes.map((size, index) => (
                  <button
                    key={size.size}
                    type="button"
                    aria-pressed={index === sizeIndex}
                    onClick={() => setSizeIndex(index)}
                    className={`inline-flex min-w-[48px] items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                      index === sizeIndex
                        ? "border-blue bg-blue/10 text-blue shadow-[inset_0_-2px_0_rgb(var(--blue))]"
                        : "border-ink/10 bg-white text-muted hover:border-blue/40 hover:text-blue"
                    }`}
                  >
                    {size.size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <StockNote size={variant} />

          {buyable && hasVolume(product) && VOLUME_TIERS && (
            <div className="mt-4">
              <VolumePicker product={product} variant={variant} quantity={quantity} onChange={setQuantity} />
            </div>
          )}

          {/* Total Price */}
          <div className="mt-4 border-t border-ink/[0.08] pt-3">
            <div
              className="flex items-center justify-between gap-3"
              aria-live="polite"
            >
              <div>
                <span
                  id="qvPrice"
                  className="tnum font-display text-[24px] font-bold leading-tight tracking-tight text-ink md:text-[28px]"
                >
                  <span key={`${sizeIndex}-${quantity}`} className={`price-swap${buyable || !hasPrice(variant) ? "" : " text-muted line-through"}`}>
                    {hasPrice(variant) ? money(totalPrice) : "Out of stock"}
                  </span>
                </span>
                {buyable && quantity === 1 && <WasPrice variant={variant} className="ml-2 text-[15px]" />}
              </div>
              {/* Quantity */}
              <div className="shrink-0" hidden={!buyable}>
                <div
                  className="inline-flex items-center rounded-full border border-ink/10 bg-white p-0.5"
                  role="group"
                  aria-label="Quantity"
                >
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-blue/10 hover:text-blue disabled:opacity-30"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  >
                    <Minus size={14} />
                  </button>

                  <span className="tnum w-6 text-center text-sm font-semibold text-ink">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    className="grid size-8 place-items-center rounded-full text-ink transition-colors hover:bg-blue/10 hover:text-blue disabled:opacity-30"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setQuantity((prev) => prev + 1)
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {!buyable && variant.notify ? (
                <a href={notifyHref(product, variant)} className="btn btn-ink w-full" onClick={close}>
                  <Bell size={14} strokeWidth={2.2} aria-hidden="true" />
                  Notify me
                </a>
              ) : (
              <button
                type="button"
                className="btn btn-ink w-full"
                disabled={!buyable}
                onClick={() => {
                  add(product.id, variant.size, quantity);
                  close();
                }}
              >
                {buyable ? "Add to cart" : "Out of stock"}
              </button>
              )}

              <a href={product.url} className="btn btn-line w-full">
                Full details
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
