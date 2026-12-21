import React, { useEffect, useState } from "react";
import { Phone, ShoppingBag, Menu, User, X } from "lucide-react";
import { useSite } from "../SiteContext";
import HeaderSearch from "./HeaderSearch";
import { kitSaving } from "../data/products";

const navigation = [
  { label: "Shop", href: "/shop" },
  // The highest WooCommerce sale percentage among the 10-vial kits (read at render).
  { label: () => (kitSaving > 0 ? `Bulk - up to ${kitSaving}% off` : "Bulk kits"), href: "/#bulk" },
  { label: "Peak Lab Standard", href: "/peak-lab-standard" },
  { label: "COAs", href: "/coa" },
  { label: "Membership", href: "/membership" },
  { label: "FAQ", href: "/faq" },
];

export default function Header() {
  const { count, setDrawerOpen, setMenuOpen, menuOpen } = useSite();

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;

    const update = () => {
      const y = window.scrollY;
      const range = document.documentElement.scrollHeight - window.innerHeight;

      const progress = document.getElementById("progress");

      if (progress) {
        progress.style.transform = `scaleX(${range > 0 ? y / range : 0})`;
      }

      setScrolled(y > 20);

      if (y > 420 && y > last + 4) {
        setHidden(true);
      } else if (y < last - 4 || y < 420) {
        setHidden(false);
      }

      last = y;
      frame = 0;
    };

    const scroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", scroll, { passive: true });
    update();

    return () => {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      id="siteHeader"
      className={`site-header${scrolled ? " is-scrolled" : ""}${
        hidden && !menuOpen ? " is-hidden" : ""
      }`}
    >
      <div className="wrap relative">
        <div className="header-pill grid h-[64px] grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-full px-2 sm:px-2.5 lg:flex lg:justify-between lg:pl-5">
          {/* Mobile Menu */}
          <button
            type="button"
            id="menuBtn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="grid size-10 justify-self-start place-items-center rounded-full border border-ink/10 bg-white text-ink transition-all duration-300 hover:border-blue/30 hover:bg-blue/10 hover:text-blue-deep active:scale-95 sm:size-11 lg:hidden"
          >
            {menuOpen ? (
              <X size={21} strokeWidth={1.8} />
            ) : (
              <Menu size={21} strokeWidth={1.8} />
            )}
          </button>

          {/* Logo */}
          <a
            href="/"
            aria-label="Peak Lab Peptides home"
            className="flex min-h-[44px] shrink-0 items-center justify-self-center"
          >
            <img
              src="/assets/logo.png"
              alt="Peak Lab Peptides"
              width="104"
              height="55"
              className="h-[48px] w-auto object-contain sm:h-[52px]"
            />
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {navigation.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-semibold text-ink transition-colors duration-300 hover:bg-blue/[0.08] hover:text-blue-deep"
              >
                {typeof label === "function" ? label() : label}
              </a>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex shrink-0 items-center justify-self-end gap-2">
            <HeaderSearch />

            {/* Phone */}
            <a
              href="tel:6055242800"
              aria-label="Call Peak Lab Peptides"
              className="group hidden items-center gap-2 rounded-full border border-blue/20 bg-blue/[0.04] px-3.5 py-2.5 text-[13px] font-semibold text-ink transition-all duration-300 hover:border-blue/40 hover:bg-blue/10 hover:text-blue-deep xl:inline-flex"
            >
              <Phone
                size={16}
                strokeWidth={1.8}
                className="shrink-0 text-blue-deep transition-transform duration-300 group-hover:-rotate-12"
                aria-hidden="true"
              />

              <span className="tnum whitespace-nowrap">605-524-2800</span>
            </a>

            {/* Account */}
            <a
              href="/account"
              aria-label="Your account"
              className="hidden size-11 place-items-center rounded-full border border-ink/10 bg-white text-ink transition-colors duration-300 hover:border-blue/30 hover:bg-blue/10 hover:text-blue-deep sm:grid"
            >
              <User size={19} strokeWidth={1.8} aria-hidden="true" />
            </a>

            {/* Cart */}
            <button
              type="button"
              id="cartBtn"
              aria-label={`Open cart, ${count} items`}
              onClick={() => setDrawerOpen(true)}
              className="group relative grid size-10 place-items-center rounded-full border border-blue bg-[linear-gradient(135deg,rgb(var(--blue)),rgb(var(--blue-deep)))] text-white transition-all duration-300 hover:shadow-[0_4px_16px_rgb(var(--blue)/0.25)] active:scale-95 sm:size-11"
            >
              <ShoppingBag
                size={19}
                strokeWidth={1.8}
                className="transition-transform duration-300 group-hover:scale-110"
                aria-hidden="true"
              />

              <span
                id="cartCount"
                className="cart-count tnum absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-ink px-1 text-[10px] font-bold text-white"
              >
                {count}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
