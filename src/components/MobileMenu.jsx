import React from 'react';
import { useSite } from '../SiteContext';

export default function MobileMenu() {
  const { menuOpen, setMenuOpen } = useSite();
  return (
<div className={`mmenu flex flex-col lg:hidden${menuOpen ? ' on' : ''}`} id="mmenu" aria-hidden={!menuOpen}>
      <div className="wrap flex items-center justify-between h-[88px]">
        <span className="font-display font-extrabold text-[17px]">PEAK LAB</span>
        <button type="button" className="h-11 w-11 grid place-items-center rounded-full border border-ink/10" id="menuClose" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <nav className="wrap flex-1 flex flex-col gap-1 pt-4" aria-label="Mobile" onClick={event => { if (event.target.closest('a')) setMenuOpen(false); }}>
        <a href="/shop" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Shop</a>
        <a href="/#bulk" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Bulk - 40% off</a>
        <a href="/peak-lab-standard" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Peak Lab Standard</a>
        <a href="/coa" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">COAs</a>
        <a href="/membership" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Membership</a>
        <a href="/faq" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">FAQ</a>
        <a href="/affiliates" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Affiliates</a>
        <a href="/track-order" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Track order</a>
        <a href="/account" className="mlink font-display text-[32px] font-bold tracking-[-0.03em] py-1.5">Account</a>
      </nav>
      <div className="wrap pb-8 text-[13px] text-muted">
        <a href="tel:6055242800" className="tnum">605-524-2800</a> ·
        support@peaklabpeptides.com
      </div>
    </div>
  );
}
