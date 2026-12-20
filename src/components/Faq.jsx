import React, { useState } from "react";
import { Plus, Mail, MessageCircle } from "lucide-react";
import { HELP_CENTRE } from "../data/helpCentre";
import { Answer } from "../screens/FaqPage";

// The client's "Most asked questions", the same as on the FAQ page.
const faqs = HELP_CENTRE[0].items;

export default function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 px-4 py-10"
    >
      <div className="mx-auto max-w-3xl">
        {/* Section Heading */}
        <header className="reveal mb-8 text-center sm:mb-10">
     
          <h2 id="faq-heading" className="h-section mt-3 text-ink">
            Frequently asked <span className="grad-text">questions.</span>
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Everything you need to know before placing your order.
          </p>
        </header>

        {/* FAQ Accordion */}
        <div id="faqs" className="space-y-2.5">
          {faqs.map((item, index) => {
            const question = item.q;
            const isOpen = open === index;

            return (
              <article
                key={question}
                className={`overflow-hidden rounded-2xl border transition-all duration-300 ease-out ${
                  isOpen
                    ? "border-blue/30 bg-blue/[0.025] shadow-[0_4px_18px_rgb(var(--blue)/0.05)]"
                    : "border-ink/10 bg-white hover:border-blue/30 hover:bg-blue/[0.015]"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={`fq${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`fa${index}`}
                    onClick={() =>
                      setOpen((current) => (current === index ? -1 : index))
                    }
                    className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-6 sm:py-4"
                  >
                    <span
                      className={`text-[15px] font-semibold leading-snug transition-colors duration-300 sm:text-base ${
                        isOpen
                          ? "text-blue-deep"
                          : "text-ink group-hover:text-blue-deep"
                      }`}
                    >
                      {question}
                    </span>

                    {/* Animated Toggle */}
                    <span
                      aria-hidden="true"
                      className={`grid size-8 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                        isOpen
                          ? "border-blue bg-blue text-white"
                          : "border-ink/10 bg-ground text-ink group-hover:border-blue/30 group-hover:text-blue"
                      }`}
                    >
                      <Plus
                        size={17}
                        strokeWidth={1.8}
                        className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${
                          isOpen ? "rotate-45" : "rotate-0"
                        }`}
                      />
                    </span>
                  </button>
                </h3>

                {/* Smooth Height Animation */}
                <div
                  id={`fa${index}`}
                  role="region"
                  aria-labelledby={`fq${index}`}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="px-4 pr-10 text-sm sm:px-6 sm:pr-16">
                      <Answer item={item} />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Support */}
        <div className="mt-8 text-center sm:mt-10">
          <h3 className="font-display text-lg font-semibold text-ink">
            Still have questions?
          </h3>

          <p className="mt-1.5 text-sm text-muted">
            Text or call 605-524-2800, or{" "}
            <a href="/faq" className="text-link">see every answer</a>.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <a href="sms:6055242800" className="btn btn-ink">
              <MessageCircle size={15} strokeWidth={1.8} />
              Text us
            </a>

            <a
              href="mailto:support@peaklabpeptides.com"
              className="btn btn-line"
            >
              <Mail size={15} strokeWidth={1.8} />
              Email support
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
