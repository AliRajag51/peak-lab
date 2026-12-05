import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BadgePercent,
  Headset,
  ShieldCheck,
  FileCheck,
  Truck,
  Check,
  ArrowUpRight,
  Star,
  MessageSquare,
  Phone,
  Mail,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Same sample batch the COA verification section uses.
const SAMPLE_LOT = {
  lot: "BC-202607-001",
  compound: "BPC-157",
  lab: "Bioviridian",
  method: "HPLC + MS",
  purity: "99.7%",
};

/* Same-day dispatch cut-off: 6pm ET, Monday to Saturday. */
function useDispatchClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value])
  );

  const seconds =
    Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  const cutoff = 18 * 3600;
  const shipsToday = parts.weekday !== "Sun" && seconds < cutoff;
  const left = Math.max(0, cutoff - seconds);
  const pad = (value) => String(value).padStart(2, "0");

  return {
    shipsToday,
    countdown: `${pad(Math.floor(left / 3600))}:${pad(
      Math.floor((left % 3600) / 60)
    )}:${pad(left % 60)}`,
    // Share of the dispatch day (midnight → 6pm) already gone.
    progress: shipsToday ? Math.min(1, seconds / cutoff) : 1,
  };
}

function StepTag({ label, icon: Icon, dark = false }) {
  return (
    <div className="flex items-center justify-between">
      <div
        className={`grid size-12 place-items-center rounded-2xl border transition-colors duration-300 ${
          dark
            ? "border-white/15 bg-white/10 text-white"
            : "border-blue/15 bg-blue/[0.07] text-blue-deep group-hover:border-blue group-hover:bg-blue group-hover:text-white"
        }`}
      >
        <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
      </div>
      <span
        className={`font-display text-[12px] font-bold uppercase tracking-[0.12em] ${
          dark ? "text-white/45" : "text-ink/30"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export default function Process() {
  const sectionRef = useRef(null);
  const dispatch = useDispatchClock();

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(sectionRef.current);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      ScrollTrigger.batch(".process-card", {
        start: "top 90%",
        once: true,
        onEnter: (cards) => {
          cards.forEach((card) => card.classList.add("is-in"));
          gsap.fromTo(
            cards,
            { y: 25, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              stagger: 0.12,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        },
      });
    });

    mm.add("(prefers-reduced-motion: reduce)", () => {
      sectionRef.current
        ?.querySelectorAll(".process-card")
        .forEach((card) => card.classList.add("is-in"));
    });

    return () => mm.revert();
  }, []);

  const card =
    "process-card group relative isolate flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-ink/10 bg-white p-6 transition-[border-color,box-shadow] duration-300 hover:border-blue/40 hover:shadow-[0_18px_40px_-18px_rgb(var(--blue)/0.35)]";

  return (
    <section
      ref={sectionRef}
      id="process"
      aria-labelledby="process-heading"
      className="scroll-mt-24 bg-white px-4 pt-12 pb-8 sm:px-6 md:pt-20 md:pb-12"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <header className="reveal mb-8 flex flex-col gap-5 md:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow text-blue-deep">The Peak Lab Standard</p>
            <h2 id="process-heading" className="h-section mt-3 text-ink">
              Quality at <span className="grad-text">every step.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              From preparation to delivery, every stage reflects our commitment
              to quality and transparency.
            </p>
          </div>
          <a href="#tests" className="btn btn-ink shrink-0 self-start lg:self-auto">
            View COAs
          </a>
        </header>

        {/* Bento grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-12 lg:grid-rows-[auto_auto]">
          {/* 03 — Independent testing (feature) */}
          <article
            className={`${card} process-feature !border-transparent bg-ink text-white sm:col-span-2 lg:col-span-5 lg:row-span-2 max-sm:order-3`}
          >
            <StepTag label="Testing" icon={ShieldCheck} dark />
            <h3 className="font-display mt-6 text-[26px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[30px]">
              USA Lab Third Party Verified
            </h3>
            <p className="mt-2 max-w-[44ch] text-[14px] leading-[1.7] text-white/65">
              Every compound is independently tested by US-based labs using
              HPLC and mass spectrometry, verifying purity and potency on every
              batch.
            </p>

            {/* Chromatogram */}
            <div className="process-hplc relative mt-6 flex flex-1 flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                <span>{SAMPLE_LOT.method} trace</span>
                <span>{SAMPLE_LOT.compound}</span>
              </div>
              <svg
                viewBox="0 0 320 120"
                className="mt-3 h-[120px] w-full flex-1 lg:h-auto lg:min-h-[150px]"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hplc-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="rgb(30 155 255)" stopOpacity=".45" />
                    <stop offset="1" stopColor="rgb(30 155 255)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[30, 60, 90].map((y) => (
                  <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="rgb(255 255 255 / .07)" />
                ))}
                <path
                  className="hplc-area"
                  d="M0 112 L60 111 C70 111 72 104 76 104 C80 104 82 111 92 111 L150 111 C160 111 164 8 172 8 C180 8 184 111 194 111 L240 111 C246 111 248 106 251 106 C254 106 256 111 262 111 L320 112 L320 120 L0 120 Z"
                  fill="url(#hplc-fill)"
                />
                <path
                  className="hplc-line"
                  pathLength="1"
                  d="M0 112 L60 111 C70 111 72 104 76 104 C80 104 82 111 92 111 L150 111 C160 111 164 8 172 8 C180 8 184 111 194 111 L240 111 C246 111 248 106 251 106 C254 106 256 111 262 111 L320 112"
                  fill="none"
                  stroke="rgb(30 155 255)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
                    Measured purity
                  </p>
                  <p className="font-display text-[36px] sm:text-[44px] font-bold leading-none tracking-[-0.04em] text-white">
                    {SAMPLE_LOT.purity}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-blue/20 px-3 py-1.5 text-[12px] font-semibold text-[#8fd0ff]">
                  <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                  Above 99% spec
                </span>
              </div>
            </div>
          </article>

          {/* Purity & direct pricing */}
          <article className={`${card} lg:col-span-4 max-sm:order-1`}>
            <StepTag label="Purity & pricing" icon={BadgePercent} />
            <h3 className="font-display mt-5 text-[19px] font-bold tracking-[-0.025em] text-ink">
              Research-grade purity, direct pricing
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.7] text-muted">
              99%+ purity guaranteed, without the 60% markup charged by other
              suppliers.
            </p>
            {/* Price comparison bars */}
            <div className="process-bars mt-auto space-y-2.5 pt-5" aria-hidden="true">
              {[
                { label: "Other suppliers", tag: "+60% markup", width: 100, peak: false },
                { label: "Peak Lab direct", tag: "99%+ purity", width: 99, peak: true },
              ].map((bar, index) => (
                <div key={bar.label} style={{ "--i": index }}>
                  <div className="flex items-center justify-between text-[12px] font-semibold">
                    <span className={bar.peak ? "text-ink" : "text-ink/45"}>{bar.label}</span>
                    <span className={bar.peak ? "text-blue-deep" : "text-ink/45"}>{bar.tag}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink/[0.06]">
                    <div
                      className={`process-bar h-full rounded-full ${
                        bar.peak
                          ? "bg-[linear-gradient(90deg,rgb(var(--blue)),#0b63d8)]"
                          : "bg-ink/20"
                      }`}
                      style={{ "--w": `${bar.width}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* 5 star customer service */}
          <article className={`${card} lg:col-span-3 max-sm:order-2`}>
            <StepTag label="Support" icon={Headset} />
            <h3 className="font-display mt-5 text-[19px] font-bold tracking-[-0.025em] text-ink">
              5 Star Customer Service
            </h3>
            <div className="mt-1.5 flex gap-0.5 text-[#f5b301]" aria-label="Rated 5 stars">
              {[0, 1, 2, 3, 4].map((star) => (
                <Star key={star} size={16} fill="currentColor" strokeWidth={0} aria-hidden="true" />
              ))}
            </div>
            <p className="mt-2 text-[13.5px] leading-[1.7] text-muted">
              Rated 5 stars by our research community. Text, call, or email a
              real member of our US-based team. We respond fast: never a bot,
              never a ticket queue.
            </p>
            <ul className="process-checks mt-auto flex flex-wrap gap-2 pt-5 text-[12.5px] font-semibold text-ink">
              {[
                { label: "Text", Icon: MessageSquare },
                { label: "Call", Icon: Phone },
                { label: "Email", Icon: Mail },
              ].map(({ label, Icon }, index) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue/20 bg-blue/[0.06] px-3 py-1.5 text-blue-deep"
                  style={{ "--i": index }}
                >
                  <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </article>

          {/* 04 — Verified results */}
          <article className={`${card} lg:col-span-4 max-sm:order-4`}>
            <StepTag label="Traceability" icon={FileCheck} />
            <h3 className="font-display mt-5 text-[19px] font-bold tracking-[-0.025em] text-ink">
              Verified results
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.7] text-muted">
              Published lab results with complete batch traceability.
            </p>
            {/* Mini COA */}
            <a
              href="#tests"
              className="mt-auto block rounded-2xl border border-ink/10 bg-ground p-4 pt-3.5 transition-colors duration-300 hover:border-blue/40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/45">
                <span>Certificate of analysis</span>
                <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </div>
              <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px]">
                {[
                  ["Lot", SAMPLE_LOT.lot],
                  ["Lab", SAMPLE_LOT.lab],
                  ["Method", SAMPLE_LOT.method],
                  ["Purity", SAMPLE_LOT.purity],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-ink/45">{label}</dt>
                    <dd className="truncate font-semibold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </a>
          </article>

          {/* 05 — Fast fulfillment */}
          <article className={`${card} lg:col-span-3 max-sm:order-5`}>
            <StepTag label="Shipping" icon={Truck} />
            <h3 className="font-display mt-5 text-[19px] font-bold tracking-[-0.025em] text-ink">
              Same Day Fulfillment
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.7] text-muted">
              Orders placed before 6pm ET ship the same day, with tracking so
              you always know where your research compounds are.
            </p>
            <div className="mt-auto pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/45">
                {dispatch.shipsToday ? "Ships today if ordered in" : "Next dispatch"}
              </p>
              <p
                className="font-display mt-1 text-[28px] font-bold tabular-nums leading-none tracking-[-0.03em] text-ink"
                aria-live="off"
              >
                {dispatch.shipsToday ? dispatch.countdown : "Next business day"}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,rgb(var(--blue)),#0b63d8)]"
                  style={{ width: `${Math.round(dispatch.progress * 100)}%` }}
                />
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
