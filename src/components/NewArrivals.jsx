import React, { useState } from "react";
import { Bell, Check, Plus, ShoppingBag } from "lucide-react";
import { useSite } from "../SiteContext";
import { SaleBadge, WasPrice } from "./ProductBits";
import { newArrivals, money } from "../data/products";
import { canBuy, hasPrice, notifyHref, openingSize } from "../data/stock";
import { StockBadges } from "./StockBits";
import { BusyLabel } from "./Busy";

/* One card in the moving row. Hovering the row pauses it, and the hovered
   card shows an Add to Cart button (always visible on touch screens). */
function ArrivalCard({ product, hidden }) {
  const { add, adding } = useSite();
  const [added, setAdded] = useState(false);
  const first = product.sizes[openingSize(product.sizes)];
  const buyable = canBuy(first);
  const many = product.sizes.length > 1;

  const busy = adding.includes(product.id);

  const addToCart = async () => {
    // "Added" only once WooCommerce has said so.
    if (!(await add(product.id, first.size))) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <li className="arrival" aria-hidden={hidden || undefined}>
      <article className="arrival-card group">
        <figure className="arrival-media">
          <a href={product.url} tabIndex={hidden ? -1 : undefined} className="block h-full w-full">
            <img
              src={product.image}
              alt={hidden ? "" : `${product.name}, Peak Lab Peptides`}
              loading="lazy"
              draggable="false"
              className={`arrival-img${buyable ? "" : " opacity-45"}`}
            />
          </a>
          <span className="arrival-new">New</span>
          {buyable && <SaleBadge variant={first} className="absolute right-2.5 top-2.5" />}
          <StockBadges size={first} className="absolute right-2.5 top-2.5 items-end" />

          {!buyable ? (
            first.notify && (
              <a href={notifyHref(product, first)} tabIndex={hidden ? -1 : undefined} className="arrival-add" aria-label={`Notify me when ${product.name} ${first.size} is back in stock`}>
                <Bell size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Notify me</span>
              </a>
            )
          ) : (
          <button
            type="button"
            onClick={addToCart}
            tabIndex={hidden ? -1 : undefined}
            className={`arrival-add${added ? " is-added" : ""}`}
            aria-busy={busy || undefined}
            aria-label={`Add ${product.name}${many ? `, ${first.size}` : ""} to cart`}
          >
            {busy ? (
              <BusyLabel busy text="Adding" />
            ) : added ? (
              <>
                <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag size={15} strokeWidth={2.2} aria-hidden="true" className="arrival-add-bag" />
                <Plus size={16} strokeWidth={2.6} aria-hidden="true" className="arrival-add-plus" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
          )}
        </figure>

        <div className="px-1 pb-1 pt-3">
          <a href={product.url} tabIndex={hidden ? -1 : undefined}>
            <h3 className="line-clamp-2 min-h-[2.6em] text-[14.5px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink transition-colors hover:text-blue sm:text-[15.5px]">
              {product.name}
            </h3>
          </a>
          <p className="mt-1.5 flex items-baseline gap-1.5 text-ink">
            {many && <span className="text-[12px] text-muted">From</span>}
            <span className="tnum text-[16px] font-bold tracking-tight sm:text-[17px]">
              {hasPrice(first) ? money(first.price) : "Out of stock"}
            </span>
            <WasPrice variant={first} className="text-[12.5px]" />
            <span className="text-[12px] text-muted">· {first.size}</span>
          </p>
        </div>
      </article>
    </li>
  );
}

export default function NewArrivals() {
  return (
    <section
      id="new"
      aria-labelledby="new-heading"
      className="new-arrivals scroll-mt-24 bg-white pt-8 pb-8 md:pt-12 md:pb-10"
    >
      <div className="wrap reveal mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <div className="max-w-[640px]">
          <p className="eyebrow text-blue-deep">Just landed</p>
          <h2 id="new-heading" className="h-section mt-2">
            New arrivals
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
            The latest compounds and research atomizers in the Peak Lab catalog.
            Same 99%+ purity, same third-party testing.
          </p>
        </div>
        <a
          href="/shop?category=new"
          className="btn btn-line"
        >
          View all new arrivals
        </a>
      </div>

      <div className="wrap">
      <div className="arrivals-viewport">
        <ul
          className="arrivals-track"
          style={{ "--count": newArrivals.length }}
          aria-label="New arrivals"
        >
          {newArrivals.map((product) => (
            <ArrivalCard key={product.id} product={product} />
          ))}
          {/* Second copy so the loop is seamless */}
          {newArrivals.map((product) => (
            <ArrivalCard key={`${product.id}-loop`} product={product} hidden />
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
}
