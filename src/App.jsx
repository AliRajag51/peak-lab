import React, { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import useVisualEffects from "./useVisualEffects";
import { usePath } from "./router";
import { useSite } from "./SiteContext";
import { products } from "./data/products";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import TrackPage from "./pages/TrackPage";
import NotFound from "./pages/NotFound";
import AgeGate from "./components/AgeGate";
import Announcement from "./components/Announcement";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Shop from "./components/Shop";
import BulkSavings from "./components/BulkSavings";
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
const HOME_TITLE = document.title;

function Home() {
  return (
    <>
        <Hero />
        <Shop />
        <BulkSavings />
        {/* <CompoundFeature /> */}
        {/* <Explorer /> */}
        <Process />
        <NewArrivals />
        <div className="wrap pb-10 md:pb-14">
          <section className="format-banner" aria-labelledby="format-heading">
            <picture>
              <source media="(max-width: 767px)" srcSet="/assets/format-trio-mobile.webp" />
              <img src="/assets/format-trio-desktop.webp" loading="lazy"
                alt="GLP-3 vial flanked by DSIP and Ipamorelin research atomizers" />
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
    </>
  );
}

// [page title, page] for a path.
function route(path) {
  const [, page, id] = path.replace(/\/+$/, "").split("/").map(decodeURIComponent);
  if (!page) return [null, <Home />];
  if (page === "product" && id)
    return [products.find((item) => item.id === id)?.name, <ProductPage id={id} />];
  if (page === "cart") return ["Your cart", <CartPage />];
  if (page === "checkout") return ["Checkout", <CheckoutPage />];
  if (page === "order-confirmed" && id) return ["Order confirmed", <ConfirmationPage id={id} />];
  if (page === "track-order") return ["Track your order", <TrackPage />];
  return ["Page not found", <NotFound />];
}

export default function App() {
  const path = usePath();
  const { setDrawerOpen, setMenuOpen, setQuickView } = useSite();
  const [title, page] = route(path);
  useVisualEffects(path);

  useEffect(() => {
    document.title = title ? `${title} | Peak Lab Peptides` : HOME_TITLE;
    setDrawerOpen(false);
    setMenuOpen(false);
    setQuickView(null);
  }, [path]);

  return (
    <>
      <div className="progress" id="progress" aria-hidden="true" />
      <AgeGate />
      <Announcement />
      <Header />
      <main id="top" className="min-h-[60vh]">{page}</main>
      <Footer />
      {!/^\/(cart|checkout)/.test(path) && <MiniCart />}
      <CartDrawer />
      <MobileMenu />
      <QuickView />
      <Toast />
    </>
  );
}
