import React from "react";

export default function FinalCta() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className="bg-white px-3 py-10 sm:px-5"
    >
      <div className="relative isolate mx-auto grid max-w-7xl items-center overflow-hidden rounded-[24px] border border-blue/10 bg-[linear-gradient(115deg,#d5eaf8_0%,#eaf6fc_50%,#d5eaf8_100%)] px-6 py-8 sm:rounded-[28px] sm:px-10 lg:min-h-[440px] lg:grid-cols-[1fr_0.95fr_1fr] lg:gap-5 lg:px-10 lg:py-8">
        {/* Background Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: `
              linear-gradient(rgb(var(--blue) / 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgb(var(--blue) / 0.05) 1px, transparent 1px)
            `,
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse at center, black, transparent 80%)",
          }}
        />

        {/* Heading */}
        <div className="reveal relative z-10 text-center lg:text-left">
          <h2
            id="cta-heading"
            className="font-display text-[clamp(2rem,3.5vw,3.5rem)] font-bold leading-[1.1] tracking-[-0.045em] text-ink"
          >
            We cut costs.
            <br />
            Not corners.
            <br />
            <span className="grad-text">Research with confidence.</span>
          </h2>
        </div>

        {/* Large Center Product */}
        <figure className="relative flex h-[320px] min-w-0 items-center justify-center sm:h-[380px] lg:h-[380px]">
          <div className="relative flex h-[100%] shrink-0 -rotate-[15deg] items-center justify-center sm:h-[108%] lg:h-[118%] lg:-rotate-[18deg]">
            <div className="cta-float h-full" style={{ "--fd": "-2s" }}>
              <img
                src="/assets/BPC 157 Peptide Vial Mockup-vial.png"
                alt="Peak Lab Peptides BPC-157 research vial"
                loading="lazy"
                className="h-full w-auto max-w-none object-contain drop-shadow-[20px_25px_20px_rgba(15,35,55,0.25)]"
              />
            </div>
          </div>
        </figure>

        {/* Description & Actions */}
        <div className="reveal relative z-10 text-center lg:text-left">
          <p className="mx-auto max-w-[38ch] text-[15px] leading-[1.85] text-muted sm:text-base lg:mx-0">
            Discover research-grade peptides with 99%+ purity, independent
            laboratory testing, and competitive pricing without compromising
            quality.
          </p>

          {/* CTA Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
            <a href="#shop" className="btn btn-ink">
              Shop now
            </a>

            <a href="#membership" className="btn btn-line">
              Become a member
            </a>
          </div>

          {/* Shipping Information */}
          <div className="mt-5 flex items-center justify-center gap-2 lg:justify-start">
            <span aria-hidden="true" className="relative flex size-2 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-blue opacity-40" />

              <span className="relative size-2 rounded-full bg-blue" />
            </span>

            <p className="text-xs font-medium leading-relaxed text-muted">
              Free shipping on orders $200+.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
