import React, { useState } from "react";
import { Bell, Eye, Check } from "lucide-react";
import { useSite } from "../SiteContext";
import { money } from "../data/products";
import { hasVolume, lineTotal } from "../data/pricing";
import { canBuy, hasPrice, notifyHref, openingSize, stockState } from "../data/stock";
import { CoaLink, SaleBadge, WasPrice } from "./ProductBits";
import { StockBadges } from "./StockBits";
import { BusyLabel } from "./Busy";

// Products with many sizes show the first few; the product page has them all.
const SHOWN = 4;

// pack: the home page volume deal (3, 5 or 10 picked there) adds that many and shows the price for them.
export default function ProductCard({ product, index = 0, still = false, pack = 0 }) {
  const { add, adding, setQuickView } = useSite();
  const [sizeIndex, setSizeIndex] = useState(() => openingSize(product.sizes));
  const [added, setAdded] = useState(false);

  const variant = product.sizes[sizeIndex];
  const buyable = canBuy(variant);
  const more = product.sizes.length - SHOWN;

  const busy = adding.includes(product.id);

  const addToCart = async () => {
    // "Added" only once WooCommerce has said so.
    if (!(await add(product.id, variant.size, pack > 1 ? pack : 1))) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <li
      className={`${still ? "" : "reveal "}min-w-0`}
      data-cat={product.category}
      style={{ "--rd": `${index * 90}ms` }}
    >
      <article
        data-card={product.id}
        className="group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] border border-ink/10 bg-white p-1.5 transition-all duration-300 hover:border-blue/30 hover:shadow-[0_8px_30px_rgb(var(--blue)/0.08)] sm:rounded-[24px] sm:p-2"
      >
        {/* Product Image */}
        <figure className="relative aspect-square overflow-hidden rounded-[15px] bg-[#E2E3EE] sm:rounded-[18px]">
          <a
            href={product.url}
            aria-label={`View ${product.name}`}
            className="block h-full w-full"
          >
            <img
              src={variant.image || product.image}
              alt={`${product.name}, Peak Lab Peptides`}
              loading="lazy"
              className={`h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.035]${buyable ? "" : " opacity-45"}`}
            />
          </a>

          <span className="absolute left-2 top-2 z-20 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
            {buyable && <SaleBadge variant={variant} />}
            <StockBadges size={variant} short />
          </span>
          {/* In testing: this batch has no certificate yet */}
          {stockState(variant) !== "testing" && <CoaLink product={product} className="absolute bottom-2 left-2 z-20 sm:bottom-3 sm:left-3" />}

          {/* Quick View */}
          <button
            type="button"
            className="absolute right-2 top-2 z-20 grid size-8 place-items-center rounded-full border border-white/60 bg-white/85 text-ink backdrop-blur-md transition-all duration-300 hover:border-blue hover:bg-blue hover:text-white active:scale-95 sm:right-3 sm:top-3 sm:size-9"
            onClick={(event) =>
              setQuickView({
                id: product.id,
                sizeIndex,
                returnFocus: event.currentTarget,
              })
            }
            aria-label={`Quick view ${product.name}`}
          >
            <Eye size={16} strokeWidth={1.8} />
          </button>
        </figure>

        {/* Product Details */}
        <div className="flex min-w-0 flex-1 flex-col px-1.5 pb-1.5 pt-2.5 sm:px-2 sm:pb-2 sm:pt-3">
          {/* Product Name */}
          <a href={product.url} className="block">
            <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.025em] text-ink transition-colors duration-200 hover:text-blue sm:text-lg">
              {product.name}
            </h3>
          </a>

          {/* Product Variants */}
          <div
            className="mt-2.5 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={`${product.name} size`}
          >
            {product.sizes.slice(0, SHOWN).map((size, i) => (
              <button
                key={size.size}
                type="button"
                aria-pressed={i === sizeIndex}
                onClick={() => setSizeIndex(i)}
                className={`relative inline-flex min-w-[42px] items-center justify-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all duration-200 sm:min-w-[48px] sm:text-xs ${
                  i === sizeIndex
                    ? "border-blue bg-[linear-gradient(135deg,rgb(var(--blue)/0.12),rgb(var(--blue)/0.04))] text-blue shadow-[inset_0_-2px_0_rgb(var(--blue))]"
                    : "border-ink/10 bg-white text-muted hover:border-blue/40 hover:text-blue"
                }`}
              >
                {size.size.replace(" ", "")}
              </button>
            ))}
            {more > 0 && (
              <a
                href={product.url}
                className="px-1 py-1 text-[11px] font-semibold text-blue-deep hover:underline sm:text-xs"
                aria-label={`${more} more ${product.name} sizes`}
              >
                +{more} more
              </a>
            )}
          </div>

          {/* Price & Add to Cart */}
          <div className="mt-auto pt-3">
            <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2 border-t border-ink/[0.07] pt-2.5">
              {pack > 1 && buyable ? (
                <>
                  <span className="tnum text-[18px] font-bold tracking-tight text-ink sm:text-xl" data-price>
                    <span key={`${sizeIndex}-${pack}`} className="price-swap">
                      {money(lineTotal(product, variant.price, pack))}
                    </span>
                  </span>
                  <s className="tnum text-[13px] text-muted">{money(variant.price * pack)}</s>
                  <span className="mt-1 w-full text-[12px] font-semibold text-blue-deep">
                    {pack} vials · {money(lineTotal(product, variant.price, pack) / pack)} a vial
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={`tnum text-[18px] font-bold tracking-tight sm:text-xl ${buyable || !hasPrice(variant) ? "text-ink" : "text-muted"}`}
                    data-price
                  >
                    <span key={sizeIndex} className={`price-swap${buyable || !hasPrice(variant) ? "" : " line-through"}`}>
                      {hasPrice(variant) ? money(variant.price) : "Out of stock"}
                    </span>
                  </span>
                  {buyable && <WasPrice variant={variant} className="text-[13px]" />}
                  {buyable && hasVolume(product) && (
                    <a href={`${product.url}?qty=10`} className="mt-1 w-full text-[12px] font-semibold text-blue-deep hover:underline">
                      Buy 10+, save 40%
                    </a>
                  )}
                </>
              )}
            </div>

            {/* Global Button */}
            {!buyable && variant.notify ? (
              <a href={notifyHref(product, variant)} className="btn btn-line w-full" aria-label={`Notify me when ${product.name} ${variant.size} is back in stock`}>
                <Bell size={14} strokeWidth={2.2} aria-hidden="true" />
                Notify me
              </a>
            ) : (
              <button
                type="button"
                className={`btn w-full ${added ? "btn-line" : "btn-ink"}`}
                onClick={addToCart}
                disabled={busy || !buyable}
                aria-busy={busy || undefined}
                aria-label={!buyable ? `${product.name} ${variant.size} is out of stock` : pack > 1 ? `Add ${pack} ${product.name} to cart` : `Add ${product.name} to cart`}
              >
                {busy ? (
                  <BusyLabel busy text="Adding" />
                ) : added ? (
                  <>
                    <Check size={14} strokeWidth={2.5} />
                    Added
                  </>
                ) : !buyable ? (
                  "Out of stock"
                ) : pack > 1 ? (
                  `Add ${pack} to Cart`
                ) : (
                  "Add to Cart"
                )}
              </button>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}
