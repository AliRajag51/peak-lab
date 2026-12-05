import React, { useRef, useState } from "react";
import { heroProducts as products } from "../data/products";
import { useSite } from "../SiteContext";
import { FlaskConical, ShieldCheck, Truck } from "lucide-react";
import ReviewBadge from "./ReviewBadge";

const arrival = {
  front: {
    "--sx": "70%",
    "--sy": "26%",
    "--sa": "14deg",
    "--ss": ".84",
    "--ox": "-10%",
    "--oa": "-1.2deg",
    "--ad": "120ms",
  },
  left: {
    "--sx": "-150%",
    "--sa": "-18deg",
    "--ox": "14%",
    "--oa": "2deg",
    "--ad": "0ms",
  },
  right: {
    "--sx": "150%",
    "--sa": "18deg",
    "--ox": "-14%",
    "--oa": "-2deg",
    "--ad": "60ms",
  },
  hidden: { "--sx": "0", "--sa": "0deg", "--ox": "0", "--oa": "0deg" },
};
export default function Hero() {
  // Hold the entrance animation until the age gate is dismissed.
  const { gateOpen } = useSite();
  const [selected, setSelected] = useState(0);
  const startX = useRef(null);
  const stageRef = useRef(null);
  const go = (index) =>
    setSelected((index + products.length) % products.length);
  const slot = (index) =>
    index === selected
      ? "front"
      : index === (selected + products.length - 1) % products.length
      ? "left"
      : index === (selected + 1) % products.length
      ? "right"
      : "hidden";
  return (
    <section
      className={`hero${gateOpen ? " hero-wait" : ""} relative isolate overflow-hidden -mt-[76px] pt-[76px]`}
      aria-labelledby="hero-h"
    >
      <div className="wrap hero-wrap grid lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] items-center gap-4 lg:gap-8 pt-10 sm:pt-14 lg:pt-8 pb-10 lg:pb-14 lg:min-h-[clamp(620px,calc(100svh-112px),820px)]">
        <div className="hero-copy min-w-0 max-w-[640px]">
          <span className="badge inline-flex items-center gap-2.5 sm:gap-3 rounded-full pl-1.5 pr-4 py-1.5 text-[12.5px] sm:text-[13px] font-semibold text-ink">
            <span className="grid place-items-center h-8 w-8 rounded-full bg-ink shrink-0">
              <svg
                width="18"
                height="12"
                viewBox="0 0 36 24"
                aria-hidden="true"
              >
                <path d="M1 23 L13 7 L17 12 L23 3 L35 23 Z" fill="#fff" />
                <path
                  d="M23 3 L27.4 9.6 L24.6 8.5 L22.3 10.6 L20.4 7.9 Z"
                  fill="rgb(30 155 255)"
                />
              </svg>
            </span>
            Precision. Quality. Reliability.
          </span>

          <h1
            id="hero-h"
            className="font-display mt-4 sm:mt-6 font-bold text-[clamp(2.3rem,9vw,4.4rem)] lg:text-[clamp(2.8rem,4.1vw,4.4rem)] leading-[1.02] tracking-[-0.045em]"
          >
            <span className="block">Research-grade peptides,</span>
            <span className="block grad-text w-fit">third-party tested.</span>
          </h1>

          <div className="mt-5 sm:mt-8 grid grid-cols-2 gap-3 sm:flex sm:gap-4">
            <a href="#shop" className="btn btn-ink hero-cta">
              Shop now
            </a>

            <a href="#tests" className="btn btn-line hero-cta">
              View COAs
            </a>
          </div>

          <ul className="hero-proof mt-6 sm:mt-8" aria-label="Peak Lab standards">
            {[
              { Icon: FlaskConical, label: "99%+ Purity" },
              { Icon: ShieldCheck, label: "USA Lab Verified" },
              { Icon: Truck, label: "Same Day Shipping" },
            ].map(({ Icon, label }) => (
              <li key={label}>
                <span className="hero-proof-icon">
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>

          <ReviewBadge />
        </div>

        <div className="hero-stage-wrap relative min-w-0">
          <div
            className="stage"
            id="stage"
            role="group"
            aria-roledescription="carousel"
            aria-label="Featured compounds — use left and right arrow keys"
            tabIndex="0"
            ref={stageRef}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                go(selected + 1);
                event.preventDefault();
              }
              if (event.key === "ArrowLeft") {
                go(selected - 1);
                event.preventDefault();
              }
            }}
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse") startX.current = event.clientX;
            }}
            onPointerUp={(event) => {
              if (startX.current != null) {
                const dx = event.clientX - startX.current;
                if (Math.abs(dx) > 40) go(selected + (dx < 0 ? 1 : -1));
                startX.current = null;
              }
            }}
            onPointerMove={(event) => {
              if (
                matchMedia("(hover: hover) and (pointer: fine)").matches &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches
              ) {
                const box = stageRef.current.getBoundingClientRect();
                stageRef.current.style.setProperty(
                  "--px",
                  ((event.clientX - box.left) / box.width - 0.5) * 2
                );
                stageRef.current.style.setProperty(
                  "--py",
                  ((event.clientY - box.top) / box.height - 0.5) * 2
                );
              }
            }}
            onPointerLeave={() => {
              stageRef.current?.style.setProperty("--px", 0);
              stageRef.current?.style.setProperty("--py", 0);
            }}
          >
            <div className="stage-disc" aria-hidden="true"></div>
            <div className="stage-contact" aria-hidden="true"></div>
            {products.map((product, index) => (
              <div
                key={product.id}
                className="vial"
                data-id={product.id}
                data-slot={slot(index)}
                onClick={() => {
                  if (slot(index) === "left") go(selected - 1);
                  if (slot(index) === "right") go(selected + 1);
                }}
              >
                <div className="vial-arrive" style={arrival[slot(index)]}>
                  <div
                    className="vial-float"
                    style={{ "--fd": `${-index * 3.1}s` }}
                  >
                    <div className="vial-tilt">
                      <img
                        src={product.vial}
                        alt={`${product.name} vial`}
                        fetchPriority={index === 0 ? "high" : undefined}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div
            className="picker mt-3 hidden sm:flex items-center justify-center gap-2 flex-wrap"
            id="picker"
            role="group"
            aria-label="Choose a compound"
          >
            {products.map((product, index) =>
              product.id === "glp" ? null : (
              <button
                key={product.id}
                type="button"
                className="h-10 px-4 rounded-full border border-ink/15 bg-white text-[13px] font-semibold hover:border-ink/40"
                aria-pressed={index === selected}
                onClick={() => go(index)}
              >
                {product.name}
              </button>
              )
            )}
          </div>
          <p className="mt-3 text-center text-[12px] text-muted hidden sm:block">
            Click a vial, use ← → or swipe to rotate the lineup
          </p>
        </div>
      </div>
    </section>
  );
}
