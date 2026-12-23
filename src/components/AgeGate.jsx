import React, { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, Pause, Play } from "lucide-react";
import { useSite } from "../SiteContext";

// Cut-outs of the approved vial renders.
const VIAL_SOURCES = [
  "/assets/vials/bpc-157-5mg.webp",
  "/assets/vials/ghk-cu-50mg.webp",
  "/assets/vials/glp-3-5mg.webp",
];

// EMC Peptides gate motion, scaled to the half-width panel: each vial rises
// on its own sway angle, speed and bob rhythm, popping in once all have loaded.
const VIAL_LAYOUT = [
  { left: 8, size: 1.0, opacity: 0.92, duration: 28, delay: -2, drift: 9, tilt: 14, bob: "slow" },
  { left: 19, size: 0.9, opacity: 0.9, duration: 26, delay: -16, drift: 8, tilt: -10, bob: "delayed" },
  { left: 30, size: 1.0, opacity: 0.94, duration: 34, delay: -8, drift: 9, tilt: 9, bob: "base" },
  { left: 41, size: 1.1, opacity: 0.95, duration: 38, delay: -22, drift: 8, tilt: 6, bob: "delayed" },
  { left: 52, size: 0.95, opacity: 0.9, duration: 30, delay: -12, drift: 9, tilt: -13, bob: "slow" },
  { left: 63, size: 1.0, opacity: 0.92, duration: 32, delay: -26, drift: 8, tilt: 10, bob: "base" },
  { left: 73, size: 0.9, opacity: 0.86, duration: 30, delay: -19, drift: 8, tilt: -12, bob: "delayed" },
  { left: 83, size: 0.95, opacity: 0.88, duration: 36, delay: -5, drift: 9, tilt: 11, bob: "slow" },
  { left: 92, size: 0.9, opacity: 0.86, duration: 33, delay: -14, drift: 8, tilt: -11, bob: "base" },
];

const FLOATING_VIALS = VIAL_LAYOUT.map((layout, index) => ({
  src: VIAL_SOURCES[index % VIAL_SOURCES.length],
  bob: layout.bob,
  style: {
    left: `${layout.left}%`,
    "--vial-width": `calc(clamp(80px, 8vw, 124px) * ${layout.size})`,
    "--vial-duration": `${layout.duration}s`,
    "--vial-delay": `${layout.delay}s`,
    "--vial-opacity": 1,
    "--vial-drift": `${layout.drift}px`,
    "--vial-drift-negative": `${-layout.drift}px`,
    "--vial-tilt": `${layout.tilt}deg`,
    "--vial-tilt-negative": `${-layout.tilt}deg`,
    "--vial-pop-delay": `${index * 45}ms`,
    "--vial-rest-y": `${Math.round((-layout.delay / layout.duration) * 160)}cqh`,
    "--vial-rest-tilt": `${layout.tilt / 2}deg`,
  },
}));

const requirements = [
  {
    id: "age-confirmation",
    content: "I confirm I am 21 years of age or older.",
  },
  {
    id: "research-confirmation",
    content: (
      <>
        I confirm I am a qualified researcher purchasing for in vitro or
        laboratory research only, not for human or veterinary use, and I agree
        to the{" "}
        <a
          href="/terms"
          target="_blank"
          className="font-semibold text-blue-deep underline underline-offset-2"
        >
          Terms
        </a>{" "}
        and{" "}
        <a
          href="/disclaimer"
          target="_blank"
          className="font-semibold text-blue-deep underline underline-offset-2"
        >
          Disclaimer
        </a>
        .
      </>
    ),
  },
];

export default function AgeGate() {
  const { gateOpen, gateKnown, setGateOpen } = useSite();

  const [checks, setChecks] = useState(() => requirements.map(() => false));

  const [remember, setRemember] = useState(true);
  const [paused, setPaused] = useState(false);

  const gateRef = useRef(null);
  const canEnter = checks.every(Boolean);

  // Hold the vials back until every image has loaded, then pop them in.
  const loadedVialsRef = useRef(new Set());
  const [vialsReady, setVialsReady] = useState(false);
  const markVialLoaded = useCallback((index) => {
    loadedVialsRef.current.add(index);
    if (loadedVialsRef.current.size === FLOATING_VIALS.length) {
      setVialsReady(true);
    }
  }, []);

  // The gate is on the page before React starts: keep what was ticked and loaded by then.
  useEffect(() => {
    const gate = gateRef.current;
    const ticked = [...gate.querySelectorAll(".gate-req")].map((box) => box.checked);
    if (ticked.some(Boolean)) setChecks(ticked);
    setRemember(gate.querySelector("#gateRemember").checked);
    gate.querySelectorAll(".vfloat-img").forEach((image, index) => {
      if (image.complete) markVialLoaded(index);
    });
  }, [markVialLoaded]);

  // Focus management and background interaction
  useEffect(() => {
    if (!gateOpen || !gateKnown || !gateRef.current) return;

    const gate = gateRef.current;
    const previousFocus = document.activeElement;
    const root = document.getElementById("root");

    const behind = Array.from(root?.children || [])
      .filter((element) => !element.contains(gate))
      .map((element) => ({
        element,
        wasInert: element.inert,
      }));

    behind.forEach(({ element }) => {
      element.inert = true;
    });

    gate.querySelector(".gate-req")?.focus({
      preventScroll: true,
    });

    const trap = (event) => {
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        gate.querySelectorAll(
          "a[href], button:not([disabled]), input:not([disabled])"
        )
      ).filter((element) => element.getClientRects().length);

      const first = focusable[0];
      const last = focusable.at(-1);

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", trap);

    return () => {
      document.removeEventListener("keydown", trap);

      behind.forEach(({ element, wasInert }) => {
        element.inert = wasInert;
      });

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [gateOpen, gateKnown]);

  // Update required checkbox
  const updateCheck = (index, checked) => {
    setChecks((previous) =>
      previous.map((value, i) => (i === index ? checked : value))
    );
  };

  // WordPress's own 21+ pop-up ("Age + Researcher verification" snippet) is skipped when its cookie says the visitor
  // already confirmed. Set on the whole peaklabpeptides.com domain, so a shopper who passed this gate is not asked
  // again on the WordPress checkout (as on StrikePoint).
  const shareWithCheckout = () => {
    if (!/(^|\.)peaklabpeptides\.com$/.test(location.hostname)) return;
    document.cookie = `pl_age_verified=true; max-age=${365 * 86400}; path=/; domain=.peaklabpeptides.com; SameSite=Lax; Secure`;
  };
  useEffect(() => {
    if (!gateOpen) shareWithCheckout();
  }, [gateOpen]);

  // Enter website
  const enter = (event) => {
    event.preventDefault();

    if (!canEnter) return;

    try {
      const storage = remember ? localStorage : sessionStorage;

      storage.setItem("peak-age-ok", "1");
    } catch {
      // Allow entry if browser storage is unavailable.
    }

    setGateOpen(false);
  };

  return (
    <div
      ref={gateRef}
      id="gate"
      role="dialog"
      aria-modal={gateOpen ? true : undefined}
      aria-labelledby="gate-h"
      aria-hidden={!gateOpen}
      inert={!gateOpen}
      data-paused={paused}
      className={`gate${gateOpen ? "" : " off"}`}
    >
      {/* Animated Product Background */}
      <div className="gate-visual">
        <div className="vfloat" aria-hidden="true">
          {FLOATING_VIALS.map((vial, index) => (
            <span className="vfloat-vial" style={vial.style} key={index}>
              <span
                className={`vfloat-reveal${vialsReady ? " is-ready" : ""}`}
              >
                <img
                  src={vial.src}
                  alt=""
                  className={`vfloat-img vfloat-bob-${vial.bob}`}
                  draggable={false}
                  onLoad={() => markVialLoaded(index)}
                  onError={() => markVialLoaded(index)}
                />
              </span>
            </span>
          ))}
        </div>

        {/* Visual Copy */}
        <div className="gate-visual-copy">
          <p className="gate-visual-title">
            Precision. Quality.
            <br />
            Reliability.
          </p>

          <span>For laboratory research use only.</span>
        </div>
      </div>

      {/* Animation Control */}
      <button
        type="button"
        id="gateMotion"
        className="gate-motion"
        aria-label={paused ? "Resume vial animation" : "Pause vial animation"}
        onClick={() => setPaused((previous) => !previous)}
      >
        {paused ? (
          <Play size={15} strokeWidth={1.8} aria-hidden="true" />
        ) : (
          <Pause size={15} strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>

      {/* Verification Card */}
      <section className="gate-card">
        {/* Logo */}
        <a
          href="#top"
          aria-label="Peak Lab Peptides home"
          className="inline-flex items-center"
        >
          <img
            src="/assets/logo.png"
            alt="Peak Lab Peptides"
            width="104"
            height="55"
            className="gate-logo h-[60px] w-auto object-contain lg:h-[84px]"
          />
        </a>

        {/* Heading */}
        <h2 id="gate-h" className="mt-4">
          Before you enter <span className="grad-text">Peak Lab.</span>
        </h2>

        <p className="gate-intro mt-3 max-w-[45ch] text-sm leading-relaxed text-muted sm:text-[15px]">
          Peak Lab Peptides supplies research-grade compounds for in vitro and
          laboratory research only. Please confirm the following to continue.
        </p>

        {/* Verification Form */}
        <form id="gateForm" className="mt-5" onSubmit={enter} noValidate>
          {/* Required Checkboxes */}
          <div className="space-y-2.5">
            {requirements.map(({ id, content }, index) => (
              <label
                key={id}
                htmlFor={id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border !px-4 !py-3.5 transition-colors duration-300 ${
                  checks[index]
                    ? "border-blue/30 bg-blue/5"
                    : "border-ink/10 bg-white hover:border-blue/25"
                }`}
              >
                <input
                  id={id}
                  type="checkbox"
                  required
                  checked={checks[index]}
                  className="check gate-req mt-0.5 !h-5 !w-5 shrink-0 accent-blue"
                  onChange={(event) => updateCheck(index, event.target.checked)}
                />

                <span className="text-[13px] leading-relaxed text-ink">
                  {content}
                </span>
              </label>
            ))}
          </div>

          {/* Remember Device */}
          <label
            htmlFor="gateRemember"
            className="gate-check mt-3 cursor-pointer text-muted !text-[13px]"
          >
            <input
              id="gateRemember"
              type="checkbox"
              className="check mt-0.5 shrink-0 accent-blue"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            Remember me on this device
          </label>

          {/* Action Buttons */}
          <div className="gate-actions mt-5 grid grid-cols-2 gap-3">
            <button
              type="submit"
              id="gateBtn"
              disabled={!canEnter}
              className="btn btn-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enter Peak Lab
            </button>

            <a
              href="https://www.google.com/"
              className="btn btn-line"
              rel="noopener noreferrer"
            >
              Exit
            </a>
          </div>
        </form>
      </section>
    </div>
  );
}
