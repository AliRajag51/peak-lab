"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Gift, Lock, X } from "lucide-react";
import { useSite } from "../SiteContext";
import { money } from "../data/products";
import { giftCount, giftState, sameGifts, toggleGift } from "../lib/gift-tiers";
import { BusyLabel } from "./Busy";

/*
 * Free gifts by order amount (the Gift Tiers plugin; levels, lists and rules are WordPress's). The strip in the cart
 * opens the window; Checkout opens it too while earned gifts are still to choose (CheckoutButton).
 */

const whole = (amount) => money(amount).replace(".00", "");

/** One line in the cart: what is missing, or the gifts waiting to be chosen. */
export function GiftStrip({ className = "" }) {
  const { cart, setGiftsFor } = useSite();
  const state = giftState(cart.giftTiers);
  if (!state) return null;
  const { open, allowed, next, toNext, addsUp } = state;
  return (
    <button
      type="button"
      onClick={() => setGiftsFor("cart")}
      className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
        open ? "border-blue-deep bg-blue-deep text-white hover:bg-ink" : "border-blue/20 bg-soft text-ink hover:border-blue/50"
      } ${className}`}
    >
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${open ? "bg-white/15" : "bg-white text-blue-deep"}`}>
        <Gift size={19} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-snug" aria-live="polite">
        <strong className="block text-[14.5px] font-bold">
          {open ? `Choose ${giftCount(open)}` : allowed ? `${giftCount(allowed)} chosen` : `Free gifts from ${whole(next.min)}`}
        </strong>
        {next ? (
          <span className={open ? "text-white/85" : "text-muted"}>
            {money(toNext)} more to choose {!allowed ? giftCount(next.pick) : addsUp ? `${next.pick} more` : next.pick}
          </span>
        ) : (
          <span className={open ? "text-white/85" : "text-muted"}>You have the highest level</span>
        )}
      </span>
      <span className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-bold ${open ? "bg-white text-blue-deep" : "border border-blue/25 bg-white text-blue-deep"}`}>
        {open ? "Choose" : allowed ? "Change" : "See gifts"}
      </span>
    </button>
  );
}

/** The chosen gifts, among the cart's lines. */
export function ChosenGifts({ page = false }) {
  const { cart } = useSite();
  return (cart.chosenGifts || []).map((gift) => (
    <li
      key={gift.key}
      className={page ? "flex items-center gap-4 py-5 sm:gap-5" : "flex items-center gap-3 rounded-2xl border border-dashed border-blue/30 bg-blue/[0.04] p-2.5"}
    >
      <img src={gift.image} alt="" className={page ? "size-24 shrink-0 rounded-2xl bg-soft object-cover sm:size-28" : "size-[64px] shrink-0 rounded-xl bg-[#E2E3EE] object-cover"} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-blue-deep uppercase">
          <Gift size={13} strokeWidth={2.2} aria-hidden="true" />
          Your free gift
        </p>
        <p className="font-display text-[14.5px] font-bold leading-snug text-ink">
          {gift.name}{gift.size ? `, ${gift.size}` : ""}
        </p>
      </div>
      <span className="text-[14px] font-bold text-blue-deep">Free</span>
    </li>
  ));
}

function GiftCard({ gift, chosen, locked, full, onPick }) {
  const off = locked || (full && !chosen);
  return (
    <li>
      <button
        type="button"
        aria-pressed={chosen}
        disabled={off}
        onClick={onPick}
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition ${
          chosen ? "border-blue-deep" : "border-ink/10 enabled:hover:border-blue/50"
        } ${off ? "opacity-55" : ""}`}
      >
        <span className="block aspect-square w-full bg-[#E2E3EE]">
          {gift.image && <img src={gift.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
        </span>
        <span className="block p-2.5 pb-3">
          <span className="font-display block text-[14px] font-bold leading-snug text-ink">{gift.name}</span>
          <span className="mt-0.5 block text-[12.5px] text-muted">{gift.size}</span>
          <span className="mt-1.5 block text-[13px]">
            <s className="tnum mr-1.5 text-muted">{money(gift.price)}</s>
            <strong className="text-blue-deep">Free</strong>
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`absolute right-2 top-2 grid size-7 place-items-center rounded-full border-2 ${
            chosen ? "border-blue-deep bg-blue-deep text-white" : "border-ink/20 bg-white text-muted"
          }`}
        >
          {chosen ? <Check size={15} strokeWidth={3} /> : locked ? <Lock size={12} strokeWidth={2.4} /> : null}
        </span>
      </button>
    </li>
  );
}

function GiftWindow({ state, forCheckout, onClose }) {
  const { chooseGifts } = useSite();
  const dialog = useRef(null);
  const { levels, earned, addsUp } = state;
  const top = earned.at(-1);
  const [shown, setShown] = useState((earned.find((level) => level.chosen.length < level.pick) || top || levels.find((level) => !level.reached) || levels[0]).min);
  const [picks, setPicks] = useState(() => Object.fromEntries(earned.map((level) => [level.min, level.chosen])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el.open) el.showModal();
    // Escape closes this window only, not the cart under it.
    const keep = (event) => event.key === "Escape" && event.stopPropagation();
    // Coming back from checkout can restore the page as it was left.
    const restore = (event) => event.persisted && onClose();
    el.addEventListener("keydown", keep);
    window.addEventListener("pageshow", restore);
    return () => {
      el.removeEventListener("keydown", keep);
      window.removeEventListener("pageshow", restore);
    };
  }, [onClose]);

  const level = levels.find((item) => item.min === shown) || levels[0];
  const picked = picks[level.min] || [];
  const chosen = earned.reduce((sum, item) => sum + (picks[item.min] || []).length, 0);
  const changed = earned.filter((item) => !sameGifts(picks[item.min] || [], item.chosen));
  const full = picked.length >= level.pick && level.pick > 1;
  // with a gift from each level: this one is chosen, on to the next that is not
  const onward = picked.length >= level.pick ? earned.find((item) => item !== level && (picks[item.min] || []).length < item.pick) : undefined;

  const leave = () => {
    setBusy(true);
    window.location.assign("/checkout");
  };
  const save = async () => {
    setBusy(true);
    setError(null);
    for (const item of changed) {
      const result = await chooseGifts(item.min, picks[item.min] || []);
      if (!result.ok) {
        setError(result.error || "Your gifts could not be saved. Please try again.");
        setBusy(false);
        return;
      }
    }
    if (forCheckout) leave();
    else onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="gift-title"
      onCancel={(event) => busy && event.preventDefault()}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && !busy && onClose()}
      className="m-auto w-[min(780px,calc(100vw-24px))] max-w-none overflow-hidden rounded-3xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/55 max-sm:mb-0 max-sm:w-full max-sm:rounded-b-none"
    >
      <div className="flex max-h-[min(760px,calc(100dvh-32px))] flex-col">
        <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
          <div>
            <h2 id="gift-title" className="font-display text-[22px] font-bold leading-tight tracking-tight">
              {top ? "Choose your free gifts" : "Free gifts with your order"}
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              {top ? (addsUp && earned.length > 1 ? "One list for each amount your order has reached." : "They go in the box with your order.") : `Spend ${money(state.toNext)} more to choose your first one.`}
            </p>
          </div>
          <button type="button" aria-label="Close" disabled={busy} onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full border border-ink/10 hover:border-blue hover:bg-blue hover:text-white">
            <X size={18} strokeWidth={1.8} />
          </button>
        </header>

        <div role="group" aria-label="Order amounts" className="mx-5 mt-4 grid auto-cols-fr grid-flow-col gap-2 sm:mx-7">
          {levels.map((item) => (
            <button
              key={item.min}
              type="button"
              aria-pressed={item.min === level.min}
              onClick={() => setShown(item.min)}
              className={`relative rounded-2xl border-2 px-2.5 py-2.5 text-left transition-colors sm:px-4 ${
                item.min === level.min ? "border-blue-deep bg-soft" : "border-ink/10 hover:border-blue/40"
              }`}
            >
              <span className="flex items-center gap-1.5 text-[16px] font-bold tnum sm:text-[18px]">
                {whole(item.min)}
                {/* on a phone the four amounts fill the row: the mark sits on the corner */}
                <span className="max-sm:absolute max-sm:-right-1.5 max-sm:-top-1.5 max-sm:grid max-sm:size-5 max-sm:place-items-center max-sm:rounded-full max-sm:bg-white max-sm:ring-1 max-sm:ring-ink/15">
                  {item.reached ? <Check strokeWidth={3} className="size-3 text-blue-deep sm:size-[15px]" aria-label="reached" /> : <Lock strokeWidth={2.2} className="size-3 text-muted sm:size-[13px]" aria-label="not reached yet" />}
                </span>
              </span>
              <span className={`block text-[12.5px] sm:text-[13px] ${item.earned && (picks[item.min] || []).length ? "font-semibold text-blue-deep" : "text-muted"}`}>
                {item.earned && (picks[item.min] || []).length ? `${picks[item.min].length} chosen` : `Choose ${item.pick}`}
              </span>
            </button>
          ))}
        </div>

        <p className="mx-5 mt-4 text-[14px] font-semibold sm:mx-7" aria-live="polite">
          {level.earned
            ? `${picked.length} of ${level.pick} chosen${full ? ". Press a chosen one to swap it." : ""}`
            : level.reached
              ? `Your order has reached ${whole(top.min)}, so your gifts are in that list.`
              : `Spend ${money(level.min - state.spend)} more to choose ${level.pick} of these.`}
        </p>

        <ul key={level.min} className="mt-3 grid min-h-0 flex-1 auto-rows-max grid-cols-2 gap-3 overflow-y-auto overscroll-contain px-5 pb-5 sm:grid-cols-4 sm:px-7">
          {level.gifts.map((gift) => (
            <GiftCard
              key={gift.id}
              gift={gift}
              chosen={level.earned && picked.includes(gift.id)}
              locked={!level.earned}
              full={full}
              onPick={() => !busy && setPicks({ ...picks, [level.min]: toggleGift(level, picked, gift.id) })}
            />
          ))}
        </ul>

        <footer className="border-t border-ink/10 px-5 py-4 sm:px-7">
          {error && <p role="alert" className="mb-3 text-[13.5px] font-semibold text-red-600">{error}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {forCheckout ? (
              <button type="button" className="btn btn-line" disabled={busy} onClick={leave}>
                {earned.some((item) => item.chosen.length) ? "Checkout without more" : "Checkout without a gift"}
              </button>
            ) : (
              <button type="button" className="btn btn-line" disabled={busy} onClick={onClose}>{top ? "Not now" : "Keep shopping"}</button>
            )}
            {onward ? (
              <button type="button" className="btn btn-ink" disabled={busy} onClick={() => setShown(onward.min)}>
                Next: your {whole(onward.min)} gift
              </button>
            ) : top && (
              <button type="button" className="btn btn-ink disabled:opacity-40" disabled={busy || (forCheckout ? !chosen : !changed.length)} aria-busy={busy || undefined} onClick={save}>
                <BusyLabel busy={busy} text={forCheckout ? "Opening checkout" : "Saving"}>
                  {!chosen ? (forCheckout ? "Choose a gift" : "Save without gifts") : `Add ${giftCount(chosen)}${forCheckout ? " and check out" : ""}`}
                </BusyLabel>
              </button>
            )}
          </div>
        </footer>
      </div>
    </dialog>
  );
}

/** Once per page, next to the cart drawer. */
export function GiftDialog() {
  const { cart, giftsFor, setGiftsFor } = useSite();
  const state = giftState(cart.giftTiers);
  const close = React.useCallback(() => setGiftsFor(null), [setGiftsFor]);
  if (!giftsFor || !state) return null;
  return <GiftWindow state={{ ...state, spend: cart.giftTiers.spend }} forCheckout={giftsFor === "checkout"} onClose={close} />;
}
