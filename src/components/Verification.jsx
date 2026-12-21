import React, { useEffect, useRef, useState } from "react";
import { sampleCertificate, issuedOn } from "../data/certificates";
import {
  ScanLine,
  ShieldCheck,
  Check,
  Search,
  FileCheck,
  Download,
  Fingerprint,
  LoaderCircle,
} from "lucide-react";

const COA_URL = "/coa";

const steps = [
  { icon: ScanLine, label: "Scan batch" },
  { icon: Fingerprint, label: "Match record" },
  { icon: ShieldCheck, label: "Verify result" },
];


export default function Verification() {
  // A real published certificate (the current BPC-157 batch from the live COA
  // library); the section is hidden when none is available.
  const sample = sampleCertificate();
  const DEMO_LOT = sample?.batch || "";
  const samplePurity = parseFloat(sample?.purity) || 0;
  const details = sample
    ? [
        ["Compound", sample.name],
        ["Laboratory", sample.lab],
        ["Method", sample.method],
        ["Tested", issuedOn(sample)],
      ].filter(([, value]) => value)
    : [];
  const [step, setStep] = useState(0);
  const [purity, setPurity] = useState(0);
  const [started, setStarted] = useState(false);
  const [lot, setLot] = useState("");
  const [message, setMessage] = useState(null);

  const sectionRef = useRef(null);
  const inputRef = useRef(null);
  const lookupTimer = useRef(null);

  const verified = step === 3;
  const circumference = 2 * Math.PI * 48;

  // Start animation when section enters the viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Sequential verification animation
  useEffect(() => {
    if (!started) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      setStep(3);
      return;
    }

    const timers = [
      setTimeout(() => setStep(1), 450),
      setTimeout(() => setStep(2), 1100),
      setTimeout(() => setStep(3), 1800),
    ];

    return () => timers.forEach(clearTimeout);
  }, [started]);

  // Smooth purity counter
  useEffect(() => {
    if (!verified) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPurity(samplePurity);
      return;
    }

    let frame;
    const start = performance.now();
    const duration = 1100;

    const animate = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setPurity(samplePurity * eased);

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    };

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [verified]);

  useEffect(() => {
    return () => clearTimeout(lookupTimer.current);
  }, []);

  // Existing demo batch lookup
  const lookup = (event) => {
    event.preventDefault();

    clearTimeout(lookupTimer.current);

    const value = lot.trim();

    if (!value) {
      setMessage({ kind: "empty" });
      inputRef.current?.focus();
      return;
    }

    setMessage({ kind: "searching" });

    lookupTimer.current = setTimeout(() => {
      setMessage({
        kind: value.toUpperCase() === DEMO_LOT ? "found" : "missing",
        value,
      });
    }, 700);
  };

  if (!sample) return null;

  return (
    <section
      ref={sectionRef}
      id="verify"
      aria-labelledby="verify-heading"
      className="relative isolate overflow-hidden scroll-mt-24 bg-white px-4 py-12 sm:px-6"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <header className="reveal mx-auto mb-8 max-w-2xl text-center md:mb-12">
          <h2 id="verify-heading" className="h-section text-ink">
            Independently tested.
            <span className="grad-text block">Results you can verify.</span>
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Access independent laboratory results and trace your research
            compounds through their unique batch numbers.
          </p>
        </header>

        {/* Main Grid */}
        <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
          {/* Verification Panel */}
          <article className="flex min-w-0 flex-col rounded-[24px] border border-ink/10 bg-white p-4 sm:p-6 lg:p-8">
            {/* Panel Header */}
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-blue/15 bg-blue/10 text-blue">
                  <ScanLine size={21} strokeWidth={1.7} />
                </span>

                <div>
                  <h3 className="text-base font-bold text-ink sm:text-lg">
                    Batch verification
                  </h3>

                  <p className="mt-0.5 text-xs text-muted">
                    Interactive sample record
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue/15 bg-blue/5 px-2.5 py-1 text-[10px] font-semibold text-blue-deep sm:text-xs">
                <span className="size-1.5 animate-pulse rounded-full bg-blue" />
                Demo
              </span>
            </header>

            {/* Animated Verification Card */}
            <div className="relative isolate mt-5 overflow-hidden rounded-[18px] border border-blue/15 bg-ink p-4 text-white sm:p-5">
              {/* Grid Background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                  backgroundImage: `
                    linear-gradient(rgb(255 255 255 / 0.04) 1px, transparent 1px),
                    linear-gradient(90deg, rgb(255 255 255 / 0.04) 1px, transparent 1px)
                  `,
                  backgroundSize: "32px 32px",
                }}
              />

              {/* Batch Number */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-medium text-white/60">
                    Batch number
                  </p>

                  <p className="mt-1 text-sm font-semibold tracking-wide text-white">
                    {DEMO_LOT}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-500 ${
                    verified
                      ? "border-blue/40 bg-blue/15 text-blue"
                      : "border-white/15 bg-white/5 text-white/70"
                  }`}
                >
                  {verified ? "Verified" : "Processing"}
                </span>
              </div>

              {/* Animated Steps */}
              <ol className="mt-5 grid grid-cols-3">
                {steps.map(({ icon: Icon, label }, index) => {
                  const complete = step > index;

                  return (
                    <li
                      key={label}
                      className="relative flex flex-col items-center text-center"
                    >
                      {index < steps.length - 1 && (
                        <span className="absolute left-1/2 top-[18px] h-px w-full overflow-hidden bg-white/10">
                          <span
                            className={`block h-full origin-left bg-blue transition-transform duration-700 ease-out ${
                              complete ? "scale-x-100" : "scale-x-0"
                            }`}
                          />
                        </span>
                      )}

                      <span
                        className={`relative z-10 grid size-9 place-items-center rounded-xl border transition-all duration-500 ${
                          complete
                            ? "border-blue bg-blue text-ink"
                            : "border-white/15 bg-ink text-white/50"
                        }`}
                      >
                        {complete ? (
                          <Check size={17} strokeWidth={2.5} />
                        ) : (
                          <Icon size={17} strokeWidth={1.7} />
                        )}
                      </span>

                      <span
                        className={`mt-2 text-[10px] font-medium transition-colors duration-300 sm:text-xs ${
                          complete ? "text-white" : "text-white/50"
                        }`}
                      >
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ol>

              {/* Purity & Testing Information */}
              <div className="mt-5 flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-3 sm:gap-5 sm:p-4">
                {/* Animated Purity Ring */}
                <div className="relative size-[88px] shrink-0 sm:size-[112px]">
                  <svg
                    viewBox="0 0 112 112"
                    className="h-full w-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      fill="none"
                      stroke="rgb(255 255 255 / 0.08)"
                      strokeWidth="6"
                    />

                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      fill="none"
                      stroke="rgb(var(--blue))"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - purity / 100)}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-lg font-bold tabular-nums sm:text-2xl">
                      {purity.toFixed(1)}
                      <span className="text-xs text-blue">%</span>
                    </span>

                    <span className="mt-0.5 text-[10px] text-white/60">
                      Purity
                    </span>
                  </div>
                </div>

                {/* Record Details */}
                <dl className="min-w-0 flex-1 divide-y divide-white/10 text-[11px] sm:text-xs">
                  {[
                    ["Compound", sample.name],
                    ["Method", sample.method],
                    ["Minimum spec", "99.00%"],
                  ].map(([label, value], index) => (
                    <div
                      key={label}
                      style={{
                        transitionDelay: `${index * 100}ms`,
                      }}
                      className={`flex justify-between gap-2 py-2 transition-all duration-500 ${
                        verified
                          ? "translate-y-0 opacity-100"
                          : "translate-y-2 opacity-50"
                      }`}
                    >
                      <dt className="text-white/60">{label}</dt>
                      <dd className="text-right font-semibold text-white">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Batch Lookup */}
            <form className="mt-5" onSubmit={lookup}>
              <label
                htmlFor="lotInput"
                className="text-sm font-semibold text-ink"
              >
                Find your certificate
              </label>

              <div className="mt-2 flex min-w-0 items-center gap-2 rounded-full border border-ink/15 bg-white p-1.5 transition-colors focus-within:border-blue">
                <Search
                  size={17}
                  strokeWidth={1.8}
                  className="ml-2 shrink-0 text-muted"
                  aria-hidden="true"
                />

                <input
                  ref={inputRef}
                  id="lotInput"
                  name="lot"
                  autoComplete="off"
                  value={lot}
                  onChange={(event) => {
                    clearTimeout(lookupTimer.current);
                    setLot(event.target.value);
                    setMessage(null);
                  }}
                  placeholder="Enter batch number"
                  className="min-w-0 flex-1 bg-transparent py-2 text-xs text-ink outline-none placeholder:text-muted sm:text-sm"
                />

                <button
                  type="submit"
                  disabled={message?.kind === "searching"}
                  className="btn btn-ink shrink-0 !px-4 !py-2"
                >
                  {message?.kind === "searching" ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                      aria-label="Searching"
                    />
                  ) : (
                    "Find COA"
                  )}
                </button>
              </div>

              <div role="status" className="text-xs leading-relaxed">
                {message?.kind === "empty" && (
                  <p className="mt-3 text-red-600">
                    Please enter your batch number.
                  </p>
                )}

                {message?.kind === "searching" && (
                  <p className="mt-3 text-muted">Searching batch records...</p>
                )}

                {message?.kind === "found" && (
                  <div className="mt-3 rounded-xl border border-blue/20 bg-blue/5 p-3">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <ShieldCheck size={16} className="text-blue" />
                      Sample batch found
                    </p>

                    <p className="mt-1 text-muted">
                      {[sample.name, `${sample.purity} purity`, sample.lab].filter(Boolean).join(" · ")}
                    </p>

                    <a
                      href={COA_URL}
                      className="mt-2 inline-block font-semibold text-blue-deep hover:underline"
                    >
                      Browse published COAs
                    </a>
                  </div>
                )}

                {message?.kind === "missing" && (
                  <p className="mt-3 text-muted">
                    Batch <strong className="text-ink">{message.value}</strong>{" "}
                    is not available in this preview.{" "}
                    <a
                      href={COA_URL}
                      className="font-semibold text-blue-deep underline"
                    >
                      Browse all COAs
                    </a>
                    {" or "}
                    <a
                      href={`mailto:support@peaklabpeptides.com?subject=${encodeURIComponent(
                        `COA request ${message.value}`
                      )}`}
                      className="font-semibold text-blue-deep underline"
                    >
                      request a COA.
                    </a>
                  </p>
                )}
              </div>
            </form>
          </article>

          {/* Certificate Showcase */}
          <article className="relative isolate flex min-h-[380px] items-center justify-center overflow-hidden rounded-[24px] border border-blue/10 bg-[linear-gradient(135deg,#e3f1fb_0%,#f1f8fc_55%,#dcecf8_100%)] p-5 sm:min-h-[460px] lg:min-h-full">
            {/* Background Grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10"
              style={{
                backgroundImage: `
                  linear-gradient(rgb(var(--blue) / 0.08) 1px, transparent 1px),
                  linear-gradient(90deg, rgb(var(--blue) / 0.08) 1px, transparent 1px)
                `,
                backgroundSize: "48px 48px",
                maskImage:
                  "radial-gradient(ellipse at center, black, transparent 90%)",
              }}
            />

            {/* Floating Document */}
            <div
              className={`relative ml-[15%] w-[78%] max-w-[340px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                started
                  ? "translate-y-0 rotate-[5deg] opacity-100"
                  : "translate-y-8 rotate-0 opacity-0"
              }`}
            >
              <div className="verification-document rounded-[18px] border border-white bg-white p-4 shadow-[0_24px_60px_rgb(var(--ink)/0.12)] sm:p-6">
                {/* Document Header */}
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/assets/logo.png"
                    alt="Peak Lab Peptides"
                    className="h-8 w-auto object-contain sm:h-10"
                    loading="lazy"
                  />

                  <FileCheck
                    size={23}
                    strokeWidth={1.6}
                    className="text-blue"
                  />
                </div>

                <p className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-muted">
                  Sample certificate of analysis
                </p>

                <h3 className="font-display mt-1 text-xl font-bold text-ink sm:text-2xl">
                  {sample.name}
                </h3>

                <p className="mt-1 text-[11px] text-muted">Batch {DEMO_LOT}</p>

                {/* Certificate Details */}
                <dl className="mt-4 divide-y divide-ink/[0.07] border-y border-ink/[0.07]">
                  {details.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex justify-between gap-2 py-2 text-[11px] sm:text-xs"
                    >
                      <dt className="text-muted">{label}</dt>

                      <dd className="text-right font-semibold text-ink">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Purity Result */}
                <div className="mt-4 rounded-xl border border-blue/10 bg-blue/5 p-3">
                  <div className="flex items-end justify-between">
                    <span className="text-xs font-medium text-muted">
                      Purity result
                    </span>

                    <strong className="font-display text-xl text-blue-deep">
                      {sample.purity}
                    </strong>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue/10">
                    <div
                      className="h-full rounded-full bg-blue transition-[width] duration-[1500ms] ease-out"
                      style={{
                        width: verified ? `${Math.min(100, samplePurity)}%` : "0%",
                      }}
                    />
                  </div>

                  <p className="mt-2 text-[10px] text-muted">
                    Minimum specification: 99.00%
                  </p>
                </div>

                <a
                  href={COA_URL}
                  className="mt-4 flex items-center justify-between text-xs font-semibold text-blue-deep hover:underline"
                >
                  View published COAs
                  <Download size={15} strokeWidth={1.8} />
                </a>
              </div>
            </div>

            {/* Floating Product Vial */}
            <figure
              className={`pointer-events-none absolute bottom-[5%] left-[3%] z-10 h-[65%] w-[36%] transition-all duration-1000 ease-out motion-reduce:transition-none sm:left-[5%] sm:h-[72%] ${
                started
                  ? "translate-y-0 -rotate-[12deg] opacity-100"
                  : "translate-y-10 rotate-0 opacity-0"
              }`}
            >
              <img
                src="/assets/vials/bpc-157-5mg.webp"
                alt="Peak Lab Peptides BPC-157 research vial"
                loading="lazy"
                className="verification-vial h-full w-full object-contain drop-shadow-[15px_20px_16px_rgba(10,16,36,0.22)]"
              />
            </figure>
          </article>
        </div>
      </div>
    </section>
  );
}
