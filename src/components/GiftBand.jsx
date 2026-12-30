import React, { useContext, useEffect, useState } from "react";
import { ArrowRight, Check, Gift } from "lucide-react";
import { money } from "../data/products";
import { giftCount, giftOffer } from "../lib/gift-tiers";
import { Place } from "../router";

const whole = (n) => `$${Math.floor(n).toLocaleString("en-US")}`;
const count = (n) => ["", "one", "two", "three", "four", "five", "six"][n] ?? String(n);

// The gifts, once per visit.
let kept = null;
const isStaff = () => document.cookie.split("; ").includes("pl_staff=1");

/* Sent with the home page by the server; asked for when the visitor comes from another page, and by an administrator
   while the offer is for administrators only (null for everyone else). */
function useGifts() {
  const sent = useContext(Place).content?.gifts;
  const [gifts, setGifts] = useState(sent || kept);
  useEffect(() => {
    if (sent) kept = sent;
    if (kept || (sent === null && !isStaff())) return undefined;
    let alive = true;
    fetch("/api/gifts")
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => {
        if (!data.staff) kept = data.gifts || null;
        if (alive) setGifts(data.gifts || null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sent]);
  return gifts;
}

/* The free gifts by order amount, straight under the hero. Levels and gifts are WordPress's; without the offer there is no section. */
export default function GiftBand() {
  const tiers = useGifts();
  const levels = (tiers?.levels || []).filter((level) => level.gifts.length);
  return levels.length ? <GiftLevels levels={giftOffer({ levels, addsUp: tiers.addsUp })} addsUp={tiers.addsUp} /> : null;
}

/* Press an amount to see its gifts. The amounts below it light up too, as their gifts are included. */
function GiftLevels({ levels, addsUp }) {
  const top = levels[levels.length - 1];
  const [picked, setPicked] = useState(top.min);
  const at = Math.max(0, levels.findIndex((level) => level.min === picked));
  const level = levels[at];
  const before = addsUp ? level.count - level.pick : 0;

  return (
    <section
      aria-labelledby="gifts-heading"
      className="relative overflow-hidden bg-[radial-gradient(55%_90%_at_88%_0%,#1e9bff,transparent),linear-gradient(115deg,#0a2f8f,#0b63d8_70%,#0a55bd)] py-9 text-white md:py-12"
    >
      <div className="wrap">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <h2 id="gifts-heading" className="h-section text-balance">Choose up to {giftCount(top.count)}</h2>
            <p className="mt-2.5 max-w-[80ch] text-[15.5px] leading-relaxed text-white/85 sm:text-[17px]">
              Free gifts start at {whole(levels[0].min)}.
              {levels.length > 1 && addsUp ? " Every level you reach adds another, and you pick each one yourself." : " You pick them yourself in your cart."}
            </p>
          </div>
          <a href="/shop" className="btn btn-white !text-blue-deep !hidden !h-14 shrink-0 !px-9 !text-[16px] lg:!inline-flex">
            Start your order <ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" />
          </a>
        </div>

        <div role="group" aria-label="Order amount" className="mt-6 grid gap-1.5 sm:mt-8 sm:gap-3" style={{ gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))` }}>
          {levels.map((item, n) => {
            const on = n === at;
            const included = addsUp && n < at;
            return (
              <button
                key={item.min}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(item.min)}
                className={`relative rounded-2xl border-2 px-1 py-3 text-center transition sm:px-5 sm:py-4 sm:text-left ${
                  on ? "border-white bg-white text-ink" : included ? "border-white/80 bg-white/20" : "border-white/25 bg-white/10 hover:bg-white/20"
                }`}
              >
                <span className="font-display tnum block text-[19px] font-bold leading-none tracking-[-0.03em] sm:text-[30px]">{whole(item.min)}</span>
                <span className={`mt-1.5 flex items-center justify-center gap-1.5 text-[13px] font-semibold leading-tight sm:justify-start sm:text-[15px] ${on ? "text-blue-deep" : "text-white/90"}`}>
                  <Gift size={16} strokeWidth={2.2} className="hidden sm:block" aria-hidden="true" />
                  <span>{item.count}<span className="hidden sm:inline"> free</span> {item.count === 1 ? "gift" : "gifts"}</span>
                </span>
                {included && (
                  <span aria-hidden="true" className="absolute right-3 top-3 hidden size-6 place-items-center rounded-full bg-white text-blue-deep sm:grid">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-[15px] leading-snug sm:mt-6 sm:text-[17px]" aria-live="polite">
          <strong className="font-bold">
            {whole(level.min)} order: choose {count(level.pick)} of these
            {before > 0 && `, plus ${count(before)} from the ${before === 1 ? "level" : "levels"} before`}.
          </strong>{" "}
          <span className="text-white/85">Worth up to {whole(level.worth)} in all.</span>
        </p>

        <ul className="-mx-[var(--gut)] mt-3.5 flex snap-x gap-2.5 overflow-x-auto px-[var(--gut)] pb-1 [scroll-padding-inline:var(--gut)] [scrollbar-width:none] sm:mt-4 sm:gap-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {level.gifts.map((gift) => (
            <li key={gift.id} className="flex w-[148px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] bg-white text-ink sm:w-[190px] lg:w-auto">
              <span className="block aspect-square w-full bg-soft">
                {gift.image && <img src={gift.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </span>
              <span className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
                <strong className="font-display block text-[14.5px] font-bold leading-snug sm:text-[16px]">{gift.name}</strong>
                {gift.size && <span className="block text-[13px] text-muted">{gift.size}</span>}
                <span className="mt-auto block pt-1.5 text-[14px]">
                  <s className="tnum mr-1.5 text-muted">{money(gift.price)}</s>
                  <strong className="text-blue-deep">Free</strong>
                </span>
              </span>
            </li>
          ))}
        </ul>

        <a href="/shop" className="btn btn-white !text-blue-deep mt-5 !h-[52px] w-full !text-[16px] lg:!hidden">
          Start your order <ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" />
        </a>
        <p className="mt-3 text-[13px] text-white/80 lg:mt-4">You choose your gifts in the cart. The amount counts after discounts.</p>
      </div>
    </section>
  );
}
