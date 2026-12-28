import React, { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  FlaskConical,
  ShieldCheck,
  Truck,
  ArrowUp,
} from "lucide-react";
import { RiInstagramLine, RiFacebookFill } from "@remixicon/react";
import ClaimCard from "./ClaimCard";

const footerLinks = [
  {
    title: "Explore",
    links: [
      ["Shop all", "/shop"],
      ["Deals", "/deals"],
      ["Compare peptides", "/compare"],
      ["View COAs", "/coa"],
      ["Verify a batch", "/verify"],
      ["Membership", "/membership"],
      ["Rewards", "/rewards"],
      ["Wholesale", "/wholesale"],
      ["Reviews", "/reviews"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About us", "/about"],
      ["Peak Lab Standard", "/peak-lab-standard"],
      ["Quality & testing", "/quality"],
      ["Purity guarantee", "/guarantee"],
      ["Affiliates", "/affiliates"],
      ["Contact us", "/contact"],
      ["My account", "/account"],
    ],
  },
  {
    title: "Support",
    links: [
      ["FAQ", "/faq"],
      ["Track order", "/track-order"],
      ["Shipping information", "/shipping"],
      ["Refund policy", "/refunds"],
      ["Terms and conditions", "/terms"],
      ["Privacy policy", "/privacy"],
      ["Disclaimer", "/disclaimer"],
    ],
  },
];

const features = [
  {
    icon: FlaskConical,
    text: "Research Focused",
  },
  {
    icon: ShieldCheck,
    text: "Quality Documentation",
  },
  {
    icon: Truck,
    text: "Fast Nationwide Shipping",
  },
];

const socials = [
  {
    icon: RiInstagramLine,
    label: "Instagram",
    href: "https://www.instagram.com/peaklabresearch/",
  },
  {
    icon: RiFacebookFill,
    label: "Facebook",
    href: "https://www.facebook.com/peaklabpeptides/",
  },
];

// Only administrators see this link, and the claim button in place of the newsletter box, for now (owner, 24 Dec 2026). The link goes by a cookie the account page sets;
// /shipping-claims itself asks WordPress again (src/app/shipping-claims/route.js).
const STAFF_LINK = ["Shipping claims", "/shipping-claims"];
const isStaff = () => document.cookie.split("; ").includes("pl_staff=1");

export default function Footer() {
  const [email, setEmail] = useState("");
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    const look = () => setStaff(isStaff());
    look();
    window.addEventListener("peak:account", look);
    return () => window.removeEventListener("peak:account", look);
  }, []);

  return (
    <footer className="bg-white px-3 pt-12 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[24px] border border-blue/10 bg-[linear-gradient(125deg,#f5fafc_0%,#e5f2fa_35%,#f4f9fc_65%,#f1f4fa_100%)] sm:rounded-[32px]">
        {/* Visible Grid Box Pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: `
            linear-gradient(rgb(var(--blue) / 0.09) 1px, transparent 1px),
            linear-gradient(90deg, rgb(var(--blue) / 0.09) 1px, transparent 1px)
          `,
            backgroundSize: "64px 64px",
            maskImage:
              "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.7) 35%, transparent 85%)",
          }}
        />

        {/* Soft Background Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_45%_0%,rgb(var(--blue)/0.10),transparent_65%)]"
        />

        {/* Footer Container */}
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          {/* Newsletter */}
          <section
            aria-labelledby="footer-newsletter"
            className="grid items-center gap-6 py-10 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:py-16"
          >
            <h2
              id="footer-newsletter"
              className="font-display text-[clamp(1.85rem,3.5vw,3.3rem)] font-bold leading-[1.1] tracking-[-0.045em] text-ink"
            >
              Ready to elevate your
              <span className="block text-blue">research standards?</span>
            </h2>

            {staff ? (
              <ClaimCard />
            ) : (
              <div className="w-full lg:ml-auto lg:max-w-[440px]">
                <form
                  className="flex min-w-0 items-center gap-2 rounded-2xl border border-ink/10 bg-white p-1.5 shadow-[0_4px_20px_rgb(var(--ink)/0.03)]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    // Connect newsletter service here.
                  }}
                >
                  <label htmlFor="footerEmail" className="sr-only">
                    Email address
                  </label>

                  <Mail
                    size={17}
                    strokeWidth={1.7}
                    className="ml-2 shrink-0 text-muted"
                    aria-hidden="true"
                  />

                  <input
                    id="footerEmail"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Enter your email address"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent py-2 text-xs text-ink outline-none placeholder:text-muted/70 sm:text-sm"
                  />

                  <button
                    type="submit"
                    className="btn btn-ink shrink-0 !px-4 !py-2.5"
                  >
                    Subscribe
                  </button>
                </form>

                <p className="mt-2 px-1 text-[13px] leading-relaxed text-ink/75">
                  Join our newsletter for research updates and exclusive offers.
                </p>
              </div>
            )}
          </section>

          {/* Main Footer */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-[1.45fr_1fr_1fr_1fr] lg:gap-10">
            {/* Brand Information */}
            <div className="col-span-2 sm:col-span-3 lg:col-span-1">
              <a
                href="/"
                aria-label="Peak Lab Peptides homepage"
                className="inline-flex"
              >
                <img
                  src="/assets/logo.png"
                  alt="Peak Lab Peptides"
                  width="140"
                  height="64"
                  className="h-[58px] w-auto object-contain"
                />
              </a>

              <p className="mt-4 max-w-[320px] text-[15px] leading-relaxed text-ink/80">
                Precision-driven compounds for laboratory research. Committed to
                quality, transparency, and independent verification.
              </p>

              {/* Contact Information */}
              <ul className="mt-5 space-y-3 text-[14.5px] font-medium text-ink/85">
                <li>
                  <a
                    href="tel:6055242800"
                    className="inline-flex items-center gap-2 transition-colors hover:text-blue"
                  >
                    <Phone
                      size={14}
                      strokeWidth={1.7}
                      className="shrink-0 text-blue"
                      aria-hidden="true"
                    />
                    605-524-2800
                  </a>
                </li>

                <li>
                  <a
                    href="mailto:support@peaklabpeptides.com"
                    className="flex items-center gap-2 transition-colors hover:text-blue"
                  >
                    <Mail
                      size={14}
                      strokeWidth={1.7}
                      className="shrink-0 text-blue"
                      aria-hidden="true"
                    />

                    <span className="break-all">
                      support@peaklabpeptides.com
                    </span>
                  </a>
                </li>

                <li className="flex items-center gap-2">
                  <MapPin
                    size={14}
                    strokeWidth={1.7}
                    className="shrink-0 text-blue"
                    aria-hidden="true"
                  />
                  519 W 22nd St #100, Sioux Falls, SD 57105
                </li>
              </ul>

              {/* Remix Social Icons */}
              <div className="mt-5 flex items-center gap-2">
                {socials.map(({ icon: Icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid size-9 place-items-center rounded-full border border-ink/10 bg-white/80 text-ink/70 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue hover:bg-blue hover:text-white"
                  >
                    <Icon size={17} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Navigation Columns */}
            {footerLinks.map(({ title, links }) => (
              <nav key={title} aria-label={title}>
                <h3 className="text-[15px] font-bold tracking-[0.1em] text-ink sm:text-[17px]">
                  {title}
                </h3>

                <ul className="mt-5 space-y-3.5">
                  {links.map(([label, href]) => (
                    <li key={label}>
                      <a
                        href={href}
                        className="inline-block text-[15px] font-medium text-ink/90 transition-all duration-200 hover:translate-x-1 hover:text-blue"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                  {staff && title === "Support" && (
                    <li>
                      <a
                        href={STAFF_LINK[1]}
                        className="inline-block text-[15px] font-medium text-ink/90 transition-all duration-200 hover:translate-x-1 hover:text-blue"
                      >
                        {STAFF_LINK[0]}
                      </a>{" "}
                      <span className="whitespace-nowrap text-[12px] font-semibold text-muted">Admin only</span>
                    </li>
                  )}
                </ul>
              </nav>
            ))}
          </div>

          {/* Information Bar */}
          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-ink/[0.06] bg-white/65 px-4 py-3 backdrop-blur-sm sm:mt-12 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {features.map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-2 text-[13px] font-semibold text-ink/85 sm:text-sm"
                >
                  <Icon
                    size={16}
                    strokeWidth={1.7}
                    className="shrink-0 text-blue"
                    aria-hidden="true"
                  />

                  {text}
                </div>
              ))}
            </div>

            {/* Back to Top */}
            <button
              type="button"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                  ).matches
                    ? "auto"
                    : "smooth",
                })
              }
              className="group ml-auto inline-flex shrink-0 items-center gap-2.5 text-sm font-semibold text-ink/85 transition-colors hover:text-blue"
            >
              Back to top
              <span className="grid size-8 place-items-center rounded-full border border-ink/10 bg-white transition-all duration-300 group-hover:border-blue group-hover:bg-blue group-hover:text-white">
                <ArrowUp size={15} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Legal Disclaimer */}
          <p className="mt-5 text-[12.5px] leading-relaxed text-ink/70">
            All products are for research and development use only. Not for
            human consumption. These statements have not been evaluated by the
            FDA, and products are not intended to diagnose, treat, cure or
            prevent any disease. Peak Lab Peptides LLC is a chemical supplier,
            not a 503A compounding pharmacy or 503B outsourcing facility.
            Products are sold for research, laboratory or analytical purposes
            only.
          </p>

          {/* Copyright */}
          <div className="mt-5 flex flex-col justify-between gap-2 border-t border-ink/[0.06] pb-6 pt-4 text-[12.5px] text-ink/70 sm:flex-row sm:items-center">
            {/* the server's year and the visitor's can differ around New Year */}
            <span suppressHydrationWarning>
              © {new Date().getFullYear()} Peak Lab Peptides. All rights
              reserved.
            </span>

            <span>Products intended for laboratory research use only.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
