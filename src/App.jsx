import React from "react";
import { ArrowRight } from "lucide-react";
import useVisualEffects from "./useVisualEffects";
import AgeGate from "./components/AgeGate";
import Announcement from "./components/Announcement";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Shop from "./components/Shop";
import NewArrivals from "./components/NewArrivals";
import CompoundFeature from "./components/CompoundFeature";
import Explorer from "./components/Explorer";
import Process from "./components/Process";
import TestPanel from "./components/TestPanel";
import Membership from "./components/Membership";
import Faq from "./components/Faq";
import FinalCta from "./components/FinalCta";
import Footer from "./components/Footer";
import MiniCart from "./components/MiniCart";
import CartDrawer from "./components/CartDrawer";
import MobileMenu from "./components/MobileMenu";
import QuickView from "./components/QuickView";
import Toast from "./components/Toast";
export default function App() {
  useVisualEffects();
  return (
    <>
      <div className="progress" id="progress" aria-hidden="true" />
      <AgeGate />
      <Announcement />
      <Header />
      <main id="top">
        <Hero />
        <Shop />
        {/* <CompoundFeature /> */}
        {/* <Explorer /> */}
        <Process />
        <NewArrivals />
        <div className="wrap pb-10 md:pb-14">
          <section className="format-banner" aria-labelledby="format-heading">
            <picture>
              <source media="(max-width: 767px)" srcSet="/assets/peak-trio-mobile.png" />
              <img src="/assets/peak-lab-desktop-trio-angled.png" loading="lazy"
                alt="GLP-3 R vial flanked by DSIP and Ipamorelin research atomizers" />
            </picture>
            <div className="format-banner-copy">
              <p className="eyebrow text-blue-deep">Two formats. One standard.</p>
              <h2 id="format-heading" className="h-section">
                Vials or atomizers. <span className="grad-text">Always 99%+ pure.</span>
              </h2>
              <p className="format-banner-sub">
                Choose lyophilised vials for precise reconstitution, or pre-measured
                research atomizers that are ready for the bench.{" "}
                <span className="format-banner-more">
                  Every format is third-party tested by an independent US lab and
                  ships the same day when you order before 6pm ET.
                </span>
              </p>
              <div className="format-banner-actions">
                <a className="btn btn-ink format-banner-cta" href="#shop">
                  Shop vials
                  <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />
                </a>
                <a className="btn btn-line format-banner-cta" href="#new">
                  Shop atomizers
                  <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        </div>
        <TestPanel />
        <Membership />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <MiniCart />
      <CartDrawer />
      <MobileMenu />
      <QuickView />
      <Toast />
    </>
  );
}
