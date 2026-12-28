import React, { useContext, useEffect, useState } from "react";
import {
  ArrowRight, Check, Copy, FlaskConical, Gift, IdCard, Mountain, Star, Truck, Zap,
} from "lucide-react";
import { Place } from "../router";
import { useSite } from "../SiteContext";
import { copyText } from "../copyText";
import { bestsellers, catalogMeta, findProduct, memberships, money, products } from "../data/products";
import { TIERS, hasVolume, lineTotal, savePercent } from "../data/pricing";
import { PROMO, promoLive, promoTimeLeft, rememberCopied, withPromo } from "../data/promos";
import { FREE_SHIPPING, REWARDS, earned, nextReward } from "../data/rewards";
import {
  EXAMPLE_SLUG, GROUP_NAMES, VOLUME_SLUG, dealGroup, dealProducts, dealQuestions, endedCodes, saleSummary,
} from "../data/deals";
import { BusyLabel } from "../components/Busy";
import { EMAIL } from "../components/PageKit";
import { CoaLink, SaleBadge, WasPrice } from "../components/ProductBits";

/*
 * Every current offer on one page (client's design, 28 Dec 2026). Prices come from the
 * WooCommerce catalogue; the code's end date switches its parts off by itself.
 */

const { code: CODE, percent: CODE_PERCENT } = PROMO;
const two = (value) => String(value).padStart(2, "0");
const whole = (value) => money(value).replace(/\.00$/, "");

/* The time, first as the server saw it and then the visitor's own, every `every` ms. */
function useNow(every) {
  const [now, setNow] = useState(useContext(Place).now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}

function Countdown({ small = false }) {
  const left = promoTimeLeft(useNow(1000));
  const parts = [["Days", "d", left.days], ["Hours", "h", left.hours], ["Min", "m", left.minutes], ["Sec", "s", left.seconds]];
  if (small) {
    return (
      <div className="dl-mini-cd" role="timer" aria-label={`Time left on ${CODE}`}>
        <span>Ends in</span>
        {parts.map(([, unit, value]) => (
          <span key={unit} className="dl-u">{two(value)}<small>{unit}</small></span>
        ))}
      </div>
    );
  }
  return (
    <div className="dl-cd-grid" role="timer" aria-label={`Time left on ${CODE}`}>
      {parts.map(([name, , value]) => (
        <div key={name} className="dl-cd-cell"><b>{two(value)}</b><span>{name}</span></div>
      ))}
    </div>
  );
}

function useCode() {
  const { cart, count, applyCoupon, setToast, setDrawerOpen } = useSite();
  const [busy, setBusy] = useState(false);
  const applied = (cart.coupons || []).some((coupon) => coupon.code.toUpperCase() === CODE);
  const copy = async () => {
    const ok = await copyText(CODE);
    if (ok) rememberCopied(CODE);
    setToast(ok ? { message: `${CODE} copied. Paste it in the discount code box in your cart.` } : { error: true, message: `Copying is blocked here. The code is ${CODE}.` });
  };
  const apply = async () => {
    if (busy) return;
    setBusy(true);
    const result = await applyCoupon(CODE);
    setBusy(false);
    if (result.ok) setDrawerOpen(true);
    else setToast({ error: true, message: result.error || "That code could not be applied." });
  };
  return { copy, apply, busy, applied, hasCart: count > 0 };
}

/* With products in the cart the code goes on it at once; otherwise the shopper goes to the shop. */
function CodeAction({ className = "" }) {
  const { apply, busy, applied, hasCart } = useCode();
  if (!hasCart || applied) {
    return <a className={`btn btn-ink ${className}`} href="/shop">{applied ? `${CODE} applied, keep shopping` : "Shop the sale"}</a>;
  }
  return (
    <button type="button" className={`btn btn-ink ${className}`} onClick={apply} disabled={busy} aria-busy={busy || undefined}>
      <BusyLabel busy={busy} text="Applying">Apply to my cart</BusyLabel>
    </button>
  );
}

function CodeChip() {
  const { copy } = useCode();
  return (
    <button type="button" className="dl-code-btn" onClick={copy} aria-label={`Copy code ${CODE}`}>
      {CODE} <Copy size={17} aria-hidden="true" />
    </button>
  );
}

function StackRow({ label, note, amount, share }) {
  return (
    <div className="dl-srow">
      <span className="dl-lab">{label}{note && <small>{note}</small>}</span>
      <span className="dl-track" aria-hidden="true"><span className="dl-fill" style={{ width: `${share}%` }} /></span>
      <span className="dl-amt tnum">{money(amount)}</span>
    </div>
  );
}

function SavingsStack({ live }) {
  const product = findProduct(EXAMPLE_SLUG);
  const size = product?.sizes[0];
  if (!size || !savePercent(size)) return null;
  const last = live ? withPromo(size.price) : size.price;
  return (
    <aside className="dl-stack" aria-labelledby="stack-h">
      <div className="dl-stack-head">
        <img src={size.image || product.image} alt={`${product.name} ${size.size} vial, Peak Lab Peptides`} width="84" height="84" />
        <div>
          <span className="dl-k">How the savings stack</span>
          <h2 id="stack-h">{product.name}</h2>
          <span className="dl-sz">{size.size} vial, example product</span>
        </div>
      </div>
      <div className="dl-rows">
        <StackRow label="Regular price" amount={size.was} share={100} />
        <StackRow label={PROMO.tag} note={`${savePercent(size)}% off, no code`} amount={size.price} share={(size.price / size.was) * 100} />
        {live && <StackRow label={`With ${CODE}`} note={`Extra ${CODE_PERCENT}% off in your cart`} amount={last} share={(last / size.was) * 100} />}
      </div>
      <div className="dl-stack-total">
        <span>You save {money(size.was - last)} off {money(size.was)} ({savePercent({ was: size.was, price: last })}%)</span>
        {live && <small>One code per order</small>}
      </div>
      {live ? (
        <>
          <div className="dl-cd">
            <p className="dl-cd-label">{CODE} ends {PROMO.endsText}</p>
            <Countdown />
          </div>
          <div className="dl-stack-actions"><CodeChip /><CodeAction /></div>
        </>
      ) : (
        <div className="dl-stack-actions"><a className="btn btn-ink" href="/shop">Shop the sale</a></div>
      )}
      <p className="dl-fine">
        {live && "Memberships, volume pricing and 10-vial kits are excluded from the code. "}
        Products are for laboratory research use only.
      </p>
    </aside>
  );
}

function DealCard({ product, showCode }) {
  const { add, adding } = useSite();
  const size = product.sizes.find((entry) => savePercent(entry) && entry.purchasable) || product.sizes[0];
  const others = product.sizes.filter((entry) => entry !== size && savePercent(entry));
  const busy = adding.includes(product.id);
  return (
    <article className="dl-card">
      <div className="dl-media">
        <a href={product.url} tabIndex={-1} aria-hidden="true"><img src={size.image || product.image} alt="" loading="lazy" /></a>
        <SaleBadge variant={size} className="absolute left-3 top-3" />
        <span className="dl-badge-cat">{GROUP_NAMES[dealGroup(product)]}</span>
        <CoaLink product={product} className="dl-badge-coa" />
      </div>
      <div className="dl-cbody">
        <h3><a href={product.url}>{product.name}</a></h3>
        <p className="dl-size">{size.size}</p>
        <div className="dl-price-box">
          <div className="dl-price-row">
            <span className="dl-now tnum">{money(size.price)}</span>
            <WasPrice variant={size} />
          </div>
          <span className="dl-save">You save {money(size.was - size.price)} ({savePercent(size)}%)</span>
          {showCode && <span className="dl-code-price">With {CODE} <b className="tnum">{money(withPromo(size.price))}</b></span>}
        </div>
        <div className="dl-meta-row">
          <span className="dl-pill"><Check size={14} aria-hidden="true" />No code needed</span>
          {hasVolume(product) && <span className="dl-pill"><Check size={14} aria-hidden="true" />Volume pricing applies</span>}
        </div>
        <details className="dl-more">
          <summary>Full terms</summary>
          <ul className="dl-terms">
            <li>The price above is for the {size.size} size.</li>
            {others.map((entry) => (
              <li key={entry.size}>{entry.size}: {money(entry.price)}, down from {money(entry.was)}.</li>
            ))}
            {hasVolume(product) && <li>Volume pricing applies on top of the sale price.</li>}
            <li>All sales are final once shipped. <a href="/refunds">Refund policy</a>.</li>
          </ul>
        </details>
        <div className="dl-card-actions">
          <button
            type="button"
            className="btn btn-ink"
            onClick={() => add(product.id, size.size, 1)}
            disabled={busy || !size.purchasable}
            aria-busy={busy || undefined}
            aria-label={`Add ${product.name} ${size.size} to cart`}
          >
            <BusyLabel busy={busy} text="Adding">{size.purchasable ? "Add to Cart" : "Out of stock"}</BusyLabel>
          </button>
          <a className="btn btn-line" href={product.url} aria-label={`View ${product.name}`}>View</a>
        </div>
      </div>
    </article>
  );
}

function Featured({ sale, live }) {
  const vials = ["glp-3", "bpc-157", "mots-c-10mg"].map(findProduct).filter((product) => product?.vial);
  const share = Math.round((sale.products / sale.of) * 100);
  return (
    <article className="dl-featured">
      <div>
        <span className="dl-tag"><span className="dl-live-dot" aria-hidden="true" />Live now</span>
        <h3>Sitewide {PROMO.tag}</h3>
        <p className="dl-range">{sale.from === sale.to ? `${sale.to}%` : <>{sale.from}% <span>to</span> {sale.to}%</>} off</p>
        {sale.usual && <p>Most sizes are {sale.usual}% off.</p>}
        <div className="dl-meter">
          <div className="dl-meter-bar" aria-hidden="true"><span style={{ width: `${share}%` }} /></div>
          <p className="dl-meter-lab"><span><b>{sale.products} of {sale.of}</b> products are on sale</span><span aria-hidden="true">{share}%</span></p>
        </div>
        <ul className="dl-terms">
          <li>No code needed for the sale price.</li>
          {live && <li>Code {CODE} takes an extra {CODE_PERCENT}% off the sale price.</li>}
          <li>
            {sale.full.length > 0 && sale.full.length <= 3 ? `${sale.full.join(", ")} and memberships stay` : "Memberships stay"} at regular price.
          </li>
          <li>Free 2-Day Air on orders of {whole(FREE_SHIPPING)} or more.</li>
        </ul>
      </div>
      <div className="dl-feat-side">
        {vials.length === 3 && (
          <div className="dl-vial-trio" aria-hidden="true">
            {vials.map((product, index) => <img key={product.id} className={`dl-v${index + 1}`} src={product.vial} alt="" />)}
          </div>
        )}
        <div className="dl-feat-actions">
          <a className="btn btn-ink" href="/shop">Shop the {PROMO.tag}</a>
          <a className="btn btn-ghost-light" href="#price-policy">How our prices work</a>
        </div>
      </div>
    </article>
  );
}

function Ticket() {
  const { copy } = useCode();
  return (
    <div className="dl-ticket">
      <div className="dl-ticket-l">
        <span className="dl-tag dl-hot"><Zap size={12} aria-hidden="true" />Ending soon</span>
        <h3>{CODE} takes an extra {CODE_PERCENT}% off the sale price</h3>
        <div className="dl-big-code">
          <span className="dl-code-text">{CODE}</span>
          <button className="btn btn-line" type="button" onClick={copy}><Copy size={17} aria-hidden="true" />Copy code</button>
        </div>
        <Countdown small />
        <p className="dl-ends">Ends {PROMO.endsText}.</p>
        <CodeAction className="mt-4" />
      </div>
      <div className="dl-ticket-r">
        <ul className="dl-terms-grid">
          <li><b>Dates</b>Ends {PROMO.endsText}.</li>
          <li><b>What it covers</b>Products at their {PROMO.tag} price.</li>
          <li><b>What it skips</b>Memberships, 10-vial kits, and vials with volume pricing.</li>
          <li><b>Code</b>Enter {CODE} in your cart or at checkout.</li>
          <li><b>Limits</b>No minimum order.</li>
          <li><b>Combining</b>One code per order.</li>
          <li><b>Shipping and returns</b>Standard <a href="/shipping">shipping</a> and <a href="/refunds">refund</a> terms apply.</li>
        </ul>
      </div>
    </div>
  );
}

function Volume() {
  const [quantity, setQuantity] = useState(10);
  const product = [findProduct(VOLUME_SLUG), ...bestsellers].find((entry) => entry && hasVolume(entry) && entry.sizes[0]?.price > 0);
  if (!product) return null;
  const size = product.sizes[0];
  const rows = TIERS.map((tier) => {
    const total = lineTotal(product, size.price, tier.min);
    return { ...tier, total, each: total / tier.min };
  });
  const now = rows.find((row) => row.min === quantity);
  const sale = savePercent(size) ? "sale price" : "price";
  return (
    <>
      <div className="dl-sec-head">
        <div>
          <span className="dl-kicker">Volume pricing</span>
          <h2 id="volume-h">Buy more vials of the same size and pay less per vial</h2>
          <p>
            Volume pricing applies on its own when you add vials of the same size. The example uses {product.name} {size.size} at
            its {money(size.price)} {sale}.
          </p>
        </div>
      </div>
      <div className="dl-vol">
        <div className="dl-vol-card">
          <div className="dl-vol-prod">
            <img src={size.image || product.image} alt="" width="68" height="68" loading="lazy" />
            <div><b>{product.name}</b><span className="dl-hint">{size.size} vial, {sale} {money(size.price)}</span></div>
          </div>
          <div className="dl-seg" role="group" aria-label="Number of vials">
            {rows.map((row) => (
              <button key={row.min} type="button" aria-pressed={row.min === quantity} onClick={() => setQuantity(row.min)}>{row.label}</button>
            ))}
          </div>
          <div className="dl-vol-out" aria-live="polite">
            <p className="dl-vo"><span>Price per vial</span><b className="tnum">{money(now.each)}</b></p>
            <p className="dl-vo"><span>Total for {now.min}</span><b className="tnum">{money(now.total)}</b></p>
            <p className="dl-vo dl-hl"><span>Volume discount</span><b>{now.saving || "None"}</b></p>
            <p className="dl-vo dl-hl"><span>Saving per vial</span><b className="tnum">{money(size.price - now.each)}</b></p>
          </div>
        </div>
        <div className="dl-vol-card dl-vol-bars">
          <table>
            <caption className="sr-only">{product.name} {size.size}, price per vial by quantity</caption>
            <thead className="sr-only"><tr><th scope="col">Vials</th><th scope="col">Price per vial</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.min} className={`dl-vb${row === now ? " dl-on" : ""}`}>
                  <th scope="row">{row.label}<small>{row.saving || "Sale price"}{row.min === 10 && <span className="dl-best">Best price</span>}</small></th>
                  <td><span className="dl-t" aria-hidden="true"><span style={{ width: `${(row.each / size.price) * 100}%` }} /></span><span className="dl-p tnum">{money(row.each)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="dl-hint">Applied in the cart. <a href={`${product.url}?qty=${quantity}`}>See {product.name}</a>.</p>
        </div>
      </div>
    </>
  );
}

const STEP = {
  shipping: ["Free 2-Day Air", "shipping on your order, applied at checkout.", "/shipping", "Shipping policy"],
  bac: ["Free 30 mL bacteriostatic water", "added to your cart for you.", "/product/bacteriostatic-water", "See the product"],
  "next-day": ["Free next business day shipping", "in place of 2-Day Air.", "/shipping", "Shipping policy"],
};
const SLIDER_MAX = 1000;

function Ladder() {
  const [total, setTotal] = useState(250);
  const reached = earned(total);
  const next = nextReward(total);
  return (
    <div className="dl-ladder">
      <div className="dl-ladder-top">
        <div>
          <label htmlFor="deals-total">Your order total</label>
          <output className="dl-cart-amt tnum" htmlFor="deals-total">{whole(total)}</output>
        </div>
        <p className="dl-next" id="deals-next" aria-live="polite">
          {next ? `Add ${whole(next.at - total)} for ${next.title}` : "You have earned every reward"}
        </p>
      </div>
      <div className="dl-rail">
        <input
          id="deals-total" type="range" min="0" max={SLIDER_MAX} step="10" value={total} aria-describedby="deals-next"
          aria-valuetext={whole(total)} style={{ "--f": `${(total / SLIDER_MAX) * 100}%` }}
          onChange={(event) => setTotal(Number(event.target.value))}
        />
      </div>
      <div className="dl-marks" aria-hidden="true">
        {REWARDS.map(({ at }) => <span key={at} className={`dl-mk${total >= at ? " dl-on" : ""}`} style={{ left: `${(at / SLIDER_MAX) * 100}%` }}>${at}</span>)}
      </div>
      <div className="dl-perks">
        {REWARDS.map((reward) => {
          const [title, text, href, link] = STEP[reward.key];
          return (
            <div key={reward.key} className={`dl-perk${reached.includes(reward) ? " dl-on" : ""}`}>
              <span className="dl-st" aria-hidden="true"><Check size={14} /></span>
              <p className="dl-amt">${reward.at}+</p>
              <h3>{title}</h3>
              <p>Orders of ${reward.at} or more get {title.replace(/^F/, "f")} {text}</p>
              <a href={href}>{link}</a>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TERMS = [[/monthly/, "for 3 months"], [/yearly/, "per year"], [/lifetime/, "for lifetime"]];

function MembershipPerk() {
  const plans = TERMS.map(([pattern, term]) => {
    const plan = memberships.find((entry) => pattern.test(entry.id));
    return plan?.sizes[0]?.price > 0 ? `${whole(plan.sizes[0].price)} ${term}` : null;
  }).filter(Boolean);
  return (
    <div className="dl-perk-big">
      <span className="dl-bi" aria-hidden="true"><IdCard size={26} /></span>
      <div>
        <p className="dl-amt">20% off</p>
        <h3>Membership on every order</h3>
        <p>Members get 20% off every order sitewide.{plans.length === 3 && ` Plans cost ${plans[0]}, ${plans[1]}, or ${plans[2]}.`}</p>
        <a href="/membership">See membership plans</a>
      </div>
    </div>
  );
}

const day = (value) =>
  new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

export default function DealsPage() {
  const now = useNow(30_000);
  const live = promoLive(now);
  const [filter, setFilter] = useState("all");
  const [withCode, setWithCode] = useState(false);
  const sale = saleSummary(products);
  const cards = dealProducts(products);
  const inGroup = (group) => cards.filter((product) => dealGroup(product) === group).length;
  const filters = [
    ["all", "All deals", cards.length + (live ? 2 : 1)],
    ...Object.entries(GROUP_NAMES).map(([group, name]) => [group, name, inGroup(group)]),
    ["volume", "Volume pricing", 1],
    ...(live ? [["ending", "Ending soon", 1]] : []),
  ].filter(([, , count]) => count > 0);
  // The code can end while its filter is chosen.
  const chosen = filters.find(([id]) => id === filter) || filters[0];
  const active = chosen[0];
  const shows = (id) => active === "all" || active === id;
  const group = Object.hasOwn(GROUP_NAMES, active);
  const updated = catalogMeta.fetchedAt ? day(catalogMeta.fetchedAt) : null;

  return (
    <div className="dl">
      <section className="dl-hero" aria-labelledby="deals-h">
        <div className="wrap">
          <nav className="dl-crumb" aria-label="Breadcrumb"><a href="/">Home</a> / Deals</nav>
          <div className="dl-hero-grid">
            <div>
              {updated && (
                <p className="dl-eyebrow"><span className="dl-dot" aria-hidden="true"><Mountain size={15} /></span><span className="dl-live-dot" aria-hidden="true" />Prices updated {updated}</p>
              )}
              <h1 id="deals-h">Peak Lab Peptides <span className="dl-blue">Deals</span></h1>
              <p className="dl-lede">
                Every current Peak Lab Peptides offer on one page.
                {sale && <> The {PROMO.tag} marks <b>{sale.products} products down, {sale.from === sale.to ? `at ${sale.to}% off` : `from ${sale.from}% to ${sale.to}% off`}</b>{live ? "" : "."}</>}
                {sale && live && <>, and code <b>{CODE}</b> takes an extra {CODE_PERCENT}% off the sale price.</>}
              </p>
              <p className="dl-updated">Prices in U.S. dollars. <a href="#price-policy">How our prices work</a>.</p>
              <div className="dl-hero-cta">
                <a className="btn btn-ink" href="#current-deals">See current deals <ArrowRight size={17} aria-hidden="true" /></a>
                <a className="btn btn-line" href="/shop">Shop all products</a>
              </div>
              <ul className="dl-trust">
                <li><span className="dl-ti" aria-hidden="true"><FlaskConical size={18} /></span>Third-party tested</li>
                <li><span className="dl-ti" aria-hidden="true"><Truck size={18} /></span>Ships same day before 6pm ET, Mon to Fri</li>
                <li><span className="dl-ti" aria-hidden="true"><Gift size={18} /></span>Free 2-Day Air at {whole(FREE_SHIPPING)}+</li>
              </ul>
            </div>
            <SavingsStack live={live} />
          </div>
        </div>
      </section>

      <div className="dl-filters">
        <div className="wrap">
          <div className="dl-chips" role="group" aria-label="Filter deals">
            {filters.map(([id, name, count]) => (
              <button key={id} className="dl-chip" type="button" aria-pressed={id === active} onClick={() => setFilter(id)}>
                {name}<span className="dl-n">{count}</span>
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">Showing {chosen[1]}: {chosen[2]}</p>
          {live && (
            <label className="dl-toggle">
              <span>Show prices with {CODE}</span>
              <input type="checkbox" checked={withCode} onChange={(event) => setWithCode(event.target.checked)} />
              <span className="dl-sw" aria-hidden="true" />
            </label>
          )}
        </div>
      </div>

      <section className="dl-block" id="current-deals" aria-labelledby="current-h" hidden={!(active === "all" || group)}>
        <div className="wrap">
          {sale && (
            <>
              <div className="dl-sec-head">
                <div>
                  <span className="dl-kicker">{PROMO.tag}</span>
                  <h2 id="current-h">{PROMO.tag} prices on {sale.products} products</h2>
                  <p>Each card shows the price you pay today, the regular price, and your saving. These are a selection, and the <a href="/shop">shop page</a> lists every product.</p>
                </div>
              </div>
              {active === "all" && <Featured sale={sale} live={live} />}
            </>
          )}
          <div className="dl-grid">
            {cards.filter((product) => !group || dealGroup(product) === active).map((product) => (
              <DealCard key={product.id} product={product} showCode={live && withCode} />
            ))}
          </div>
          {live && withCode && <p className="dl-hint mt-4">{CODE} prices are estimates for one vial. Your cart shows the final total.</p>}
        </div>
      </section>

      {live && shows("ending") && (
        <section className="dl-block" id="codes" aria-labelledby="codes-h">
          <div className="wrap">
            <div className="dl-sec-head">
              <div>
                <span className="dl-kicker">Codes</span>
                <h2 id="codes-h">Promo code</h2>
                <p>Copy the code here, then paste it in the discount code box in your cart.</p>
              </div>
            </div>
            <Ticket />
          </div>
        </section>
      )}

      {shows("volume") && (
        <section className="dl-block" id="volume" aria-labelledby="volume-h"><div className="wrap"><Volume /></div></section>
      )}

      <section className="dl-block dl-white" id="never-end" aria-labelledby="never-h">
        <div className="wrap">
          <div className="dl-sec-head">
            <div>
              <span className="dl-kicker">Always on</span>
              <h2 id="never-h">Savings that stay after the {PROMO.tag}</h2>
              <p>Slide to your order total to see what it earns.</p>
            </div>
          </div>
          <Ladder />
          <div className="dl-perk-2">
            <MembershipPerk />
            <div className="dl-perk-big">
              <span className="dl-bi" aria-hidden="true"><Star size={26} /></span>
              <div>
                <p className="dl-amt">100 = $1</p>
                <h3>Peak Lab Rewards points</h3>
                <p>You earn 500 points per $100 paid by Zelle, or 200 per $100 paid by credit card. Points apply at checkout once you reach 1,000, and they expire 90 days after you earn them.</p>
                <a href="/rewards">How Rewards work</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="dl-block" id="price-policy" aria-label="How our prices work, and ended codes">
        <div className="wrap dl-two">
          <div className="dl-panel">
            <h2>How our prices work</h2>
            <p>The crossed-out price on this page is the regular price listed for that product in our store.</p>
            {live && <p>Code {CODE} stops working at the end of {PROMO.endsDay}, Pacific time.</p>}
            <p>One promo code applies per order, and codes do not combine with volume pricing or 10-vial kits. Your cart always shows the final total.</p>
          </div>
          <div className="dl-panel">
            <h2>Ended promo codes</h2>
            <ul className="dl-ended-list">
              {endedCodes(now).map((item) => (
                <li key={item.code} className="dl-void">
                  <s className="dl-vc">{item.code}</s>
                  <span className="dl-vt"><b>{item.offer}</b>Ended {item.ended}.</span>
                  <span className="dl-stamp" aria-hidden="true">ENDED</span>
                </li>
              ))}
            </ul>
            <p className="dl-hint">An ended code no longer works at checkout.</p>
          </div>
        </div>
      </section>

      <section className="dl-block dl-faq" aria-labelledby="deals-faq-h">
        <div className="wrap dl-faq-grid">
          <div className="dl-faq-side">
            <span className="dl-kicker">FAQ</span>
            <h2 id="deals-faq-h">Questions about Peak Lab Peptides deals</h2>
            <p>Still have a question? Call <a href="tel:+16055242800">605-524-2800</a> or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
          </div>
          <div>
            {dealQuestions(now).map(([question, answer], index) => (
              <details key={question} open={index === 0}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
