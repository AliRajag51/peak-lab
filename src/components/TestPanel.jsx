import React, { useEffect, useRef, useState } from "react";
import { Activity, Fingerprint, Waves, Dna, Atom } from "lucide-react";

// Five tests arranged as a pentagon around the logo (positions in % of stage).
const TESTS = [
  { Glyph: Activity, title: "Peptide purity", value: "HPLC", x: 50, y: 4 },
  { Glyph: Fingerprint, title: "Identity", value: "Mass spectrometry", x: 84, y: 37 },
  { Glyph: Waves, title: "Endotoxin", value: "LAL screen", x: 71, y: 90 },
  { Glyph: Dna, title: "Sterility", value: "Sterility screen", x: 29, y: 90 },
  { Glyph: Atom, title: "Heavy metals", value: "ICP-MS", x: 16, y: 37 },
];

// Wires run from the centre most of the way to each node (viewBox 1000 x 880).
const WIRES = TESTS.map((test) => ({
  key: test.title,
  x: (500 + (test.x * 10 - 500) * 0.8).toFixed(1),
  y: (440 + (test.y * 8.8 - 440) * 0.8).toFixed(1),
}));

const delay = (index, from) => ({
  animationDelay: `${(from + index * 0.12).toFixed(2)}s`,
});

export default function TestPanel() {
  const stageRef = useRef(null);
  const [inView, setInView] = useState(false);

  // Play the diagram once, when it scrolls into view.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="tests"
      aria-labelledby="tests-heading"
      className="tests relative isolate scroll-mt-24 overflow-clip px-4 py-10 sm:px-6 md:py-14"
    >
      <div className="tests-layout mx-auto max-w-7xl">
      <header className="reveal tests-head mx-auto flex max-w-[960px] flex-col items-center gap-3 text-center">
        <p className="eyebrow text-blue-deep">Full QC panel</p>
        <h2 id="tests-heading" className="h-section text-ink">
          Five tests stand behind <span className="grad-text">every batch.</span>
        </h2>
        <p className="max-w-[58ch] text-sm leading-relaxed text-muted sm:text-base">
          Each Peak Lab batch goes through five analytical checks, all tied to
          one lot-linked certificate you can look up.
        </p>
      </header>

      <div
        ref={stageRef}
        role="list"
        aria-label="Five tests in the Peak Lab QC panel"
        className={`tests-stage relative mx-auto w-full${
          inView ? " in" : ""
        }`}
      >
        <span aria-hidden="true" className="tests-orbit tests-orbit-outer" />
        <span aria-hidden="true" className="tests-orbit tests-orbit-inner" />

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 1000 880"
        >
          {WIRES.map((wire, index) => (
            <line
              key={`wire-${wire.key}`}
              className="tests-line"
              x1="500"
              y1="440"
              x2={wire.x}
              y2={wire.y}
              stroke="rgb(30 155 255)"
              strokeWidth="1"
              opacity="0.35"
              style={delay(index, 0.15)}
            />
          ))}
          {WIRES.map((wire, index) => (
            <line
              key={`flow-${wire.key}`}
              className="tests-flow"
              x1="500"
              y1="440"
              x2={wire.x}
              y2={wire.y}
              stroke="rgb(30 155 255)"
              strokeWidth="2"
              strokeLinecap="round"
              style={delay(index, 0.9)}
            />
          ))}
        </svg>

        {/* Centre: Peak Lab logo */}
        <div className="tests-core">
          <span aria-hidden="true" className="tests-core-glow" />
          <div className="tests-plate">
            <img
              src="/assets/logo.png"
              alt="Peak Lab Peptides"
              className="tests-logo"
              loading="lazy"
            />
          </div>
          <span className="tests-core-label">5X QC panel</span>
        </div>

        {TESTS.map(({ Glyph, title, value, x, y }, index) => (
          <div
            key={title}
            role="listitem"
            className="tests-node"
            style={{ ...delay(index, 0.35), left: `${x}%`, top: `${y}%` }}
          >
            <div className="tests-node-visual">
              <Glyph aria-hidden="true" className="tests-node-icon" strokeWidth={1.6} />
              <span aria-hidden="true" className="tests-seal">
                <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4 4 10-10" />
                </svg>
              </span>
            </div>
            <div className="tests-node-copy">
              <span className="tests-node-title">{title}</span>
              <span className="tests-node-method">{value}</span>
            </div>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}
