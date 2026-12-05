import React from "react";
import useVisualEffects from "./useVisualEffects";
import AgeGate from "./components/AgeGate";
import Announcement from "./components/Announcement";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Shop from "./components/Shop";
import CompoundFeature from "./components/CompoundFeature";
import Explorer from "./components/Explorer";
import Process from "./components/Process";
import Verification from "./components/Verification";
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
        <Verification />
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
