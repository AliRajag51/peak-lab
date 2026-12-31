import React, { useEffect, useRef, useState } from "react";
import { catalogMeta, findProduct, money } from "../data/products";
import { certificatesFor } from "../data/certificates";
import { TIERS } from "../data/pricing";
import { FREE_SHIPPING } from "../data/rewards";
import { DELIVERY } from "../data/delivery";
import { PRICE_CATEGORIES, priceRows, vialQuote } from "../data/price-list";
import { mediaUrl } from "../lib/catalog/map";
import { Icon, IconSheet } from "../components/PricingIcons";

/*
 * /pricing, from Chris's design file (29 Dec 2026). Layout and styles are the file's (src/styles/pricing.css).
 * No product or plan price is written here: they are WooCommerce's, from the same catalogue as the shop. Where the
 * file's figures differed from what the store charges (bulk and member pricing together, 5-9 vials, delivery,
 * payment, same-day days) the store's are shown.
 */

const whole = (amount) => money(amount).replace(/\.00$/, "");
const PHONE = "605-524-2800";
const MAX_VIALS = 20;

// The day the prices were read from WooCommerce, in the store's own time zone.
const readOn = () =>
  catalogMeta.fetchedAt &&
  new Date(catalogMeta.fetchedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

const SECTIONS = [
  ["ways-to-buy", "list", "Ways to buy"],
  ["price-list", "tag", "Price list"],
  ["volume-pricing", "layers", "Volume pricing"],
  ["membership", "star", "Membership"],
  ["shipping-payment", "truck", "Shipping and payment"],
  ["price-questions", "info", "Price questions"],
];

function Hero({ rows }) {
  const sample = rows.find((row) => row.slug === "bpc-157") || rows[0];
  const three = sample && vialQuote(sample, 3);
  const date = readOn();
  return (
    <section className="pp-hero" aria-labelledby="pp-h1">
      <div className="pp-wrap">
        <nav className="pp-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>Pricing</span></nav>
        <div className="pp-hero-grid">
          <div>
            <span className="pp-eyebrow"><Icon name="flask" />For laboratory research use only. Buyers must be 21 or older.</span>
            <h1 id="pp-h1">Peak Lab Peptides prices, <span>volume pricing and membership</span></h1>
            <p className="pp-lede">
              Current prices on our core vials, blends and lab supplies, plus what bulk orders and membership take off.
              Every batch tests at 99%+ purity. The COAs are <a href="/coa">here</a>.
            </p>
            <div className="pp-meta">
              {date && <span><Icon name="clock" />Prices current as of <b>{date}</b></span>}
              <span><Icon name="checkc" />Straight from <b>our store</b></span>
            </div>
            <div className="pp-hero-cta">
              <a className="pp-btn pp-btn-primary" href="#price-list">See the price list <Icon name="arrow" width="16" height="16" /></a>
              <a className="pp-btn pp-btn-ghost" href="#volume-pricing">Check volume pricing</a>
            </div>
          </div>
          {sample && (
            <div className="pp-stack" role="group" aria-label="Price per vial">
              <p className="pp-k">Price per vial <span>{sample.name}, {sample.size}</span></p>
              <div className="pp-layer"><span className="pp-li"><Icon name="tag" /></span><span><b>1 vial</b><small>regular price</small></span><span className="pp-v">{money(sample.price)}</span></div>
              <div className="pp-layer"><span className="pp-li"><Icon name="layers" /></span><span><b>3 vials</b><small>{TIERS[1].saving}</small></span><span className="pp-v pp-v2">{money(three.each)}</span></div>
              <div className="pp-layer pp-l3"><span className="pp-li"><Icon name="star" /></span><span><b>Member price</b><small>20% off 1 or 2 vials</small></span><span className="pp-v">{money(sample.member)}</span></div>
              <p className="pp-fine">Members also get an extra 10% off the volume price, from 3 vials of the same size.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* The section links, with the one being read marked. */
function Tabs() {
  const [current, setCurrent] = useState(null);
  const bar = useRef(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      let found = null;
      for (const [id] of SECTIONS) if (document.getElementById(id)?.getBoundingClientRect().top < innerHeight * 0.35) found = id;
      setCurrent(found);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(look); };
    window.addEventListener("scroll", scroll, { passive: true });
    look();
    return () => { window.removeEventListener("scroll", scroll); cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    const link = bar.current?.querySelector(".pp-on");
    if (link) bar.current.scrollTo({ left: link.offsetLeft - bar.current.clientWidth / 2 + link.clientWidth / 2, behavior: "smooth" });
  }, [current]);
  return (
    <nav className="pp-tabs" aria-label="Jump to a section">
      <div className="pp-in" ref={bar}>
        {SECTIONS.map(([id, icon, label]) => (
          <a key={id} href={`#${id}`} className={current === id ? "pp-on" : undefined}><Icon name={icon} />{label}</a>
        ))}
      </div>
    </nav>
  );
}

function Ways({ planFrom }) {
  return (
    <section className="pp-sec" id="ways-to-buy" aria-labelledby="ways-h">
      <h3 className="pp-kicker">How to get the best prices on peptides</h3>
      <h2 id="ways-h">Peak Lab Peptides Pricing</h2>
      <div className="pp-ways">
        <article className="pp-way">
          <div className="pp-top"><span className="pp-wi"><Icon name="tag" /></span></div>
          <h3>Regular Price</h3>
          <span className="pp-fit">No membership needed</span>
          <p>Each price covers one vial or bottle.</p>
          <a className="pp-more" href="#price-list">See the price list <Icon name="arrow" /></a>
        </article>
        <article className="pp-way">
          <div className="pp-top"><span className="pp-wi"><Icon name="layers" /></span></div>
          <h3>Bulk discounts</h3>
          <span className="pp-fit">3 or more vials</span>
          <p>Choose vials of the same size.</p>
          <ul>
            <li><Icon name="check" /><span>3-4 vials = <b>15% off</b></span></li>
            <li><Icon name="check" /><span>5-9 vials = <b>1 vial free</b></span></li>
            <li><Icon name="check" /><span>10+ vials = <b>40% off</b></span></li>
          </ul>
          <a className="pp-more" href="#volume-pricing">See volume pricing <Icon name="arrow" /></a>
        </article>
        <article className="pp-way">
          <div className="pp-top"><span className="pp-wi"><Icon name="star" /></span></div>
          <h3>Member price</h3>
          <span className="pp-fit">20% off every order</span>
          <p>
            You can use your discount on sale items and with promo codes. On bulk orders you get an extra 10% off the bulk price.
            {planFrom != null && ` Plans start at ${whole(planFrom)} for 3 months.`}
          </p>
          <a className="pp-more" href="#membership">See membership pricing <Icon name="arrow" /></a>
        </article>
      </div>
    </section>
  );
}

function PriceList({ rows, onCoa }) {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const search = useRef(null);
  const wanted = query.trim().toLowerCase();
  const shown = rows.filter((row) => (category === "All" || row.category === category) && row.name.toLowerCase().includes(wanted));
  return (
    <section className="pp-sec" id="price-list" aria-labelledby="list-h">
      <span className="pp-kicker">Price list</span>
      <h2 id="list-h">Peptide Vials, blends and lab supplies</h2>
      <p className="pp-intro">Search by name, pick a category or <a href="/shop">see all products</a>.</p>
      <div className="pp-pl-tools">
        <div className="pp-cats" role="group" aria-label="Filter by category">
          {PRICE_CATEGORIES.map((name) => (
            <button key={name} className="pp-cat" type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>
              {name}<i>{name === "All" ? rows.length : rows.filter((row) => row.category === name).length}</i>
            </button>
          ))}
        </div>
        <label className="pp-search">
          <span className="pp-sr-only">Search products</span><Icon name="search" />
          <input ref={search} type="search" placeholder="Search by product name" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      <a className="pp-mband" href="#membership">
        <span className="pp-mb-i"><Icon name="star" /></span>
        <span className="pp-mb-t"><b>Members save 20%</b><span>Your discount works on sale items and with promo codes.</span></span>
        <span className="pp-mb-c">See plans <Icon name="arrow" /></span>
      </a>
      <div className="pp-plist">
        <table>
          <caption>
            Prices are in U.S. dollars for one vial or bottle. Tax and shipping calculated at checkout.{" "}
            <span className="pp-sr-only" aria-live="polite">Showing {shown.length} of {rows.length} rows.</span>
          </caption>
          <colgroup><col className="pp-cg-prod" /><col className="pp-cg-size" /><col className="pp-cg-pr" /><col className="pp-cg-mem" /><col className="pp-cg-coa" /></colgroup>
          <thead>
            <tr>
              <th scope="col">Product</th><th scope="col">Size</th><th scope="col" className="pp-th-pr">Regular price</th>
              <th scope="col" className="pp-th-mem"><span><Icon name="star" />Member price</span></th>
              <th scope="col"><span className="pp-sr-only">Certificate of Analysis</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const certificate = certificatesFor(row.product.id).find((item) => item.active && item.file);
              return (
                <tr key={row.key} className={row.first ? "pp-g1" : "pp-g2"}>
                  <th scope="row">
                    <a className="pp-prod pp-plink" href={`/product/${row.product.id}`} aria-label={`${row.name}, ${row.label}: view product page`}>
                      <img src={row.image} alt="" width="48" height="48" loading="lazy" />
                      <span><span className="pp-pn">{row.name}<Icon name="arrow" className="pp-pa" /></span><small>{row.category}</small></span>
                    </a>
                  </th>
                  <td className="pp-c-size" data-label="Size"><span className="pp-size">{row.label}</span>{row.stock && <span className="pp-out">{{ testing: "Out of stock, in testing", backorder: "Available on backorder" }[row.stock] || "Out of stock"}</span>}</td>
                  <td className="pp-c-pr" data-label="Regular price"><span className="pp-pr">{money(row.price)}</span></td>
                  <td className="pp-c-mem" data-label="Member price">
                    <span className="pp-mp"><Icon name="star" />{money(row.member)}</span>
                    <span className="pp-msv">Save {money(row.price - row.member)}</span>
                  </td>
                  <td className="pp-c-coa">
                    {certificate && (
                      <button type="button" className="pp-coa" aria-haspopup="dialog" onClick={() => onCoa({ name: row.name, certificate })}>
                        <Icon name="doc" />View COA
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!shown.length && (
          <p className="pp-empty pp-show">
            No products match that search. Try another name, or{" "}
            <button className="pp-linkbtn" type="button" onClick={() => { setQuery(""); setCategory("All"); search.current?.focus(); }}>show all products</button>.
          </p>
        )}
      </div>
    </section>
  );
}

const TIER_CARDS = [
  ["1 or 2 vials", "Regular price"],
  ["3 or 4 vials", "15% off"],
  ["5 to 9 vials", "1 vial free"],
  ["10+ vials", "40% off"],
];
const TIER_TEXT = [
  "Bulk discounts start at 3 vials.",
  "The 3-vial tier applies on its own in your cart.",
  "One vial in the line is free.",
  "The 10+ vial tier applies on its own in your cart. Larger orders can be quoted on the wholesale page.",
];

function Volume({ rows }) {
  const vials = rows.filter((row) => row.category !== "Supplies");
  const [key, setKey] = useState(vials[0]?.key);
  const [count, setCount] = useState(1);
  const row = vials.find((item) => item.key === key) || vials[0];
  if (!row) return null;
  const quote = vialQuote(row, count);
  const { tier } = quote;
  const next = TIERS[tier + 1];
  const last = next ? next.min - 1 : MAX_VIALS;
  const position = `${((tier + 0.15 + 0.7 * ((count - TIERS[tier].min) / (last - TIERS[tier].min))) / TIERS.length) * 100}%`;
  return (
    <section className="pp-sec" id="volume-pricing" aria-labelledby="vol-h">
      <h3 className="pp-kicker">Bulk Discounts on Peptides</h3>
      <h2 id="vol-h">How much will your order cost?</h2>
      <p className="pp-intro">Your cart shows the discount when you add 3 or more vials of the same size. For wholesale prices, <a href="/wholesale">ask for a quote</a>.</p>
      <div className="pp-volx">
        <div className="pp-vx-top">
          <div className="pp-vx-find">
            <h3>How many vials?</h3>
            <p>Pick a product and size. Use + or − to change the count.</p>
            <label className="pp-sel">
              <span className="pp-sr-only">Product and size</span>
              <select value={row.key} onChange={(event) => setKey(event.target.value)}>
                {vials.map((item) => <option key={item.key} value={item.key}>{`${item.name}, ${item.size} (${money(item.price)})`}</option>)}
              </select>
            </label>
            <div className="pp-qty" role="group" aria-label="Vials of the same size">
              <button type="button" aria-label="Fewer vials" disabled={count <= 1} onClick={() => setCount(count - 1)}>−</button>
              <output aria-live="polite">{count}</output>
              <button type="button" aria-label="More vials" disabled={count >= MAX_VIALS} onClick={() => setCount(count + 1)}>+</button>
            </div>
          </div>
          <div className="pp-verdict" aria-live="polite">
            <small>Your price</small>
            <b>{money(quote.total)} for {count} {count === 1 ? "vial" : "vials"}</b>
            <p>
              {quote.bulk && `${money(quote.each)} each. `}{TIER_TEXT[tier]}
              {quote.saved > 0 && <b className="pp-sv1"> You save {money(quote.saved)}.</b>}
            </p>
            <span className="pp-vmem">
              <Icon name="star" />
              <span>Members pay <b>{money(quote.member.total)}</b> ({money(quote.member.each)} each){quote.bulk && ": an extra 10% off"}</span>
            </span>
            {next && <span className="pp-nx"><Icon name="arrow" /><span>With {next.min} vials, you pay {money(vialQuote(row, next.min).each)} each.</span></span>}
          </div>
        </div>
        <div className="pp-vx-track" aria-hidden="true"><span className="pp-fill" style={{ width: position }} /><span className="pp-dot" style={{ left: position }} /></div>
        <div className="pp-vx-tiers" role="group" aria-label="Bulk discount tiers">
          {TIER_CARDS.map(([vialsText, off], index) => (
            <button key={off} type="button" aria-pressed={index === tier} className={`pp-vt${index === tier ? " pp-on" : index < tier ? " pp-past" : ""}`} onClick={() => setCount(TIERS[index].min)}>
              <span className="pp-qn">{vialsText}</span><span className="pp-off">{off}</span>
              <span className="pp-ea">{money(vialQuote(row, TIERS[index].min).each)} each{index === 2 && " for 5"}</span>
            </button>
          ))}
        </div>
        <p className="pp-fine">At 5 vials, 1 free vial is the same as 20% off. The calculator rounds the price per vial to the nearest cent.</p>
      </div>
    </section>
  );
}

const PLANS = [
  { id: "membership-3-month", name: "3-Month", card: "silver", months: 3, perks: ["20% off at checkout, no codes", "First chance to buy when products restock", "Priority restocks & member support", "The lowest prices on peptides"] },
  { id: "membership-yearly", name: "Yearly", card: "blue", months: 12, perks: ["Everything in the 3-month plan", "Your price is locked for 12 months, whatever the plans cost later."] },
  { id: "lifetime-membership", name: "Lifetime", card: "onyx", perks: ["Everything in the 12-month plan, permanently", "Find a lower price online and we’ll match it"] },
];
const planPrice = (id) => findProduct(id)?.sizes?.[0]?.price ?? null;

function Plans() {
  const plans = PLANS.map((plan) => ({ ...plan, price: planPrice(plan.id) })).filter((plan) => plan.price != null);
  return (
    <section className="pp-sec" id="membership" aria-labelledby="mem-h">
      <div className="pp-mhead">
        <span className="pp-mpill"><Icon name="sparkle" />Peak Lab members</span>
        <h2 id="mem-h"><span className="pp-grad">20% off</span> every order</h2>
        <p className="pp-intro pp-msub">Members save an average of $132 an order.<sup className="pp-fn"><a href="#mem-fn" aria-label="See footnote">*</a></sup></p>
      </div>
      <div className="pp-plans">
        {plans.map((plan) => (
          <article key={plan.id} className={`pp-plan${plan.card === "blue" ? " pp-dark" : ""}`}>
            <div className={`pp-mcard pp-mcard-${plan.card}`} aria-hidden="true">
              <svg className="pp-mcard-peak" viewBox="0 0 36 24"><path d="M1 23 L13 7 L17 12 L23 3 L35 23 Z" fill="currentColor" /></svg>
              <div className="pp-mc-top"><img src="/assets/logo.png" alt="" className="pp-mcard-logo" /><span className="pp-mcard-tag">Member</span></div>
              <div className="pp-mcard-foot">
                <div><p className="pp-mcard-label">Membership</p><p className="pp-mcard-name">{plan.name}</p></div>
                <p className="pp-mcard-off">20<span>%</span><small>off</small></p>
              </div>
            </div>
            <h3 className="pp-ph3"><span className="pp-tl">{plan.name} Membership</span><span className="pp-sep" aria-hidden="true">·</span><span className="pp-amt">{whole(plan.price)}</span></h3>
            <p className="pp-cover">{plan.months ? `${money(plan.price / plan.months)}/month.` : "Pay once, never pay full price again."}</p>
            <ul>{plan.perks.map((perk) => <li key={perk}><Icon name="checkc" /><span>{perk}</span></li>)}</ul>
            <a className={`pp-btn ${plan.card === "blue" ? "pp-btn-primary" : "pp-btn-join"}`} href="/membership">Join and take 20% off this order</a>
          </article>
        ))}
      </div>
      <div className="pp-mfoot">
        <p>Cancel a 3-month or yearly plan at any time from your account. Bulk-priced vials get an extra 10% off instead of 20%. Memberships aren't discounted.</p>
        <p className="pp-mfn" id="mem-fn">*Average member discount per order in 2026 was $132.11. Your savings depend on your order size.</p>
      </div>
    </section>
  );
}

const Row = ({ icon, title, children }) => (
  <div className="pp-row"><span className="pp-ri"><Icon name={icon} /></span><div><b>{title}</b><p>{children}</p></div></div>
);

function Delivery() {
  const free = whole(FREE_SHIPPING);
  return (
    <section className="pp-sec" id="shipping-payment" aria-labelledby="ship-h">
      <span className="pp-kicker">Shipping and payment</span>
      <h2 id="ship-h">What does shipping cost?</h2>
      <p className="pp-intro">Orders ship to U.S. addresses only. See the <a href="/shipping">shipping policy</a> for details.</p>
      <div className="pp-ship">
        <div className="pp-panel">
          <h3><Icon name="truck" />Shipping</h3>
          <div className="pp-track" role="group" aria-label="Shipping by order total">
            <div className="pp-bar"><span className="pp-mk pp-a" /></div>
            <div className="pp-lbls">
              <div><b>Under {free}</b>Standard shipping is a flat {whole(DELIVERY.standard)}</div>
              <div><b>{free}+</b>Free 2-Day Air</div>
            </div>
          </div>
          <div className="pp-rows">
            <Row icon="bolt" title="Faster delivery">Orders under {free} can choose 2-Day Air for {whole(DELIVERY.twoDay)}. Next Business Day is {whole(DELIVERY.overnight)} on any order. Standard shipping takes about 5 business days.</Row>
            <Row icon="clock" title="Same-day shipping">Orders placed before 6:00 PM ET, Monday to Friday, ship the same day. Later orders ship the next business day.</Row>
            <Row icon="box" title="Carriers and tracking">Orders ship by USPS or UPS, and tracking is emailed when your order leaves the facility.</Row>
            <Row icon="pin" title="Where orders ship">Peak Lab Peptides ships to addresses in the United States only. PO Boxes, Hawaii and Alaska may have limited shipping options, and Overnight and 2-Day Air are not available there.</Row>
          </div>
        </div>
        <div className="pp-panel">
          <h3><Icon name="card" />Payment</h3>
          <div className="pp-rows">
            <Row icon="card" title="Payment methods">Zelle, or a secure payment link sent to you by email or text after you place your order.</Row>
            <Row icon="checkc" title="When you pay">Full payment is due when you place your order.</Row>
            <Row icon="doc" title="Sales tax">Listed prices don't include sales tax.</Row>
            <Row icon="x" title="Cancellations">You can cancel before your order ships. See the <a href="/refunds">refund policy</a>.</Row>
          </div>
        </div>
      </div>
    </section>
  );
}

const Ask = ({ className }) => (
  <div className={`pp-ask ${className}`}>
    <b>Still have a question?</b><p>Text or call our team, or send a message.</p>
    <div className="pp-ask-b">
      <a className="pp-btn pp-btn-primary" href={`tel:${PHONE.replace(/-/g, "")}`}><Icon name="phone" width="16" height="16" />{PHONE}</a>
      <a className="pp-btn pp-btn-ghost" href="/contact">Contact us</a>
    </div>
  </div>
);

function Questions() {
  const free = whole(FREE_SHIPPING);
  const list = [
    ["Does the price include shipping?", <>No. Standard shipping costs {whole(DELIVERY.standard)} on orders under {free}. 2-Day Air is free if you spend {free} or more.</>],
    ["Do I need a code for a bulk discount?", "No. Add 3 or more vials of the same size to your cart to get the discount."],
    ["Can members use volume pricing too?", "Yes. From 3 vials of the same size, members get an extra 10% off the volume price. The 20% member discount applies to everything else in your order. Member pricing applies automatically when you're logged in to your account."],
    ["How do I check the COA for the batch I receive?", <>Look for the lot number on your label. Match it to the number on the <a href="/coa">lab report</a>, also called a certificate of analysis (COA). You can also <a href="/verify">look up your batch</a> online.</>],
    ["Can I cancel an order after I pay?", "Yes, if the order hasn't shipped yet. All sales are final once an order ships, except for shipments that arrive damaged, defective, or incorrect."],
  ];
  return (
    <section className="pp-sec" id="price-questions" aria-labelledby="faq-h">
      <div className="pp-faq2">
        <div className="pp-faq2-side">
          <h3 className="pp-kicker">Peptide Price questions</h3>
          <h2 id="faq-h">Common questions about prices, discounts and shipping</h2>
          <Ask className="pp-ask-d" />
        </div>
        <div className="pp-faq2-list">
          {list.map(([question, answer]) => (
            <div key={question} className="pp-qa"><h3><span className="pp-qi" aria-hidden="true"><Icon name="info" /></span>{question}</h3><p>{answer}</p></div>
          ))}
        </div>
        <Ask className="pp-ask-m" />
      </div>
    </section>
  );
}

/* The current certificate of a row's product, in a dialog as in the design. */
function CoaDialog({ open, onClose }) {
  const dialog = useRef(null);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!open) return;
    setZoom(false);
    dialog.current?.showModal();
  }, [open]);
  const item = open?.certificate;
  const label = item && `Certificate of analysis for ${open.name}, lot ${item.batch}`;
  return (
    <dialog className="pp-coa-dlg" ref={dialog} aria-labelledby="coaT" onClose={onClose} onClick={(event) => event.target === dialog.current && dialog.current.close()}>
      {item && (
        <>
          <div className="pp-cd-h">
            <div>
              <p className="pp-cd-k">Certificate of analysis</p><h2 id="coaT">{open.name}</h2>
              <div className="pp-cd-chips"><span><Icon name="checkc" /><b>{item.purity}</b> purity</span><span>Lot <b>{item.batch}</b></span><span>Tested by an independent lab</span></div>
            </div>
            <button type="button" className="pp-cd-x" aria-label="Close certificate" onClick={() => dialog.current.close()}><Icon name="x" /></button>
          </div>
          <div className="pp-cd-b">
            {/\.pdf(?:[?#]|$)/i.test(item.file)
              ? <iframe className="pp-coa-doc" src={item.file} title={label} />
              : <img className={`pp-coa-img${zoom ? " pp-zoom" : ""}`} src={mediaUrl(item.file, 1080)} alt={label} onClick={() => setZoom(!zoom)} />}
          </div>
          <div className="pp-cd-f">
            <a className="pp-btn pp-btn-primary" href={item.url} target="_blank" rel="noopener">Open full COA page <Icon name="arrow" width="16" height="16" /></a>
            <a className="pp-btn pp-btn-ghost" href="/verify" target="_blank" rel="noopener">Verify a batch</a>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function PricingPage() {
  const rows = priceRows(findProduct);
  const [coa, setCoa] = useState(null);
  return (
    <div className="pp">
      <IconSheet />
      <Hero rows={rows} />
      <div className="pp-wrap">
        <Tabs />
        <Ways planFrom={planPrice("membership-3-month")} />
        <PriceList rows={rows} onCoa={setCoa} />
        <Volume rows={rows} />
        <Plans />
        <Delivery />
        <Questions />
        <section className="pp-cta" aria-labelledby="next-h">
          <div><h2 id="next-h">Looking for another size?</h2><p>See all sizes and prices in the shop.</p></div>
          <div className="pp-btns"><a className="pp-btn pp-btn-primary" href="/shop">Shop all products <Icon name="arrow" width="16" height="16" /></a><a className="pp-btn pp-btn-ghost" href="/coa">View lab reports</a></div>
        </section>
      </div>
      <CoaDialog open={coa} onClose={() => setCoa(null)} />
    </div>
  );
}
