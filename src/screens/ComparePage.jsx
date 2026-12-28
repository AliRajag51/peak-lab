import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, BadgeCheck, Dna, Download, Ellipsis, FileText, FlaskConical, Link2, Plus, Printer, Search, Snowflake, Star, Tag, X,
} from "lucide-react";
import { useSearch } from "../router";
import { useSite } from "../SiteContext";
import { copyText } from "../copyText";
import { money, products } from "../data/products";
import { certificatesFor, issuedOn } from "../data/certificates";
import {
  COMPARE_QUESTIONS, GROUPS, MAX_COMPARED, NOT_PUBLISHED, compareItems, isSame, readCompared, toCsv, topValues, valueOf,
} from "../data/compare";
import { BusyLabel } from "../components/Busy";
import { EMAIL } from "../components/PageKit";

/*
 * Research peptides side by side (client's design, 28 Dec 2026). The choice lives in the
 * address (?compounds=a,b,c), so a comparison can be shared. Values: src/data/compare.js.
 */

const ICONS = { identity: Dna, lot: FlaskConical, storage: Snowflake, documents: FileText, price: Tag };
const SLOTS = [...Array(MAX_COMPARED).keys()];

const TESTS = [
  ["HPLC", "Purity", "RP-HPLC, % peak area", true],
  ["MS", "Identity", "LC-MS/MS or MALDI-MS, by lot", true],
  ["LAL", "Endotoxin screen", "Limulus amebocyte lysate", false],
  ["STR", "Sterility screen", "Listed in the 5X QC panel", false],
  ["ICP", "Heavy metals", "ICP-MS", false],
];

function Value({ row, item, items, top }) {
  const text = row.get(item);
  if (!text) return <span className="cp-missing">{NOT_PUBLISHED}</span>;
  const best = top[row.kind]?.has(item.id) && (
    <span className="cp-best"><Star size={11} aria-hidden="true" />{row.kind === "purity" ? "Highest" : "Lowest"}</span>
  );
  if (row.kind === "purity") {
    const floor = items.every((entry) => !entry.purityValue || entry.purityValue >= 99.5) ? 99.5 : 99;
    const share = Math.min(100, Math.max(4, ((item.purityValue - floor) / (100 - floor)) * 100));
    return (
      <>
        <span className="cp-val-big">{text}</span>{best}
        <span className="cp-meter" aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
        <span className="cp-scale" aria-hidden="true">Bar scale {floor}% to 100%</span>
      </>
    );
  }
  if (row.kind === "perMg") {
    const share = Math.max(4, (item.perMg / Math.max(...items.map((entry) => entry.perMg))) * 100);
    return (
      <>
        <span className="cp-val-big">{money(item.perMg)}</span> <span className="cp-unit">per mg</span>{best}
        <span className="cp-meter" aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
      </>
    );
  }
  if (row.kind === "check" || (row.kind === "stock" && item.inStock)) {
    return <span className="cp-chk"><BadgeCheck size={16} aria-hidden="true" />{text}</span>;
  }
  if (row.kind === "coa") {
    return <a className="cp-doc" href={item.coa}><FileText size={16} aria-hidden="true" /><span>Open COA<small>{text}</small></span></a>;
  }
  return row.mono ? <span className="cp-mono">{text}</span> : text;
}

function RowLabel({ row, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="cp-lab-wrap">
        {row.label}
        {row.help && (
          <button className="cp-info" type="button" aria-expanded={open} aria-label={`What does ${row.label} mean?`} onClick={() => setOpen(!open)}>?</button>
        )}
        {children}
      </span>
      {row.help && open && <span className="cp-defn">{row.help}</span>}
    </>
  );
}

function GroupButton({ group, count, open, onToggle }) {
  const Icon = ICONS[group.id];
  return (
    <button className="cp-grp-btn" type="button" aria-expanded={open} onClick={onToggle}>
      <span className="cp-gi" aria-hidden="true"><Icon size={16} /></span>
      {group.name}
      <span className="cp-n">{count} {count === 1 ? "row" : "rows"}</span>
      <span className="cp-chev" aria-hidden="true" />
    </button>
  );
}

function ShareMenu({ items, ids }) {
  const { setToast } = useSite();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => !box.current?.contains(event.target) && setOpen(false);
    const escape = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("click", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const share = async () => {
    const ok = await copyText(`${location.origin}/compare?compounds=${ids.join(",")}`);
    setToast(ok ? { message: "Link copied. It opens this exact comparison." } : { error: true, message: "Copying is blocked here. The address bar holds the link." });
  };
  const download = () => {
    const link = document.createElement("a");
    // The mark at the start tells Excel the file is UTF-8 (−20°C).
    link.href = URL.createObjectURL(new Blob(["\ufeff", toCsv(items)], { type: "text/csv;charset=utf-8" }));
    link.download = "peak-lab-compare.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const actions = [
    [Link2, "Copy link to this comparison", share],
    [Download, "Download this table (CSV)", download],
    [Printer, "Print this table", () => window.print()],
  ];
  return (
    <div className="cp-more" ref={box}>
      <button className="btn btn-line" type="button" aria-expanded={open} aria-controls="compare-share" aria-label="Share and export" onClick={() => setOpen(!open)}>
        <Ellipsis size={18} aria-hidden="true" /><span className="cp-dk">Share and export</span>
      </button>
      <div className="cp-menu" id="compare-share" hidden={!open}>
        {actions.map(([Icon, label, run]) => (
          <button key={label} type="button" onClick={() => { setOpen(false); run(); }}><Icon size={18} aria-hidden="true" />{label}</button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, short, checked, onChange }) {
  return (
    <label className="cp-toggle">
      <span><span className="cp-dk">{label}</span><span className="cp-mb" aria-hidden="true">{short}</span></span>
      <input type="checkbox" checked={checked} aria-label={label} onChange={(event) => onChange(event.target.checked)} />
      <span className="cp-sw" aria-hidden="true" />
    </label>
  );
}

function ColumnHead({ item, slot, onRemove, only }) {
  const { add, adding } = useSite();
  const busy = adding.includes(item.productId);
  return (
    <div className="cp-ph-card">
      <div className="cp-ph-top">
        <img src={item.image} alt="" width="60" height="60" />
        <div>
          <a className="cp-ph-name" href={item.url}><span className="cp-ph-slot" aria-hidden="true">{slot}</span>{item.name}</a>
          <span className="cp-ph-meta">{item.size} · {money(item.price)}</span>
        </div>
      </div>
      <div className="cp-ph-actions">
        <button type="button" className="btn btn-ink" disabled={busy || !item.inStock} aria-busy={busy || undefined} aria-label={`Add ${item.name} to cart`} onClick={() => add(item.productId, item.cartSize, 1)}>
          <BusyLabel busy={busy} text="Adding">{item.inStock ? "Add to Cart" : "Out of stock"}</BusyLabel>
        </button>
      </div>
      {!only && <button className="cp-ph-x" type="button" aria-label={`Remove ${item.name}`} onClick={onRemove}><X size={14} aria-hidden="true" /></button>}
    </div>
  );
}

export default function ComparePage() {
  const search = useSearch();
  const { setToast } = useSite();
  const all = useMemo(
    () => compareItems(products, (id) => certificatesFor(id).find((record) => record.latest), issuedOn),
    [],
  );
  const [ids, setIds] = useState(() => readCompared(search.get("compounds"), all));
  const [query, setQuery] = useState("");
  const [diffOnly, setDiffOnly] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const [closed, setClosed] = useState([]);
  const tray = useRef(null);
  const searchBox = useRef(null);

  const items = ids.map((id) => all.find((item) => item.id === id));
  const top = highlight ? topValues(items) : {};
  const wanted = query.trim().toLowerCase();
  const tiles = all.filter((item) => !wanted || item.name.toLowerCase().includes(wanted) || item.id.includes(wanted));
  const groups = GROUPS.map((group) => ({ ...group, rows: group.rows.filter((row) => !diffOnly || !isSame(row, items)) })).filter((group) => group.rows.length);
  const rowCount = GROUPS.flatMap((group) => group.rows).length;
  const same = GROUPS.flatMap((group) => group.rows).filter((row) => isSame(row, items)).length;
  const free = MAX_COMPARED - ids.length;

  const choose = (next) => {
    setIds(next);
    const params = new URLSearchParams(location.search);
    params.set("compounds", next.join(","));
    // Commas stay readable in the shared address.
    history.replaceState(history.state, "", `${location.pathname}?${params.toString().replace(/%2C/gi, ",")}`);
  };
  const toggle = (item) => {
    if (ids.includes(item.id)) {
      if (ids.length === 1) return setToast({ message: "Keep at least one compound in the comparison." });
      return choose(ids.filter((id) => id !== item.id));
    }
    if (!free) return setToast({ message: `You can compare ${MAX_COMPARED} at a time. Remove one first.` });
    choose([...ids, item.id]);
  };
  const goToPicker = () => {
    tray.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    searchBox.current?.focus({ preventScroll: true });
  };
  const flip = (id) => setClosed(closed.includes(id) ? closed.filter((entry) => entry !== id) : [...closed, id]);
  const jump = (id) => {
    setClosed(closed.filter((entry) => entry !== id));
    // Only one of the two (table on wide screens, cards on phones) is on the page's layout.
    const target = [`compare-${id}`, `compare-m-${id}`].map((name) => document.getElementById(name)).find((node) => node?.offsetParent);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="cp">
      <section className="cp-hero" aria-labelledby="compare-h">
        <div className="wrap">
          <nav className="cp-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>Compare specifications</span></nav>
          <div className="cp-hero-grid">
            <div>
              <h1 id="compare-h">Compare Research Peptide <span className="cp-blue">Specifications</span></h1>
              <p className="cp-lede">
                Compare vial size, lot purity, identity, storage, and price for the research peptides you select. Prices come from
                our store and test results from the Certificate of Analysis of the current lot.
              </p>
              <div className="cp-meta">
                <span><FlaskConical size={15} aria-hidden="true" />{all.length} compounds in the picker</span>
                <span><Tag size={15} aria-hidden="true" />Prices in USD</span>
              </div>
            </div>
            <aside className="cp-proof" aria-labelledby="compare-qc-h">
              <span className="cp-k">5X QC panel</span>
              <h2 id="compare-qc-h">What each lot record shows</h2>
              <ul className="cp-qc">
                {TESTS.map(([short, name, note, published]) => (
                  <li key={short}>
                    <span className="cp-qi" aria-hidden="true">{short}</span>
                    <span><b>{name}</b><small>{note}</small></span>
                    <span className={`cp-st ${published ? "cp-pub" : "cp-pend"}`}>{published ? "Published" : "Lot result not posted"}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {items.length > 0 && (
        <section className="cp-block cp-first" aria-labelledby="compare-picker-h">
          <div className="wrap">
            <div className="cp-tray" ref={tray}>
              <div className="cp-tray-head">
                <div>
                  <h2 id="compare-picker-h">Choose up to {MAX_COMPARED} compounds</h2>
                  <p>Tap a compound to add it. Tap it again to remove it.</p>
                </div>
                <div className="cp-tray-tools">
                  <label className="cp-search">
                    <span className="sr-only">Search compounds</span>
                    <Search size={16} aria-hidden="true" />
                    <input ref={searchBox} type="search" placeholder="Search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
                  </label>
                  <span className="cp-count" aria-live="polite">
                    {ids.length} of {MAX_COMPARED}
                    <span className="cp-dots" aria-hidden="true">{SLOTS.map((slot) => <i key={slot} className={slot < ids.length ? "cp-on" : ""} />)}</span>
                  </span>
                </div>
              </div>
              <div className="cp-tiles" role="group" aria-label="Compounds">
                {tiles.map((item) => {
                  const slot = ids.indexOf(item.id) + 1;
                  return (
                    <button key={item.id} type="button" className={`cp-tile${!slot && !free ? " cp-full" : ""}`} aria-pressed={slot > 0} onClick={() => toggle(item)}>
                      <img src={item.image} alt="" width="64" height="64" />
                      <span>
                        <b>{item.name}</b>
                        <small>{item.size} · {money(item.price)}</small>
                        {item.purity && <span className="cp-pur"><BadgeCheck size={13} aria-hidden="true" />{item.purity} purity</span>}
                      </span>
                      <span className="cp-slot" aria-hidden="true">{slot || ""}</span>
                    </button>
                  );
                })}
                {!tiles.length && <p className="cp-nores">No compound matches “{query.trim()}”.</p>}
              </div>
              <div className="cp-tray-foot">
                <span>{free ? `${free} ${free === 1 ? "spot" : "spots"} left in this comparison.` : `You have picked ${MAX_COMPARED}. Remove a compound to add another.`}</span>
                <button className="cp-linkbtn" type="button" onClick={() => { setQuery(""); choose(readCompared("", all)); }}>Reset to the default four</button>
              </div>
            </div>
          </div>

          <div className="cp-toolbar">
            <div className="wrap">
              <div className="cp-jump" role="group" aria-label="Jump to a section of the table">
                {groups.map((group) => <button key={group.id} type="button" onClick={() => jump(group.id)}>{group.short}</button>)}
              </div>
              <div className="cp-opts">
                <Toggle label="Differences only" short="Differences" checked={diffOnly} onChange={setDiffOnly} />
                <Toggle label="Highlight top values" short="Top values" checked={highlight} onChange={setHighlight} />
                <ShareMenu items={items} ids={ids} />
              </div>
            </div>
          </div>

          <div className="wrap">
            <p className="cp-diff-note" aria-live="polite">
              {items.length < 2
                ? "Add another compound to see where they differ."
                : diffOnly
                  ? `Showing ${rowCount - same} rows that differ. Hiding ${same} rows with the same value for every compound.`
                  : `${same} of ${rowCount} rows match across all ${items.length} compounds.`}
            </p>

            <div className="cp-matrix-wrap">
              <table className="cp-mx">
                <caption>Specifications of the selected research peptides</caption>
                <colgroup><col className="cp-lab" />{SLOTS.map((slot) => <col key={slot} />)}</colgroup>
                <thead>
                  <tr>
                    <th className="cp-corner" scope="col">Specification</th>
                    {SLOTS.map((slot) => items[slot] ? (
                      <th key={slot} scope="col"><ColumnHead item={items[slot]} slot={slot + 1} only={items.length === 1} onRemove={() => toggle(items[slot])} /></th>
                    ) : (
                      <td key={slot}><button className="cp-empty-col" type="button" onClick={goToPicker}><span className="cp-plus" aria-hidden="true"><Plus size={18} /></span>Add a compound</button></td>
                    ))}
                  </tr>
                </thead>
                {groups.map((group) => {
                  const open = !closed.includes(group.id);
                  return (
                    <tbody key={group.id} id={`compare-${group.id}`}>
                      <tr className="cp-grp"><th colSpan={MAX_COMPARED + 1} scope="rowgroup"><GroupButton group={group} count={group.rows.length} open={open} onToggle={() => flip(group.id)} /></th></tr>
                      {open && group.rows.map((row) => (
                        <tr key={row.key} className={`cp-r${isSame(row, items) ? " cp-same" : ""}`}>
                          <th scope="row"><RowLabel row={row} /></th>
                          {SLOTS.map((slot) => (
                            <td key={slot} className={items[slot] && top[row.kind]?.has(items[slot].id) ? "cp-win" : undefined}>
                              {items[slot] && <Value row={row} item={items[slot]} items={items} top={top} />}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  );
                })}
              </table>
            </div>

            <div className="cp-mstrip" style={{ "--n": Math.min(MAX_COMPARED, items.length + 1) }}>
              {items.map((item, index) => (
                <a key={item.id} className="cp-ms" href={item.url}><span className="cp-sl">{index + 1}</span><img src={item.image} alt="" /><span>{item.name}</span><small>{money(item.price)}</small></a>
              ))}
              {free > 0 && <button className="cp-ms cp-add" type="button" onClick={goToPicker}><Plus size={20} aria-hidden="true" />Add</button>}
            </div>
            <div className="cp-mcards">
              {groups.map((group) => {
                const open = !closed.includes(group.id);
                return (
                  <div key={group.id} className="cp-mgrp" id={`compare-m-${group.id}`}>
                    <GroupButton group={group} count={group.rows.length} open={open} onToggle={() => flip(group.id)} />
                    {open && group.rows.map((row) => {
                      const shared = isSame(row, items) && row.kind !== "coa";
                      return (
                        <div key={row.key} className={`cp-mrow${shared ? " cp-same" : ""}`}>
                          <div className="cp-mrow-l"><RowLabel row={row}>{shared && <span className="cp-same-tag">Same for all</span>}</RowLabel></div>
                          {shared ? <Value row={row} item={items[0]} items={items} top={{}} /> : (
                            <div className="cp-mvals">
                              {items.map((item, index) => (
                                <div key={item.id} className={`cp-mv${top[row.kind]?.has(item.id) ? " cp-win" : ""}`}>
                                  <span className="cp-sl" aria-hidden="true">{index + 1}</span>
                                  <span><span className="cp-nm">{item.name}</span><Value row={row} item={item} items={items} top={top} /></span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="cp-mx-foot">
              <div className="cp-legend">
                <span><span className="cp-best"><Star size={11} aria-hidden="true" />Top</span>Highest purity or lowest price per mg in this set</span>
                <span><span className="cp-missing">{NOT_PUBLISHED}</span>No result or document posted for this lot</span>
              </div>
              <span>For laboratory research use only. Not for human or animal use.</span>
            </div>
          </div>
        </section>
      )}

      <section className="cp-block cp-after" aria-labelledby="compare-method-h">
        <div className="wrap">
          <div className="cp-sec-head">
            <div>
              <span className="cp-kicker">Testing method</span>
              <h2 id="compare-method-h">How we test our research peptides</h2>
              <p>We work with an independent US laboratory to verify the purity and identity of our research peptides. You can open the original Certificate of Analysis (COA) for each lot from the comparison table.</p>
            </div>
          </div>
          <div className="cp-method">
            <div className="cp-mcard">
              <span className="cp-num">01 PURITY</span>
              <h3>RP-HPLC</h3>
              <svg className="cp-peak" viewBox="0 0 300 70" aria-hidden="true"><path className="cp-area" d="M0 66 L110 66 C125 66 128 6 140 6 C152 6 155 66 170 66 L300 66 Z" /><path d="M0 66 L60 66 C66 66 68 58 72 58 C76 58 78 66 84 66 L110 66 C125 66 128 6 140 6 C152 6 155 66 170 66 L220 66 C226 66 228 61 232 61 C236 61 238 66 244 66 L300 66" /></svg>
              <p>The lab measures peptide purity using RP-HPLC and reports the result as a percentage of peak area.</p>
            </div>
            <div className="cp-mcard">
              <span className="cp-num">02 IDENTITY</span>
              <h3>LC-MS/MS or MALDI-MS</h3>
              <svg className="cp-peak" viewBox="0 0 300 70" aria-hidden="true"><path d="M20 66 L20 50 M50 66 L50 40 M80 66 L80 58 M120 66 L120 30 M150 66 L150 6 M180 66 L180 36 M215 66 L215 54 M250 66 L250 44 M280 66 L280 60 M0 66 L300 66" /></svg>
              <p>To confirm compound identity, the lab uses LC-MS/MS or MALDI-MS, depending on the lot.</p>
            </div>
            <div className="cp-mcard">
              <span className="cp-num">03 RECORDS</span>
              <h3>Published lot results</h3>
              <p>We publish purity and identity for the lots you are comparing. Where we have not posted a lot result for endotoxins, sterility or heavy metals, the table says “{NOT_PUBLISHED}”.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="cp-block cp-faq" aria-labelledby="compare-faq-h">
        <div className="wrap cp-faq-grid">
          <div className="cp-faq-side">
            <span className="cp-kicker">FAQ</span>
            <h2 id="compare-faq-h">Common questions about comparing research peptides</h2>
            <p>Still have a question? Call <a href="tel:+16055242800">605-524-2800</a> or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
          </div>
          <div>
            {COMPARE_QUESTIONS.map(([question, answer], index) => (
              <details key={question} open={index === 0}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="cp-block cp-links-sec" aria-label="Full records">
        <div className="wrap cp-links">
          {[["/shop", FlaskConical, "Full research peptide catalog", "Every product and size"], ["/coa", FileText, "Certificate of Analysis library", "Lab results for every lot"], ["/deals", Tag, "Current deals", "Sale prices, codes and volume pricing"]].map(([href, Icon, name, note]) => (
            <a key={href} className="cp-lk" href={href}><span className="cp-li" aria-hidden="true"><Icon size={18} /></span><span>{name}<small>{note}</small></span><ArrowRight className="cp-ar" size={18} aria-hidden="true" /></a>
          ))}
        </div>
      </section>
    </div>
  );
}
