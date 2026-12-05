import React, { useLayoutEffect, useRef } from "react";
import {
  FlaskConical,
  Microscope,
  ShieldCheck,
  FileCheck,
  Truck,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const steps = [
  {
    icon: FlaskConical,
    title: "Precision Synthesis",
    description:
      "Carefully synthesised and securely sealed for laboratory research.",
  },
  {
    icon: Microscope,
    title: "Quality Control",
    description: "Internal quality checks performed on every product batch.",
  },
  {
    icon: ShieldCheck,
    title: "Independent Testing",
    description: "Third-party testing for compound identity and purity.",
  },
  {
    icon: FileCheck,
    title: "Verified Results",
    description:
      "Published laboratory results with complete batch traceability.",
  },
  {
    icon: Truck,
    title: "Fast Fulfillment",
    description: "Same-day dispatch before 6pm ET, Monday to Saturday.",
  },
];

export default function Process() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(sectionRef.current);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      ScrollTrigger.batch(".process-card", {
        start: "top 90%",
        once: true,
        onEnter: (cards) => {
          gsap.fromTo(
            cards,
            {
              y: 25,
              opacity: 0,
            },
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

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="process"
      aria-labelledby="process-heading"
      className="scroll-mt-24 bg-white px-4 py-12 sm:px-6 md:py-20"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <header className="reveal mx-auto mb-8 max-w-2xl text-center md:mb-12">
          <p className="eyebrow text-blue-deep">The Peak Lab Standard</p>

          <h2 id="process-heading" className="h-section mt-3 text-ink">
            Quality at <span className="grad-text">every step.</span>
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            From preparation to delivery, every stage reflects our commitment to
            quality and transparency.
          </p>
        </header>

        {/* Process Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
          {steps.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="process-card group relative isolate flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-ink/10 bg-white p-5 transition-[border-color,box-shadow,background-color] duration-300 hover:border-blue/40 hover:shadow-[0_12px_35px_rgb(var(--blue)/0.08)]"
            >
              {/* Subtle Hover Background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(145deg,rgb(var(--blue)/0.06),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />

              {/* Icon */}
              <div className="grid size-14 place-items-center rounded-2xl border border-blue/15 bg-blue/[0.07] text-blue-deep transition-all duration-300 group-hover:-translate-y-1 group-hover:border-blue group-hover:bg-blue group-hover:text-white motion-reduce:transform-none">
                <Icon size={27} strokeWidth={1.7} aria-hidden="true" />
              </div>

              {/* Content */}
              <h3 className="font-display mt-4 text-base font-bold leading-snug tracking-[-0.025em] text-ink">
                {title}
              </h3>

              <p className="mt-2 text-[13px] leading-[1.75] text-muted">
                {description}
              </p>
            </article>
          ))}
        </div>

        {/* Simple CTA */}
        <div className="mt-7 flex justify-center">
          <a href="#verify" className="btn btn-ink">
            View COAs
          </a>
        </div>
      </div>
    </section>
  );
}
