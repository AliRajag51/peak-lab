import React, { useEffect, useRef } from "react";
import { ShoppingBag, X, Minus, Plus, Trash2, Gift, Sparkles, ArrowRight } from "lucide-react";

import { useSite } from "../SiteContext";
import { products, bestsellers, money, memberships } from "../data/products";
import useCartLines from "../useCartLines";
import PromoCode from "./PromoCode";
import CartLoading from "./CartLoading";
import { FREE_SHIPPING, shippingFor } from "../data/rewards";
import { lineTotal } from "../data/pricing";
import { backorderText, canBuy, openingSize } from "../data/stock";
import RewardsMeter from "./RewardsMeter";
import { CheckoutButton } from "./ProductBits";
import { BusyLabel } from "./Busy";
import { ChosenGifts, GiftStrip } from "./GiftTiers";

/* Offers the 3-Month Membership with what it would save on this cart. 20% on single vials,
   10% off the bulk price on bulk lines, as WooCommerce charges members. */
function MemberUpsell({ lines, onAdd, adding }) {
  const plan = memberships.find((item) => item.id === "monthly-membership") || memberships[0];
  if (!plan) return null;
  const cost = plan.sizes[0].price;
  const onBulk = (line) => line.tier?.min > 1;
  const saving =
    Math.round(lines.reduce((sum, line) => sum + Math.max(0, line.total - lineTotal(line.product, line.variant.price, line.quantity, true)), 0) * 100) / 100;
  const allBulk = lines.every(onBulk);
  if (saving <= 0) return null;
  const busy = adding.includes(plan.id);
  return (
    <aside className="member-upsell" aria-label="Peak Lab Membership">
      <img src={plan.image} alt="" className="member-upsell-card" />
      <div className="min-w-0 flex-1">
        <p className="member-upsell-eyebrow">
          <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
          {allBulk ? "Members save an extra 10%" : "Members save 20%"}
        </p>
        <p className="member-upsell-title">
          Save <span className="tnum">{money(saving)}</span> more on this order
        </p>
        <p className="member-upsell-note">
          {saving >= cost
            ? "The membership pays for itself today."
            : `Add the ${plan.name} for ${money(cost)}. 20% off, and 10% off bulk prices.`}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <button type="button" className="member-upsell-add" onClick={() => onAdd(plan)} disabled={busy} aria-busy={busy || undefined}>
            <BusyLabel busy={busy} text="Adding">
              <Plus size={14} strokeWidth={2.6} aria-hidden="true" />
              Add membership
            </BusyLabel>
          </button>
          <a href="/membership" className="member-upsell-link">
            Compare plans
            <ArrowRight size={13} strokeWidth={2.4} aria-hidden="true" />
          </a>
        </div>
      </div>
    </aside>
  );
}


/* Small product card used for the "Often sold with" suggestions. */
function Upsell({ product, onAdd, row, busy }) {
  const first = product.sizes[openingSize(product.sizes)];
  const addButton = (
    <button
      type="button"
      onClick={() => onAdd(product)}
      className="upsell-add"
      aria-label={`Add ${product.name}, ${first.size}, to cart`}
      disabled={busy}
      aria-busy={busy || undefined}
    >
      <BusyLabel busy={busy} text="Adding">
        <Plus size={14} strokeWidth={2.6} aria-hidden="true" />
        <span>Add</span>
      </BusyLabel>
    </button>
  );
  return (
    <li className={row ? "upsell upsell-row" : "upsell"}>
      <a href={product.url} className="upsell-media" aria-label={`View ${product.name}`}>
        <img
          src={product.image}
          alt=""
          loading="lazy"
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

/* A product on its way into the cart, there the moment it is picked. WooCommerce's own line takes its place. */
function ArrivingLine({ product, variant, quantity }) {
  return (
    <li aria-busy="true" className="flex items-center gap-3 rounded-2xl border border-blue/20 bg-white p-2.5">
      <span className="size-[88px] shrink-0 overflow-hidden rounded-xl bg-[#E2E3EE] sm:size-[100px]">
        <img src={variant?.image || product.image} alt="" className="h-full w-full object-cover" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-[15px] font-bold leading-snug tracking-tight text-ink">{product.name}</h3>
        <p className="mt-1">
          <span className="rounded-md border border-blue/15 bg-blue/5 px-2 py-0.5 text-[11px] font-semibold text-blue-deep">
            {variant?.size}
          </span>
        </p>
        <p role="status" className="mt-3.5 flex items-center gap-2 text-[13px] font-semibold text-muted">
          <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-blue/25 border-t-blue" />
          Adding{quantity > 1 ? ` ${quantity}` : ""}…
        </p>
      </div>
    </li>
  );
}

export default function CartDrawer() {
  const { cart, count, known, add, change, remove, drawerOpen, setDrawerOpen, pending, adding } = useSite();
  // A friend's $25 (src/lib/referral.js), which WooCommerce takes off once the cart reaches $125.
  const friend = cart.friend;

  const closeRef = useRef(null);

  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus();
  }, [drawerOpen]);

  const { lines, subtotal, saved, goods, membership, memberSaved, gift, isMember, arriving } = useCartLines();

  // A new product joins at the end of the list: bring it into view.
  const listRef = useRef(null);
  const arrivals = arriving.length;
  useEffect(() => {
    if (arrivals && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [arrivals]);

  const unlocked = goods >= FREE_SHIPPING;

  // Four suggestions the shopper does not already have, bestsellers first.
  const inCart = new Set(lines.map((line) => line.product.id));
  const upsells = [...new Set([...bestsellers, ...products])]
    .filter((product) => !inCart.has(product.id) && product.sizes.some(canBuy))
    .slice(0, 4);
  const addUpsell = (product) => add(product.id, product.sizes[openingSize(product.sizes)].size);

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
          <section className="upsell-panel hidden lg:flex" aria-label="Often sold with">
            <p className="text-[12px] font-bold tracking-[0.12em] text-blue-deep uppercase">
              Complete your order
            </p>
            <h3 className="font-display mt-1 text-[19px] font-bold tracking-[-0.03em] text-ink">
              Often sold with
            </h3>
            <ul className="mt-4 flex flex-col gap-3">
              {upsells.map((product) => (
                <Upsell key={product.id} product={product} onAdd={addUpsell} busy={adding.includes(product.id)} />
              ))}
            </ul>
            {!unlocked && goods > 0 && (
              <p className="mt-auto pt-4 text-[12.5px] leading-relaxed text-muted">
                Add <strong className="text-ink tnum">{money(FREE_SHIPPING - goods)}</strong> more to ship free.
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
              {known ? count : "…"}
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

        {/* Order rewards: free shipping, free BAC water, next-day shipping */}
        <div className="shrink-0 px-4 pt-4 sm:px-5">
          <RewardsMeter goods={goods} />
        </div>

        {/* Cart Products */}
        <div
          id="lines"
          ref={listRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        >
          {lines.length || arrivals ? (
            <>
            <GiftStrip className="mb-3" />
            <ul className="space-y-3">
              {lines.map(
                ({ key, quantity, shown, pending: updating, removing, product, variant, total, full, tier, next, backorder }) => (
                  <li
                    key={key}
                    aria-busy={updating || undefined}
                    inert={removing || undefined}
                    className={`flex items-center gap-3 rounded-2xl border border-ink/[0.08] bg-white p-2.5 transition-[colors,opacity] duration-300 hover:border-blue/20${removing ? " opacity-50" : ""}`}
                  >
                    {/* Product Image */}
                    <a
                      href={product.url}
                      aria-label={`View ${product.name}`}
                      className="size-[88px] shrink-0 overflow-hidden rounded-xl bg-[#E2E3EE] sm:size-[100px]"
                    >
                      <img
                        src={variant.image || product.image}
                        alt=""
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
                          {variant.size}{backorder && ` · ${backorderText(variant)}`}
                        </span>

                        <span className="text-xs text-muted tnum">
                          {money(variant.price)}
                        </span>
                      </div>

                      {/* Quantity & Total */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        {product.single ? (
                          <span className="text-[12px] font-semibold text-blue-deep">
                            20% off this order
                          </span>
                        ) : (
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
                            {shown}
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
                        )}

                        {updating ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted">
                            <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-blue/25 border-t-blue" />
                            {removing ? "Removing…" : "Updating…"}
                          </span>
                        ) : (
                        <span className="text-[15px] font-bold tracking-tight text-ink tnum">
                          {full - total > 0.004 && (
                            <s className="mr-1.5 text-xs font-medium text-muted">{money(full)}</s>
                          )}
                          {money(total)}
                        </span>
                        )}
                      </div>

                      {(tier?.saving || next) && (
                        <p className="mt-2 flex flex-wrap gap-x-2 text-[12px]">
                          {tier?.saving && (
                            <strong className="text-blue-deep">{tier.saving} applied</strong>
                          )}
                          {next && (
                            <button
                              type="button"
                              onClick={() => change(key, next.min - quantity)}
                              className="font-semibold text-blue-deep underline underline-offset-2"
                            >
                              Add {next.min - quantity} more for {next.saving}
                            </button>
                          )}
                        </p>
                      )}
                    </div>
                  </li>
                )
              )}
              {arriving.map((item) => <ArrivingLine key={`arriving-${item.id}`} {...item} />)}
              <ChosenGifts />
              {gift && (
                <li className="flex items-center gap-3 rounded-2xl border border-dashed border-blue/30 bg-blue/[0.04] p-2.5">
                  <span className="relative size-[64px] shrink-0 overflow-hidden rounded-xl bg-[#E2E3EE]">
                    <img src={gift.image} alt="" className="h-full w-full object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-blue-deep uppercase">
                      <Gift size={13} strokeWidth={2.2} aria-hidden="true" />
                      Free gift
                    </p>
                    <p className="font-display text-[14.5px] font-bold leading-snug text-ink">
                      {gift.name.replace(/, free gift$/, "")}{gift.size ? `, ${gift.size}` : ""}
                    </p>
                  </div>
                  <span className="text-[14px] font-bold text-blue-deep">Free</span>
                </li>
              )}
            </ul>
            {!membership && !isMember && goods > 0 && <MemberUpsell lines={lines} onAdd={addUpsell} adding={adding} />}
            </>
          ) : pending ? (
            /* The first item is on its way to WooCommerce */
            <p role="status" className="flex h-full min-h-[260px] items-center justify-center gap-3 text-[15px] font-semibold text-muted">
              <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-blue/25 border-t-blue" />
              Adding to your cart…
            </p>
          ) : !known ? (
            <CartLoading className="h-full" />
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
                href="/shop"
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
          <section className="upsell-strip shrink-0 border-t border-ink/10 px-4 py-3 sm:px-5 lg:hidden" aria-label="Often sold with">
            <p className="mb-2 text-[12px] font-bold tracking-[0.1em] text-ink uppercase">Often sold with</p>
            <ul className="upsell-scroll">
              {upsells.map((product) => (
                <Upsell key={product.id} product={product} onAdd={addUpsell} busy={adding.includes(product.id)} row />
              ))}
            </ul>
          </section>
        )}

        {/* Cart Footer */}
        {(lines.length > 0 || arrivals > 0) && (
          <div className="shrink-0 border-t border-ink/10 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">Subtotal</span>

              <span
                id="subtotal"
                className="font-display text-2xl font-bold tracking-tight text-ink tnum"
              >
                {arrivals ? <span className="text-[15px] font-semibold text-muted">Updating…</span> : money(subtotal)}
              </span>
            </div>

            <p className="mt-1 text-xs text-muted">
              {saved > 0.004 && (
                <strong className="text-blue-deep">Volume savings {money(saved)}. </strong>
              )}
              {memberSaved > 0 && (
                <strong className="text-blue-deep">Member discount {money(memberSaved)}. </strong>
              )}
              {unlocked ? (
                <strong className="text-blue-deep">
                  {shippingFor(goods) === "Free next business day" ? "Free next business day shipping qualified." : "Free shipping qualified."}
                </strong>
              ) : (
                "Shipping not included."
              )}
            </p>

            {friend && !friend.applied && !friend.off && !cart.coupons.length && cart.subtotal < friend.minimum && (
              <p className="mt-2 text-xs font-semibold text-blue-deep">
                Add {money(friend.minimum - cart.subtotal)} more and your friend's $25 comes off.
              </p>
            )}
            {friend?.message && <p className="mt-2 text-xs text-muted">{friend.message}</p>}

            <PromoCode className="mt-3" showDiscount />

            <CheckoutButton className="btn btn-ink mt-3 w-full" />

            <a href="/cart" className="btn btn-line mt-2 w-full">
              View cart
            </a>
          </div>
        )}
      </aside>
    </>
  );
}
