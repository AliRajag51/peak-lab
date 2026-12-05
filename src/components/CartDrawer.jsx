import React, { useEffect, useRef } from "react";
import { ShoppingBag, X, Minus, Plus, Trash2, Truck, Check } from "lucide-react";

import { useSite } from "../SiteContext";
import { products, bestsellers, money } from "../data/products";

const FREE_SHIPPING = 200;

/* Small product card used for the "Pairs well with" suggestions. */
function Upsell({ product, onAdd, row }) {
  const first = product.sizes[0];
  const addButton = (
    <button
      type="button"
      onClick={() => onAdd(product)}
      className="upsell-add"
      aria-label={`Add ${product.name}, ${first.size}, to cart`}
    >
      <Plus size={14} strokeWidth={2.6} aria-hidden="true" />
      <span>Add</span>
    </button>
  );
  return (
    <li className={row ? "upsell upsell-row" : "upsell"}>
      <a href={product.url} className="upsell-media" aria-label={`View ${product.name}`}>
        <img
          src={product.image}
          alt=""
          loading="lazy"
          className={product.blend ? "mix-blend-multiply" : undefined}
        />
      </a>
      <div className="min-w-0 flex-1">
        <p className="upsell-name">{product.name}</p>
        <p className="upsell-price tnum">
          {product.sizes.length > 1 && <span>From </span>}
          {money(first.price)}
        </p>
        {!row && addButton}
      </div>
      {row && addButton}
    </li>
  );
}

export default function CartDrawer() {
  const { cart, count, add, change, remove, drawerOpen, setDrawerOpen } = useSite();

  const closeRef = useRef(null);

  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus();
  }, [drawerOpen]);

  const lines = Object.entries(cart)
    .filter(
      ([key, quantity]) =>
        quantity > 0 && products.some((p) => p.id === key.split("|")[0])
    )
    .map(([key, quantity]) => {
      const [id, size] = key.split("|");
      const product = products.find((p) => p.id === id);
      const variant =
        product.sizes.find((s) => s.size === size) || product.sizes[0];

      const unitPrice = variant.price ?? product.from ?? 29.99;

      return {
        key,
        quantity,
        product,
        variant,
        unitPrice,
        total: unitPrice * quantity,
      };
    });

  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);

  const shippingProgress = Math.min(100, (subtotal / FREE_SHIPPING) * 100);
  const unlocked = subtotal >= FREE_SHIPPING;

  // Four suggestions the shopper does not already have, bestsellers first.
  const inCart = new Set(lines.map((line) => line.product.id));
  const upsells = [...new Set([...bestsellers, ...products])]
    .filter((product) => !inCart.has(product.id) && product.sizes[0].price != null)
    .slice(0, 4);
  const addUpsell = (product) => add(product.id, product.sizes[0].size);

  return (
    <>
      {/* Overlay */}
      <div
        className={`scrim${drawerOpen ? " on" : ""}`}
        id="scrim"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Cart Drawer */}
      <aside
        className={`drawer flex flex-col${drawerOpen ? " on" : ""}`}
        id="drawer"
        aria-label="Shopping cart"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
      >
        {/* Desktop: suggestions panel on the cart's left side */}
        {upsells.length > 0 && (
          <section className="upsell-panel hidden lg:flex" aria-label="Pairs well with">
            <p className="text-[12px] font-bold tracking-[0.12em] text-blue-deep uppercase">
              Complete your order
            </p>
            <h3 className="font-display mt-1 text-[19px] font-bold tracking-[-0.03em] text-ink">
              Pairs well with
            </h3>
            <ul className="mt-4 flex flex-col gap-3">
              {upsells.map((product) => (
                <Upsell key={product.id} product={product} onAdd={addUpsell} />
              ))}
            </ul>
            {!unlocked && subtotal > 0 && (
              <p className="mt-auto pt-4 text-[12.5px] leading-relaxed text-muted">
                Add <strong className="text-ink tnum">{money(FREE_SHIPPING - subtotal)}</strong> more to ship free.
              </p>
            )}
          </section>
        )}

        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b border-ink/10 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={21} strokeWidth={1.8} />

            <h2 className="font-display text-xl font-bold tracking-tight text-ink">
              Your cart
            </h2>

            <span
              id="drawerCount"
              className="grid min-w-6 place-items-center rounded-full bg-blue/10 px-1.5 py-1 text-xs font-bold text-blue-deep"
            >
              {count}
            </span>
          </div>

          <button
            ref={closeRef}
            type="button"
            id="drawerClose"
            aria-label="Close cart"
            onClick={() => setDrawerOpen(false)}
            className="grid size-9 place-items-center rounded-full border border-ink/10 text-ink transition-colors duration-300 hover:border-blue hover:bg-blue hover:text-white"
          >
            <X size={17} strokeWidth={1.8} />
          </button>
        </header>

        {/* Free Shipping Meter */}
        <div className="shrink-0 px-4 pt-4 sm:px-5">
          <div className={`ship-meter${unlocked ? " is-unlocked" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <p id="shipMsg" className="text-[13.5px] font-semibold leading-snug text-ink">
                {unlocked ? (
                  <>You've unlocked <span className="text-blue-deep">free shipping!</span></>
                ) : subtotal === 0 ? (
                  <>Free shipping on orders <span className="text-blue-deep">{money(FREE_SHIPPING)}+</span></>
                ) : (
                  <>
                    You're <span className="text-blue-deep tnum">{money(FREE_SHIPPING - subtotal)}</span>{" "}
                    away from free shipping
                  </>
                )}
              </p>
              <span className="shrink-0 text-[12px] font-semibold text-muted tnum">
                {money(Math.min(subtotal, FREE_SHIPPING))} / {money(FREE_SHIPPING)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Free shipping progress"
              aria-valuenow={Math.round(shippingProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="ship-track"
            >
              <span className="ship-bar" style={{ width: `${shippingProgress}%` }} />
              <span
                className="ship-truck"
                style={{ left: `${shippingProgress}%` }}
                aria-hidden="true"
              >
                {unlocked ? <Check size={14} strokeWidth={3} /> : <Truck size={14} strokeWidth={2.2} />}
              </span>
            </div>
          </div>
        </div>

        {/* Cart Products */}
        <div
          id="lines"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        >
          {lines.length ? (
            <ul className="space-y-3">
              {lines.map(
                ({ key, quantity, product, variant, unitPrice, total }) => (
                  <li
                    key={key}
                    className="flex items-center gap-3 rounded-2xl border border-ink/[0.08] bg-white p-2.5 transition-colors duration-300 hover:border-blue/20"
                  >
                    {/* Product Image */}
                    <a
                      href={product.url}
                      aria-label={`View ${product.name}`}
                      className="size-[88px] shrink-0 overflow-hidden rounded-xl bg-[#E2E3EE] sm:size-[100px]"
                    >
                      <img
                        src={product.image || product.vial}
                        alt={`${product.name} vial`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </a>

                    {/* Product Information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <a href={product.url}>
                          <h3 className="font-display text-[15px] font-bold leading-snug tracking-tight text-ink transition-colors hover:text-blue">
                            {product.name}
                          </h3>
                        </a>

                        {/* Remove Item */}
                        <button
                          type="button"
                          aria-label={`Remove ${product.name}`}
                          onClick={() => remove(key)}
                          className="grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 size={14} strokeWidth={1.7} />
                        </button>
                      </div>

                      {/* Variant & Unit Price */}
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-blue/15 bg-blue/5 px-2 py-0.5 text-[11px] font-semibold text-blue-deep">
                          {variant.size}
                        </span>

                        <span className="text-xs text-muted tnum">
                          {money(unitPrice)}
                        </span>
                      </div>

                      {/* Quantity & Total */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div
                          role="group"
                          aria-label={`${product.name} quantity`}
                          className="inline-flex shrink-0 items-center rounded-full border border-ink/10 p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => change(key, -1)}
                            aria-label={`Decrease ${product.name} quantity`}
                            className="grid size-7 place-items-center rounded-full text-ink transition-colors hover:bg-blue/10 hover:text-blue"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="w-6 text-center text-xs font-semibold tnum">
                            {quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => change(key, 1)}
                            aria-label={`Increase ${product.name} quantity`}
                            className="grid size-7 place-items-center rounded-full text-ink transition-colors hover:bg-blue/10 hover:text-blue"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <span className="text-[15px] font-bold tracking-tight text-ink tnum">
                          {money(total)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              )}
            </ul>
          ) : (
            /* Empty Cart */
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
              <span className="grid size-20 place-items-center rounded-full border border-blue/10 bg-blue/5 text-blue-deep">
                <ShoppingBag size={30} strokeWidth={1.5} />
              </span>

              <h3 className="font-display mt-5 text-lg font-bold text-ink">
                Your cart is empty
              </h3>

              <p className="mt-2 max-w-[240px] text-sm leading-relaxed text-muted">
                Explore our collection of research compounds.
              </p>

              <a
                href="#shop"
                onClick={() => setDrawerOpen(false)}
                className="btn btn-ink mt-5"
              >
                Explore Collection
              </a>
            </div>
          )}
        </div>

        {/* Suggestions on phones and tablets: a swipeable row */}
        {upsells.length > 0 && (
          <section className="upsell-strip shrink-0 border-t border-ink/10 px-4 py-3 sm:px-5 lg:hidden" aria-label="Pairs well with">
            <p className="mb-2 text-[12px] font-bold tracking-[0.1em] text-ink uppercase">Pairs well with</p>
            <ul className="upsell-scroll">
              {upsells.map((product) => (
                <Upsell key={product.id} product={product} onAdd={addUpsell} row />
              ))}
            </ul>
          </section>
        )}

        {/* Cart Footer */}
        {lines.length > 0 && (
          <div className="shrink-0 border-t border-ink/10 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">Subtotal</span>

              <span
                id="subtotal"
                className="font-display text-2xl font-bold tracking-tight text-ink tnum"
              >
                {money(subtotal)}
              </span>
            </div>

            <p className="mt-1 text-xs text-muted">
              Shipping calculated at checkout.
            </p>

            <a
              href="https://peaklabpeptides.com/shop/"
              className="btn btn-ink mt-4 w-full"
            >
              Continue to the store
            </a>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn btn-line mt-2 w-full"
            >
              Continue Shopping
            </button>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
              Preview cart. Checkout happens on peaklabpeptides.com.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
