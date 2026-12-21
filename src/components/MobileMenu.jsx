import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  CircleHelp,
  FlaskConical,
  Handshake,
  Mail,
  Phone,
  Truck,
  UserRound,
} from 'lucide-react';
import { useSite } from '../SiteContext';
import { kitSaving } from '../data/products';

// The main pages get big rows; the help and account pages sit in a compact grid.
const MAIN = [
  { href: '/shop', label: 'Shop', note: 'Every vial, atomizer and kit' },
  { href: '/membership', label: 'Membership', note: '20% off every order' },
  { href: '/coa', label: 'COAs', note: 'Lot-specific lab results' },
  { href: '/peak-lab-standard', label: 'Peak Lab Standard', note: 'How we test every batch' },
];

const MORE = [
  { href: '/faq', label: 'FAQ', Icon: CircleHelp },
  { href: '/track-order', label: 'Track order', Icon: Truck },
  { href: '/affiliates', label: 'Affiliates', Icon: Handshake },
  { href: '/account', label: 'Account', Icon: UserRound },
];

export default function MobileMenu() {
  const { menuOpen, setMenuOpen } = useSite();
  const closeOnLink = (event) => {
    if (event.target.closest('a')) setMenuOpen(false);
  };

  return (
    <div className={`mmenu flex flex-col lg:hidden${menuOpen ? ' on' : ''}`} id="mmenu" aria-hidden={!menuOpen}>
      <div className="wrap flex h-[76px] shrink-0 items-center justify-between border-b border-ink/[0.07]">
        <img src="/assets/logo.png" alt="Peak Lab Peptides" width="104" height="55" className="h-[44px] w-auto object-contain" />
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-ink/10"
          id="menuClose"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <nav className="mmenu-body wrap" aria-label="Mobile" onClick={closeOnLink}>
        <a href="/#bulk" className="mmenu-deal">
          <span className="mmenu-deal-tag">{kitSaving > 0 ? `Bulk - up to ${kitSaving}% off` : 'Bulk kits'}</span>
          <strong>{kitSaving > 0 ? `Buy 10 vials, save up to ${kitSaving}%` : 'Buy 10 vials in one kit'}</strong>
          <span className="mmenu-deal-cta">
            Shop kits <ArrowRight size={15} aria-hidden="true" />
          </span>
          <FlaskConical className="mmenu-deal-icon" size={74} strokeWidth={1.2} aria-hidden="true" />
        </a>

        <ul className="mmenu-main">
          {MAIN.map(({ href, label, note }) => (
            <li key={href}>
              <a href={href}>
                <span>
                  <strong>{label}</strong>
                  <small>{note}</small>
                </span>
                <ChevronRight size={20} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>

        <ul className="mmenu-more">
          {MORE.map(({ href, label, Icon }) => (
            <li key={href}>
              <a href={href}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </a>
            </li>
          ))}
        </ul>

        <p className="mmenu-trust">
          <BadgeCheck size={16} aria-hidden="true" />
          Third-party tested · Same-day shipping, Mon–Fri
        </p>
      </nav>

      <div className="mmenu-contact wrap">
        <a href="tel:6055242800">
          <Phone size={16} aria-hidden="true" />
          <span className="tnum">605-524-2800</span>
        </a>
        <a href="mailto:support@peaklabpeptides.com">
          <Mail size={16} aria-hidden="true" />
          Email us
        </a>
      </div>
    </div>
  );
}
