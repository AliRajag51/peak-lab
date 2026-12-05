import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, Pause, Play } from "lucide-react";
import { useSite } from "../SiteContext";

const vials = [
  "/assets/bpc.png",
  "/assets/ghk.png",
  "/assets/MOTS-C Peptide Vial Label Mockup-vial.png",
  "/assets/glp.png",
];

const columns = Array.from({ length: 3 }, (_, index) => [
  ...vials.slice(index),
  ...vials.slice(0, index),
]);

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
          href="https://peaklabpeptides.com/terms-of-use/"
          className="font-semibold text-blue-deep underline underline-offset-2"
        >
          Terms
        </a>{" "}
        and{" "}
        <a
          href="https://peaklabpeptides.com/disclaimer/"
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
  const { gateOpen, setGateOpen } = useSite();

  const [checks, setChecks] = useState(() => requirements.map(() => false));

  const [remember, setRemember] = useState(true);
  const [paused, setPaused] = useState(false);

  const gateRef = useRef(null);
  const canEnter = checks.every(Boolean);

  // Focus management and background interaction
  useEffect(() => {
    if (!gateOpen || !gateRef.current) return;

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
  }, [gateOpen]);

  // Update required checkbox
  const updateCheck = (index, checked) => {
    setChecks((previous) =>
      previous.map((value, i) => (i === index ? checked : value))
    );
  };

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
        <div className="vrain" aria-hidden="true">
          {columns.map((images, columnIndex) => (
            <div className="vrain-col" key={columnIndex}>
              <div className="vrain-track">
                {[0, 1].map((stripIndex) => (
                  <div className="vrain-strip" key={stripIndex}>
                    {images.map((src) => (
                      <img
                        key={src}
                        src={src}
                        alt=""
                        decoding="async"
                        draggable={false}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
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
            className="h-[52px] w-auto object-contain"
          />
        </a>

        {/* Heading */}
        <h2 id="gate-h" className="mt-4">
          Before you enter <span className="grad-text">Peak Lab.</span>
        </h2>

        <p className="mt-3 max-w-[45ch] text-sm leading-relaxed text-muted sm:text-[15px]">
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
          <div className="mt-5 grid grid-cols-2 gap-3">
            <a
              href="https://www.google.com/"
              className="btn btn-line"
              rel="noopener noreferrer"
            >
              Exit
            </a>

            <button
              type="submit"
              id="gateBtn"
              disabled={!canEnter}
              className="btn btn-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enter Peak Lab
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
