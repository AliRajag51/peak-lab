import React, { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import useVisualEffects from "./useVisualEffects";
import { usePath, useSearch } from "./router";
import { HOME_TITLE } from "./data/site";
import { useSite } from "./SiteContext";
import { products } from "./data/products";
import ProductPage from "./screens/ProductPage";
import CartPage from "./screens/CartPage";
import TrackPage from "./screens/TrackPage";
import NotFound from "./screens/NotFound";
import ShopPage from "./screens/ShopPage";
import AccountPage from "./screens/AccountPages";
import { AffiliatesPage } from "./screens/AffiliatePages";
import { AFFILIATE } from "./data/affiliate";
import { CoaPage, CoaDetailPage, VerifyPage } from "./screens/CoaPages";
import { certificateAt } from "./data/certificates";
import PolicyPage, { POLICIES } from "./screens/PolicyPage";
import FaqPage from "./screens/FaqPage";
import PricingPage from "./screens/PricingPage";
import ClaimsPage from "./screens/ClaimsPage";
import WelcomePage from "./screens/WelcomePage";
import SiteScripts from "./components/SiteScripts";
import { BlogIndex, BlogPost, PostOrNotFound } from "./screens/BlogPages";
import {
  AboutPage,
  ContactPage,
  MembershipPage,
  ReviewsPage,
  RewardsPage,
  StandardPage,
  WholesalePage,
} from "./screens/CompanyPages";
import AgeGate from "./components/AgeGate";
import Announcement from "./components/Announcement";
import Header from "./components/Header";
import Hero from "./components/Hero";
import GiftBand from "./components/GiftBand";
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
import { GiftDialog } from "./components/GiftTiers";
import MobileMenu from "./components/MobileMenu";
import QuickView from "./components/QuickView";
import Toast from "./components/Toast";

function Home() {
  return (
    <>
        <Hero />
        <GiftBand />
        <Shop />
        <BulkSavings />
        {/* <CompoundF,eature /> */}
        {/* <Explorer /> */}
        <Process />
        <NewArrivals />
        <div className="wrap pb-10 md:pb-14">
          <section className="format-banner" aria-labelledby="format-heading">
            <picture>
              <source media="(max-width: 767px)" srcSet="/assets/format-trio-mobile.webp" />
              <img src="/assets/format-trio-desktop.webp" loading="lazy"
                alt="GLP-3R vial flanked by DSIP and Ipamorelin research atomizers" />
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
                <a className="btn btn-ink format-banner-cta" href="/shop">
                  Shop vials
                  <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />
                </a>
                <a className="btn btn-line format-banner-cta" href="/shop?category=sprays">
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

const PAGES = {
  pricing: ["Prices, Volume Pricing and Membership", PricingPage],
  coa: ["Certificates of analysis", CoaPage],
  verify: ["Verify your batch", VerifyPage],
  about: ["About us", AboutPage],
  "peak-lab-standard": ["The Peak Lab Standard", StandardPage],
  contact: ["Contact us", ContactPage],
  wholesale: ["Wholesale", WholesalePage],
  affiliates: ["Affiliate program", AffiliatesPage],
  membership: ["Membership", MembershipPage],
  rewards: ["Peak Lab Rewards", RewardsPage],
  reviews: ["Reviews", ReviewsPage],
  faq: ["Frequently asked questions", FaqPage],
  cart: ["Your cart", CartPage],
  "track-order": ["Track your order", TrackPage],
  "shipping-claims": ["Shipment protection claims", ClaimsPage],
  welcome: ["A friend gave you $25 off", WelcomePage],
};

// Opens an address on WordPress in place of this page.
function LeaveTo({ href }) {
  useEffect(() => location.replace(href), [href]);
  return null;
}

// [page title, page] for a path.
function route(path, search) {
  const [, page, id] = path.replace(/\/+$/, "").split("/").map(decodeURIComponent);
  if (!page) return [null, <Home />];
  if (page === "product" && id)
    return [products.find((item) => item.id === id)?.name, <ProductPage id={id} />];
  // Keyed by the query so a link to another category starts fresh.
  if (page === "shop") return ["Shop", <ShopPage key={search.toString()} />];
  if (page === "coa" && id) {
    const item = certificateAt(id);
    return [item ? `${item.name} certificate, batch ${item.batch}` : "Page not found", <CoaDetailPage key={id} slug={id} />];
  }
  // Affiliate sign-up, login and dashboard are AffiliatePress pages on WordPress.
  const wordpress = { "affiliate-registration": AFFILIATE.register, "affiliate-login": AFFILIATE.login, "affiliate-area": AFFILIATE.area }[page];
  if (wordpress) return ["Affiliates", <LeaveTo href={wordpress} />];
  if (page === "account") return ["My Account", <AccountPage section={id} />];
  // The blog: WordPress posts (src/screens/BlogPages.jsx). The article sets its own title once loaded.
  if (page === "blog") return id ? ["Blog", <BlogPost key={id} slug={id} />] : ["Blog", <BlogIndex />];
  if (Object.hasOwn(POLICIES, page)) return [POLICIES[page], <PolicyPage key={page} name={page} />];
  if (Object.hasOwn(PAGES, page)) {
    const [name, Page] = PAGES[page];
    return [name, <Page />];
  }
  // A WordPress post's old address (/what-is-bpc-157): the blog article, else not found.
  if (!id && /^[a-z0-9-]+$/.test(page)) return ["Page not found", <PostOrNotFound key={page} slug={page} />];
  return ["Page not found", <NotFound />];
}

export default function App() {
  const path = usePath();
  const { setDrawerOpen, setMenuOpen, setQuickView } = useSite();
  const [title, page] = route(path, useSearch());
  // The age gate links to these, so they must be readable before it is passed.
  const readable = /^\/(terms|disclaimer|privacy)\/?$/.test(path);
  useVisualEffects(path);
  // The page first opened already has the title the server gave it (src/lib/seo.js).
  const served = useRef(path);

  useEffect(() => {
    if (served.current !== path) {
      served.current = null;
      document.title = title ? `${title} | Peak Lab Peptides` : HOME_TITLE;
    }
    document.body.classList.toggle("gate-off", readable);
    setDrawerOpen(false);
    setMenuOpen(false);
    setQuickView(null);
  }, [path]);

  return (
    <>
      <div className="progress" id="progress" aria-hidden="true" />
      <SiteScripts />
      {!readable && <AgeGate />}
      <Announcement />
      <Header />
      <main id="top" className="min-h-[60vh]">{page}</main>
      <Footer />
      {!/^\/(cart|checkout)/.test(path) && <MiniCart />}
      <CartDrawer />
      <GiftDialog />
      <MobileMenu />
      <QuickView />
      <Toast />
    </>
  );
}
