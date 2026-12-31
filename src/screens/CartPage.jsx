import React, { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { useSite } from "../SiteContext";
import { money } from "../data/products";
import { backorderText } from "../data/stock";
import useCartLines from "../useCartLines";
import OrderSummary from "../components/OrderSummary";
import PromoCode from "../components/PromoCode";
import CartLoading from "../components/CartLoading";
import { trackViewCart } from "../lib/tracking";
import { ChosenGifts, GiftStrip } from "../components/GiftTiers";
import { CheckoutButton, Stepper } from "../components/ProductBits";

export function EmptyCart() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="h-section">Your cart is empty</h1>
      <p className="mt-3 text-muted">Add a few vials and the volume discount applies on its own.</p>
      <a href="/shop" className="btn btn-ink mt-7">Shop bestsellers</a>
    </div>
  );
}

export default function CartPage() {
  const { change, remove, cart, ready, known } = useSite();
  // The cart page's view, once the cart is known and has settled (GTM4WP view_cart, Stape, Google for WooCommerce).
  const viewed = useRef(false);
  useEffect(() => {
    if (!ready || viewed.current) return;
    const timer = setTimeout(() => {
      viewed.current = true;
      trackViewCart(cart);
    }, 800);
    return () => clearTimeout(timer);
  }, [ready, cart]);
  const { lines, subtotal, saved, goods, memberSaved, gift, codes } = useCartLines();
  if (!lines.length) return known ? <EmptyCart /> : <CartLoading className="wrap py-24" />;

  return (
    <div className="wrap cart-page pb-16 pt-8 md:pb-24">
      <h1 className="h-section mb-7">Your cart</h1>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div>
        <GiftStrip className="mb-5" />
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {lines.map(({ key, product, variant, shown: quantity, pending: updating, removing, total, full, tier, next, backorder }) => (
            <li key={key} aria-busy={updating || undefined} inert={removing || undefined} className={`flex gap-4 py-5 transition-opacity sm:gap-5${removing ? " opacity-50" : ""}`}>
              <a href={product.url} className="size-24 shrink-0 overflow-hidden rounded-2xl bg-soft sm:size-28">
                <img
                  src={variant.image || product.image}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </a>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a href={product.url} className="font-semibold leading-snug hover:text-blue-deep sm:text-lg">
                      {product.name}
                    </a>
                    <p className="mt-0.5 text-[13.5px] text-muted">
                      {variant.size} · {money(variant.price)}{backorder && ` · ${backorderText(variant)}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {updating ? (
                      <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-muted">
                        <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-blue/25 border-t-blue" />
                        {removing ? "Removing…" : "Updating…"}
                      </p>
                    ) : (
                      <>
                        <p className="tnum font-bold sm:text-lg">{money(total)}</p>
                        {full - total > 0.004 && (
                          <s className="tnum text-[13px] text-muted">{money(full)}</s>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  {product.single ? (
                    <span className="text-[13.5px] font-semibold text-blue-deep">
                      20% off the peptides in this order
                    </span>
                  ) : (
                    <Stepper
                      label={`${product.name} quantity`}
                      quantity={quantity}
                      onChange={(value) => change(key, value - quantity)}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => remove(key)}
                    aria-label={`Remove ${product.name} ${variant.size}`}
                    className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13.5px]">
                  {tier?.saving && <strong className="text-blue-deep">{tier.saving} applied</strong>}
                  {next && (
                    <button
                      type="button"
                      className="font-semibold text-blue-deep underline underline-offset-4"
                      onClick={() => change(key, next.min - quantity)}
                    >
                      Add {next.min - quantity} more for {next.saving}
                    </button>
                  )}
                </p>
              </div>
            </li>
          ))}
          <ChosenGifts page />
          {gift && (
            <li className="flex items-center gap-4 py-5 sm:gap-5">
              <img src={gift.image} alt="" className="size-24 shrink-0 rounded-2xl bg-soft object-cover sm:size-28" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug sm:text-lg">{gift.name}</p>
                <p className="mt-0.5 text-[13.5px] text-muted">{gift.size} · added free on orders over $450</p>
              </div>
              <p className="tnum font-bold text-blue-deep sm:text-lg">Free</p>
            </li>
          )}
        </ul>
        </div>
        <OrderSummary lines={lines} subtotal={subtotal} saved={saved} goods={goods} memberSaved={memberSaved} codes={codes}>
          <PromoCode className="mt-5" />
          <CheckoutButton className="btn btn-ink mt-4 min-h-[48px] w-full" />
          <a href="/shop" className="btn btn-line mt-2 w-full">Keep shopping</a>
        </OrderSummary>
      </div>
    </div>
  );
}
