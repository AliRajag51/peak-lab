import React, { useEffect, useRef } from "react";
import { ShoppingBag, X, Minus, Plus, Trash2, Truck } from "lucide-react";

import { useSite } from "../SiteContext";
import { products, money } from "../data/products";

export default function CartDrawer() {
  const { cart, count, change, remove, drawerOpen, setDrawerOpen } = useSite();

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

  const shippingProgress = Math.min(100, (subtotal / 200) * 100);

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

        {/* Free Shipping Progress */}
        <div className="shrink-0 px-4 pt-4 sm:px-5">
          <div className="rounded-xl border border-blue/10 bg-blue/[0.04] p-3.5">
            <div className="flex items-center gap-2.5">
              <Truck
                size={19}
                strokeWidth={1.7}
                className="shrink-0 text-blue-deep"
                aria-hidden="true"
              />

              <p
                id="shipMsg"
                className="text-xs font-medium leading-relaxed text-ink"
              >
                {subtotal === 0 ? (
                  <>
                    Free shipping on orders <strong>$200+</strong>
                  </>
                ) : subtotal < 200 ? (
                  <>
                    You're{" "}
                    <strong className="text-blue-deep">
                      {money(200 - subtotal)}
                    </strong>{" "}
                    away from free shipping.
                  </>
                ) : (
                  <strong className="text-blue-deep">
                    Free shipping unlocked!
                  </strong>
                )}
              </p>
            </div>

            <div
              role="progressbar"
              aria-label="Free shipping progress"
              aria-valuenow={shippingProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-blue/10"
            >
              <span
                id="shipFill"
                className="block h-full rounded-full bg-blue transition-[width] duration-700 ease-out"
                style={{ width: `${shippingProgress}%` }}
              />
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
