import React, { useContext, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Crown,
  FlaskConical,
  FileText,
  Handshake,
  LockKeyhole,
  Mail,
  Phone,
  RotateCcw,
  Scale,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { EMAIL, PageHead } from "../components/PageKit";
import { Place } from "../router";

// Policy text comes from the WordPress pages (/api/pages, src/lib/wp/pages.js) and
// loads only when its page opens; src/data/policies is the fallback copy.
// This file decides how it looks, never what it says.
// (Was Vite's import.meta.glob; spelled out for Next.js, still one lazy chunk per policy.)
const files = {
  "../data/policies/affiliate-terms.json": () => import("../data/policies/affiliate-terms.json").then((m) => m.default),
  "../data/policies/disclaimer.json": () => import("../data/policies/disclaimer.json").then((m) => m.default),
  "../data/policies/guarantee.json": () => import("../data/policies/guarantee.json").then((m) => m.default),
  "../data/policies/lifetime-membership.json": () => import("../data/policies/lifetime-membership.json").then((m) => m.default),
  "../data/policies/privacy.json": () => import("../data/policies/privacy.json").then((m) => m.default),
  "../data/policies/quality.json": () => import("../data/policies/quality.json").then((m) => m.default),
  "../data/policies/refunds.json": () => import("../data/policies/refunds.json").then((m) => m.default),
  "../data/policies/shipping.json": () => import("../data/policies/shipping.json").then((m) => m.default),
  "../data/policies/terms.json": () => import("../data/policies/terms.json").then((m) => m.default),
};

// page: [title, short name for the switcher, icon]
const PAGES = {
  terms: ["Terms & Conditions", "Terms", Scale],
  privacy: ["Privacy Policy", "Privacy", LockKeyhole],
  disclaimer: ["Disclaimer & Terms of Sale", "Disclaimer", FileText],
  refunds: ["Refund & Return Policy", "Refunds", RotateCcw],
  shipping: ["Shipping & Delivery Policy", "Shipping", Truck],
  guarantee: ["Purity Guarantee", "Guarantee", BadgeCheck],
  "affiliate-terms": ["Affiliate Terms and Conditions", "Affiliates", Handshake],
  "lifetime-membership": ["Peak Lab Peptides Lifetime Membership", null, Crown],
  quality: ["Peptide Purity Testing", null, FlaskConical],
};

export const POLICIES = Object.fromEntries(
  Object.entries(PAGES).map(([key, [title]]) => [key, title])
);

const anchor = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// WordPress addresses inside the text, as this site's pages.
const SITE_PATHS = {
  "/certificate-of-analysis/": "/coa", "/contact-us/": "/contact", "/my-account/": "/account", "/terms-of-use/": "/terms",
  "/privacy-policy-2/": "/privacy", "/refund_returns/": "/refunds", "/shipping-delivery-policy/": "/shipping", "/members/": "/membership",
};
const sitePath = (path) => SITE_PATHS[path.endsWith("/") ? path : `${path}/`] || path;

// Turns the support address and [text](/path) into links.
const linked = (text) =>
  text.split(/(support@peaklabpeptides\.com|\[[^\]]+\]\(\/[^)]*\))/).map((part, index) => {
    if (part === EMAIL) return <a key={index} href={`mailto:${EMAIL}`}>{EMAIL}</a>;
    const link = part.match(/^\[([^\]]+)\]\((.*)\)$/);
    return link ? <a key={index} href={sitePath(link[2])}>{link[1]}</a> : part;
  });

// "Contact Information: name, email" reads better with its label picked out.
function Labelled({ text }) {
  const [, label, rest] = text.match(/^([A-Z][^.:;]{2,45}:)(\s.+)$/) || [];
  return label ? (
    <>
      <strong>{label}</strong>
      {linked(rest)}
    </>
  ) : (
    linked(text)
  );
}

const shouted = (text) => {
  const letters = text.replace(/[^A-Za-z]/g, "");
  return letters.length > 12 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6;
};

// Groups the flat list of blocks into the shapes that are drawn.
function shape(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    const next = blocks[i + 1];
    // Short name-and-fact pairs become tiles; a lead-in to a list stays a heading.
    if (block.h3 && next?.p && next.p.length <= 90 && !next.p.endsWith(":")) {
      const last = out[out.length - 1];
      const pair = [block.h3, next.p];
      if (last?.pairs) last.pairs.push(pair);
      else out.push({ pairs: [pair] });
      i += 1;
    } else if (block.p && (block.p.startsWith("⚠") || shouted(block.p))) {
      // A short warning title carries the paragraph after it.
      const title = block.p.length < 45 && next?.p ? block.p : null;
      out.push({ alert: title ? next.p : block.p.replace(/^⚠\s*/, ""), title });
      if (title) i += 1;
    } else out.push(block);
  }
  return out;
}

function Block({ block }) {
  if (block.alert)
    return (
      <aside className="policy-alert">
        <TriangleAlert size={21} aria-hidden="true" />
        <div>
          {block.title && <strong>{block.title}</strong>}
          <p>{linked(block.alert)}</p>
        </div>
      </aside>
    );
  if (block.pairs)
    return (
      <dl className="policy-pairs" data-single={block.pairs.length === 1 || undefined}>
        {block.pairs.map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{linked(text)}</dd>
          </div>
        ))}
      </dl>
    );
  if (block.h3) return <h3>{block.h3}</h3>;
  if (block.ul)
    return (
      <ul>
        {block.ul.map((item) => (
          <li key={item}>
            <Labelled text={item} />
          </li>
        ))}
      </ul>
    );
  const definition = block.p.match(/^(“[^”]+”(?: or “[^”]+”)?)(\s(?:means|refers).+)$/);
  if (definition)
    return (
      <p className="policy-term">
        <strong>{definition[1]}</strong>
        {linked(definition[2])}
      </p>
    );
  return (
    <p>
      <Labelled text={block.p} />
    </p>
  );
}

// Splits a document into its dates line, opening text and headed sections.
function outline(blocks) {
  const intro = [];
  const sections = [];
  let dates = [];
  for (const block of blocks) {
    if (block.h2) {
      const [, number, title] = block.h2.match(/^(\d+)\.\s+(.*)$/) || [];
      sections.push({ id: anchor(block.h2), number, title: title || block.h2, blocks: [] });
    } else if (!sections.length && /^Effective Date:/.test(block.p || "")) {
      dates = block.p.split("·").map((part) => part.trim());
    } else (sections.length ? sections[sections.length - 1].blocks : intro).push(block);
  }
  return { dates, intro, sections };
}

// The section being read, for the menu beside the text.
function useCurrent(sections) {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    if (!sections.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        }),
      { rootMargin: "-18% 0px -72% 0px" }
    );
    sections.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [sections]);
  return current || sections[0]?.id;
}

function Contents({ sections, current }) {
  const list = useRef(null);

  // A long menu keeps the current section in view.
  useEffect(() => {
    const menu = list.current?.parentElement;
    const item = list.current?.querySelector("[aria-current]");
    if (item && menu.scrollHeight > menu.clientHeight)
      menu.scrollTo({ top: item.offsetTop - menu.clientHeight / 2, behavior: "smooth" });
  }, [current]);

  return (
    <ol ref={list}>
      {sections.map(({ id, number, title }) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={id === current ? "true" : undefined}>
            {number && <span className="tnum">{number}</span>}
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export default function PolicyPage({ name }) {
  // The text the server sent with this page; a policy opened from inside the site is read below.
  const sent = useContext(Place).content?.policy;
  const given = sent?.name === name;
  const [doc, setDoc] = useState(() => outline(given ? sent.blocks : []));
  const [title, short, Icon] = PAGES[name];
  const { dates, intro, sections } = doc;
  const current = useCurrent(sections);

  useEffect(() => {
    if (given) return undefined;
    let live = true;
    // The page's text as published on WordPress (/api/pages); the saved copy if that fails.
    fetch(`/api/pages/${name}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((page) => page.blocks)
      .catch(() => files[`../data/policies/${name}.json`]())
      .then((blocks) => {
        if (live) setDoc(outline(blocks));
      });
    return () => {
      live = false;
    };
  }, [name, given]);

  // The text arrives after the page, so a link to a section is followed here.
  useEffect(() => {
    if (sections.length && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [sections]);

  return (
    <>
      <PageHead title={title} icon={Icon}>
        {dates.length > 0 && (
          <ul className="policy-dates">
            {dates.map((item, index) => {
              const [label, ...value] = item.split(":");
              const Mark = index === dates.length - 1 ? Scale : CalendarDays;
              return (
                <li key={label}>
                  <Mark size={16} aria-hidden="true" />
                  <span>{label}:</span> <strong>{value.join(":").trim()}</strong>
                </li>
              );
            })}
          </ul>
        )}
      </PageHead>

      <div className="bg-ground pb-16 md:pb-24">
        {short && (
          <nav aria-label="Policies" className="policy-tabs">
            <div className="wrap">
              <ul>
                {Object.entries(PAGES)
                  .filter(([, [, label]]) => label)
                  .map(([key, [, label, Mark]]) => (
                    <li key={key}>
                      <a href={`/${key}`} aria-current={key === name ? "page" : undefined}>
                        <Mark size={17} aria-hidden="true" />
                        {label}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          </nav>
        )}

        <div
          className={`wrap grid items-start gap-6 pt-8 md:pt-12 ${
            sections.length > 1 ? "lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-10" : ""
          }`}
        >
          {sections.length > 1 && (
            <>
              <nav aria-label="On this page" className="toc hidden lg:block">
                <p>On this page</p>
                <Contents sections={sections} current={current} />
              </nav>
              <details className="toc lg:hidden">
                <summary>On this page</summary>
                <Contents sections={sections} />
              </details>
            </>
          )}

          <article className="policy">
            {intro.length > 0 && (
              <div className="policy-intro">
                {shape(intro).map((block, index) => (
                  <Block key={index} block={block} />
                ))}
              </div>
            )}
            {sections.map((section) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>
                  {section.number && <span className="tnum">{section.number}</span>}
                  {section.title}
                </h2>
                {shape(section.blocks).map((block, index) => (
                  <Block key={index} block={block} />
                ))}
              </section>
            ))}
            {sections.length > 0 && (
              <footer className="policy-help">
                <h2>Still have questions?</h2>
                <div>
                  <a href={`mailto:${EMAIL}`} className="btn btn-white">
                    <Mail size={16} aria-hidden="true" /> Email support
                  </a>
                  <a href="tel:6055242800" className="btn btn-ghost-light">
                    <Phone size={16} aria-hidden="true" /> <span className="tnum">605-524-2800</span>
                  </a>
                </div>
              </footer>
            )}
          </article>
        </div>
      </div>
    </>
  );
}
