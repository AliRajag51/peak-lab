import React, { useEffect, useState } from "react";
import { FileCheck, ShieldCheck, Truck } from "lucide-react";
import { useSite } from "../SiteContext";
import { products, bestsellers, money } from "../data/products";
import { VOLUME_TIERS, hasVolume, lineTotal, nextTier } from "../data/pricing";
import { FREE_SHIPPING } from "../data/rewards";
import { canBuy, hasPrice, NOTIFY_ID, openingSize, shipDay, sizeNamed, stockState } from "../data/stock";
import useDispatchClock from "../useDispatchClock";
import { useSearch } from "../router";
import ProductCard from "../components/ProductCard";
import ProductRecord from "../components/ProductRecord";
import NotFound from "./NotFound";
import { trackViewItem } from "../lib/tracking";
import { CoaLink, SaleBadge, Stepper, VolumePicker, WasPrice } from "../components/ProductBits";
import { NotifyMe, StockBadges, StockNote } from "../components/StockBits";
import { BusyLabel } from "../components/Busy";

function ShipsLine() {
  const { shipsToday, shipsOn, countdown } = useDispatchClock();
  return shipsToday ? (
    <>
      Order in the next <strong className="tnum">{countdown}</strong> and it ships today.
    </>
  ) : (
    <>
      Order now and it ships <strong>{shipsOn}</strong>.
    </>
  );
}

function Product({ product }) {
  const { add, adding, cart } = useSite();
  const search = useSearch();
  // "Notify me" links and emails name their size (?size=10mg). Otherwise the first size that can be bought.
  const [sizeIndex, setSizeIndex] = useState(() => {
    const named = sizeNamed(product.sizes, search.get("size"));
    return named < 0 ? openingSize(product.sizes) : named;
  });
  // A bulk card links here with ?qty=3, 5 or 10 to open on that deal.
  const [quantity, setQuantity] = useState(() => {
    const qty = Number(search.get("qty"));
    return [3, 5, 10].includes(qty) ? qty : 1;
  });

  const variant = product.sizes[sizeIndex];
  // The product view, and each size chosen, for the tracking tags (as WordPress's product page sends them).
  useEffect(() => trackViewItem(variant.variationId || product.wcId, cart), [variant]); // eslint-disable-line react-hooks/exhaustive-deps
  const buyable = canBuy(variant);
  const state = stockState(variant);
  const volume = buyable && hasVolume(product);
  const total = lineTotal(product, variant.price, quantity);
  const saving = variant.price * quantity - total;
  const next = buyable ? nextTier(product, quantity) : null;
  const showKit = quantity >= 10 && variant.kit;
  const related = bestsellers.filter((item) => item.id !== product.id).slice(0, 4);

  return (
    <>
      <div className="wrap pb-14 pt-8 md:pb-20">
        <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-muted">
          <a href="/" className="hover:text-blue-deep">Home</a> <span aria-hidden="true">/</span>{" "}
          <a href="/shop" className="hover:text-blue-deep">Shop</a> <span aria-hidden="true">/</span>{" "}
          <span className="text-ink" aria-current="page">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <figure className="relative aspect-square self-start overflow-hidden rounded-[24px] bg-soft lg:sticky lg:top-24">
            <img
              src={showKit ? variant.kit : variant.image || product.image}
              alt={showKit ? `Ten ${product.name} ${variant.size} vials` : `${product.name} ${variant.size}`}
              className={`h-full w-full object-cover${buyable ? "" : " opacity-55"}`}
            />
            <span className="absolute left-4 top-4 flex flex-col items-start gap-1.5">
              {buyable && <SaleBadge variant={variant} />}
              <StockBadges size={variant} />
            </span>
            {state !== "testing" && <CoaLink product={product} className="absolute bottom-4 left-4" />}
          </figure>

          <div className="min-w-0">
            <h1 className="h-section">{product.name}</h1>
            <p className="mt-2 font-semibold text-blue-deep">{product.className}</p>
            {/* product.description is hidden for now (Devin, 23 Dec 2026): the WordPress texts are not in one style yet. */}

            <StockNote size={variant} />

            <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className={`font-display tnum text-[32px] font-bold tracking-tight${buyable || !hasPrice(variant) ? "" : " text-muted line-through"}`}>{hasPrice(variant) ? money(variant.price) : "Out of stock"}</span>
              {buyable && <WasPrice variant={variant} className="text-lg" />}
              {volume && <span className="text-[14px] text-muted">per vial</span>}
            </p>
            {variant.price > 0 && (
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[14.5px] text-muted">
                <span>
                  Member Price: <strong className="tnum text-blue-deep">{money(lineTotal(product, variant.price, quantity, true) / quantity)}</strong>
                </span>
                <a href="/membership" className="text-[13px] font-semibold text-blue-deep underline underline-offset-4">
                  Become a member →
                </a>
              </p>
            )}

            {product.sizes.length > 1 && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-[14px] font-semibold">Size</legend>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size, index) => (
                    <button
                      key={size.size}
                      type="button"
                      className="size-chip"
                      aria-pressed={index === sizeIndex}
                      onClick={() => setSizeIndex(index)}
                    >
                      {size.size}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {volume && VOLUME_TIERS && (
              <div className="mt-6">
                <h2 className="mb-2 text-[14px] font-semibold">Buy more, save more</h2>
                <VolumePicker product={product} variant={variant} quantity={quantity} onChange={setQuantity} />
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {buyable && <Stepper label="Quantity" quantity={quantity} onChange={setQuantity} />}
              <button
                type="button"
                className="btn btn-ink min-h-[48px] flex-1 basis-[220px]"
                onClick={() => add(product.id, variant.size, quantity)}
                disabled={!buyable || adding.includes(product.id)}
                aria-busy={adding.includes(product.id) || undefined}
              >
                <BusyLabel busy={adding.includes(product.id)} text="Adding to cart">
                  {buyable ? (
                    <span>
                      Add to cart · <span className="tnum">{money(total)}</span>
                    </span>
                  ) : (
                    "Out of stock"
                  )}
                </BusyLabel>
              </button>
            </div>

            <p className="mt-3 min-h-[1.5em] text-[14px] text-muted" aria-live="polite">
              {buyable && saving > 0.004 && (
                <strong className="text-blue-deep">You save {money(saving)}. </strong>
              )}
              {next && `Add ${next.min - quantity} more for ${next.saving}.`}
            </p>

            <NotifyMe key={variant.size} product={product} size={variant} />

            <ul className="mt-6 space-y-3 border-t border-ink/10 pt-6 text-[14.5px]">
              <li className="flex gap-3">
                <Truck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>
                  {!state && <ShipsLine />}{" "}
                  {state === "backorder" ? (shipDay(variant) ? `Expected to ship around ${shipDay(variant)}.` : "Ships as soon as new stock arrives.") : "Same-day shipping before 6pm ET, Monday to Friday."} Free over {money(FREE_SHIPPING)}.
                </span>
              </li>
              {product.coa && (<li className="flex gap-3">
                <FileCheck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>
                  Third-party tested.{" "}
                  <a
                    href="#certificates"
                    className="font-semibold text-blue-deep underline underline-offset-4"
                  >
                    See the certificates of analysis
                  </a>
                </span>
              </li>)}
              <li className="flex gap-3">
                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>For laboratory research use only. Not for human or veterinary use.</span>
              </li>
            </ul>

          </div>
        </div>
      </div>

      <ProductRecord product={product} size={variant.size} />

      <section className="py-12 md:py-16" aria-labelledby="related-heading">
        <div className="wrap">
          <h2 id="related-heading" className="h-section mb-7">More bestsellers</h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} still />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export default function ProductPage({ id }) {
  const product = products.find((item) => item.id === id);
  return product ? <Product key={id} product={product} /> : <NotFound />;
}
