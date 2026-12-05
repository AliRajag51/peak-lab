import React, { useState } from "react";
import { money } from "../data/products";

export default function Membership() {
  const [order, setOrder] = useState(250);
  const savings = order * 0.2;
  const payback = Math.ceil(149 / savings);
  return (
    <section id="" className=" py-12 scroll-mt-24">
      <div className="wrap">
        <div className="grid lg:grid-cols-[1fr_auto] gap-6 items-end mb-10 md:mb-14">
          <div className="reveal">
            <p className="eyebrow text-blue-deep">Membership</p>
            <h2 className="h-section mt-4">Price your next order.</h2>
          </div>
          <p className="reveal text-muted max-w-[40ch] leading-relaxed">
            Members save 20% on every order site-wide, get priority restocks and
            member support. Cancel anytime.
          </p>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <article className="tier reveal rounded-[22px] bg-white border border-ink/[.08] p-6 flex flex-col">
              <p className="eyebrow text-muted">3-Month</p>
              <p className="font-display text-[40px] font-bold tracking-[-0.04em] mt-3 tnum">
                $149
              </p>
              <p className="text-[13px] text-muted">Cancel anytime</p>
              <ul className="mt-5 space-y-2.5 text-[14px] flex-1">
                <li className="flex gap-2">
                  <span className="text-blue-deep">✓</span>20% off every order
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-deep">✓</span>Priority restocks
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-deep">✓</span>Member support
                </li>
              </ul>
              <a
                href="https://peaklabpeptides.com/members/"
                className="btn btn-line !h-12 mt-6 w-full"
              >
                Learn more
              </a>
            </article>
            <article
              className="tier tier-feature reveal rounded-[22px] text-white p-6 flex flex-col relative overflow-hidden"
              style={{ "--rd": "80ms" }}
            >
              <span className="absolute top-5 right-5 text-[10px] font-bold tracking-[.14em] uppercase px-2.5 py-1 rounded-full bg-blue text-ink">
                Best value
              </span>
              <p className="eyebrow text-white/55">Yearly</p>
              <p className="font-display text-[40px] font-bold tracking-[-0.04em] mt-3 tnum">
                $490
                <span className="text-[16px] text-white/50 font-semibold tracking-normal">
                  /yr
                </span>
              </p>
              <p className="text-[13px] text-white/55">
                2 months free · cancel anytime
              </p>
              <ul className="mt-5 space-y-2.5 text-[14px] flex-1 text-white/85">
                <li className="flex gap-2">
                  <span className="text-blue">✓</span>20% off every order
                </li>
                <li className="flex gap-2">
                  <span className="text-blue">✓</span>Priority restocks
                </li>
                <li className="flex gap-2">
                  <span className="text-blue">✓</span>Member support
                </li>
              </ul>
              <a
                href="https://peaklabpeptides.com/members/"
                className="btn btn-white !h-12 mt-6 w-full"
              >
                Become a member
              </a>
            </article>
            <article
              className="tier reveal rounded-[22px] bg-white border border-ink/[.08] p-6 flex flex-col"
              style={{ "--rd": "160ms" }}
            >
              <p className="eyebrow text-muted">Lifetime</p>
              <p className="font-display text-[32px] font-bold tracking-[-0.04em] mt-3 leading-[1.25]">
                Let's talk
              </p>
              <p className="text-[13px] text-muted">One membership, for good</p>
              <ul className="mt-5 space-y-2.5 text-[14px] flex-1">
                <li className="flex gap-2">
                  <span className="text-blue-deep">✓</span>Everything in Yearly
                </li>
                <li className="flex gap-2">
                  <span className="text-blue-deep">✓</span>Price-matching any
                  online price
                </li>
              </ul>
              <a
                href="https://peaklabpeptides.com/contact-us/"
                className="btn btn-line !h-12 mt-6 w-full"
              >
                Contact us
              </a>
            </article>
          </div>

          <div
            className="reveal rounded-[22px] bg-white border border-ink/[.08] p-6 flex flex-col"
            style={{ "--rd": "220ms" }}
          >
            <p className="font-display font-bold text-[20px] tracking-[-0.02em]">
              Savings calculator
            </p>
            <p className="text-[13.5px] text-muted mt-1">
              Drag to your typical order size.
            </p>
            <div className="mt-6 flex items-baseline justify-between">
              <label
                htmlFor="calc"
                className="text-[13px] font-semibold text-muted"
              >
                Order size
              </label>
              <span
                className="font-display text-[26px] font-bold tracking-[-0.03em] tnum"
                id="calcOrder"
              >
                ${order}
              </span>
            </div>
            <input
              id="calc"
              type="range"
              min="50"
              max="1000"
              step="10"
              value={order}
              onChange={(event) => setOrder(Number(event.target.value))}
              style={{ "--fill": `${((order - 50) / 950) * 100}%` }}
              className="calc mt-3"
              aria-describedby="calcOut"
            />
            <div
              className="mt-6 grid grid-cols-2 gap-3"
              id="calcOut"
              aria-live="polite"
            >
              <div className="rounded-2xl bg-ground p-4">
                <p className="text-[11px] font-bold tracking-[.12em] uppercase text-muted">
                  You save
                </p>
                <p
                  className="font-display text-[26px] font-bold tracking-[-0.03em] text-blue-deep tnum mt-1"
                  id="calcSave"
                >
                  {money(savings)}
                </p>
                <p className="text-[12px] text-muted">per order</p>
              </div>
              <div className="rounded-2xl bg-ground p-4">
                <p className="text-[11px] font-bold tracking-[.12em] uppercase text-muted">
                  3-Month pays off
                </p>
                <p
                  className="font-display text-[26px] font-bold tracking-[-0.03em] tnum mt-1"
                  id="calcPay"
                >
                  {payback}
                </p>
                <p className="text-[12px] text-muted" id="calcPayLbl">
                  {payback === 1 ? "order" : "orders"}
                </p>
              </div>
            </div>
            <p className="text-[11.5px] text-muted mt-4">
              Based on 20% member savings against a $149 3-Month membership.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
