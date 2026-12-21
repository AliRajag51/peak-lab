import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, FileCheck2, Plus, ShieldCheck } from "lucide-react";
import { certificatesFor, issuedOn } from "../data/certificates";

const CATEGORY = {
  glps: "GLPs",
  peptides: "Peptides",
  blends: "Blends",
  sprays: "Research atomizers",
  supplies: "Supplies",
};
const same = (a = "", b = "") => a.toLowerCase().replace(/\s+/g, "") === b.toLowerCase().replace(/\s+/g, "");

function Rows({ items }) {
  return (
    <dl className="divide-y divide-ink/[0.08] text-[14.5px]">
      {items
        .filter(([, value]) => value)
        .map(([name, value]) => (
          <div key={name} className="flex justify-between gap-5 py-3.5">
            <dt className="shrink-0 text-muted">{name}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function ProductInfo({ product }) {
  const [tab, setTab] = useState("record");
  const powder = product.form === "Lyophilised powder";
  const tabs = [
    ["record", "Product record"],
    ["storage", "Storage and handling"],
  ];

  return (
    <div className="min-w-0">
      <div className="filter-row mb-4" role="group" aria-label="Product information">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="filter-chip"
            aria-pressed={key === tab}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-[22px] border border-ink/10 bg-white p-5 sm:p-7">
        {tab === "record" && (
          <>
            <h2 className="record-title">Product record</h2>
            <Rows
              items={[
                ["Product", product.name],
                ["Category", CATEGORY[product.category]],
                ["Purity", product.purity],
                ["Current batch", product.batch],
                [product.sizes.length > 1 ? "Sizes" : "Size", product.sizes.map(({ size }) => size).join(", ")],
                ["Member price", product.member],
              ]}
            />
          </>
        )}
        {tab === "storage" && (
          <>
            <h2 className="record-title">Storage and handling</h2>
            <Rows
              items={[
                ["Form", product.form],
                ["Storage", product.storage],
                ["Once reconstituted", powder && "2–8°C (36–46°F)"],
                ["Intended use", product.coa && "Laboratory research only"],
              ]}
            />
          </>
        )}
      </div>

      {product.coa && (
        <details className="question mt-4 rounded-[18px] border border-ink/10 bg-white px-5">
          <summary>
            Research use and safety
            <Plus size={18} aria-hidden="true" />
          </summary>
          <p className="text-[14.5px]">
            For scientific and laboratory research only. Not intended for human or
            veterinary use, consumption, or any diagnostic or therapeutic purpose.
          </p>
        </details>
      )}
    </div>
  );
}

// Each certificate's results as label / value rows.
const resultRows = (record) =>
  [
    ["Identity", record.identity || record.method, record.method ? record.name : "", "Confirmed", true],
    ["Purity", record.method, record.purity, "Reported"],
    ["Net content", record.tested && `Labeled ${record.tested}`, record.content, "Reported"],
    ["Molecular weight", "", record.weight, "Reported"],
  ].filter(([, , value]) => value);

// After Rivn's product certificates: the selected size's report and its QC
// results, then every batch on a sliding rail.
function ProductCertificates({ product, records, size }) {
  const railRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [picked, setPicked] = useState(null);

  // Choosing another size on the buy panel shows that size's certificate.
  useEffect(() => setPicked(null), [size]);

  const updateEdges = () => {
    const rail = railRef.current;
    if (rail)
      setEdges({
        start: rail.scrollLeft < 2,
        end: rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2,
      });
  };
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(rail);
    updateEdges();
    return () => observer.disconnect();
  }, []);

  const move = (direction) => {
    const rail = railRef.current;
    const card = rail?.firstElementChild;
    rail?.scrollBy({
      left: direction * ((card?.getBoundingClientRect().width ?? 280) + 14),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  if (!records.length) {
    return (
      <div id="certificates" className="pcert-empty scroll-mt-28">
        <FileCheck2 size={30} aria-hidden="true" />
        <h2>Batch certificates</h2>
        <p>No lot-specific certificate is listed for {product.name} yet.</p>
        <a href="/coa">Browse the COA library</a>
      </div>
    );
  }

  const current =
    records.find((record) => record.batch === picked) ||
    records.find((record) => same(record.tested, size)) ||
    records[0];

  return (
    <div id="certificates" className="pcert scroll-mt-28">
      <header className="pcert-head">
        <h2>
          Verified <span className="grad-text">test results</span>
        </h2>
        <p>Review the laboratory results for each listed batch and open its original certificate.</p>
      </header>

      <div className="pcert-summary">
        <article className="pcert-featured">
          <div className="pcert-lab">
            <ShieldCheck size={24} aria-hidden="true" />
            <div>
              <strong>{current.lab || "Laboratory"}</strong>
              <span>Certificate of Analysis</span>
            </div>
          </div>
          <div className="pcert-purity">
            <strong className="grad-text">{current.purity}</strong>
            <span>Purity · HPLC</span>
          </div>
          <dl className="pcert-facts">
            <div><dt>Lot</dt><dd>{current.batch}</dd></div>
            <div><dt>Tested</dt><dd>{issuedOn(current)}</dd></div>
            {current.tested && <div><dt>Labeled</dt><dd>{current.tested}</dd></div>}
            {current.content && <div><dt>Measured</dt><dd>{current.content}</dd></div>}
          </dl>
          <a href={current.url} className="pcert-doc">
            View certificate <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </article>

        <section className="pcert-panel" aria-label="Batch QC results">
          <h3>Batch QC results</h3>
          {resultRows(current).map(([label, method, value, status, pass]) => (
            <div className="pcert-result" key={label}>
              <span>
                {label}
                {method && <small>{method}</small>}
              </span>
              <strong>{value}</strong>
              <em data-pass={pass || undefined}>{status}</em>
            </div>
          ))}
          {current.code && (
            <div className="pcert-result">
              <span>
                Lab verification
                {current.lab && <small>{current.lab}</small>}
              </span>
              <strong>{current.code}</strong>
              <em>On file</em>
            </div>
          )}
          <p>See the original certificate for assay methods, specifications, and reporting limits.</p>
        </section>
      </div>

      <section className="pcert-history" aria-label="Every batch on record">
        <h3>Every batch on record</h3>
        <p>Match the lot on your vial to its certificate.</p>
        <div className="pcert-controls">
          <button type="button" aria-label="Previous batches" disabled={edges.start} onClick={() => move(-1)}>
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next batches" disabled={edges.end} onClick={() => move(1)}>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="pcert-rail" ref={railRef} onScroll={updateEdges} tabIndex={0} aria-label="Batch certificates">
          {records.map((record, index) => (
            <article className="pcert-batch" data-selected={record === current || undefined} key={record.batch}>
              <header>
                <h4>{record.name}</h4>
                {record === current ? <span>Selected</span> : index === 0 && <span data-new>Newest</span>}
              </header>
              <p className="pcert-lot">
                Lot {record.batch} · {issuedOn(record)}
              </p>
              <strong className="grad-text">{record.purity}</strong>
              <small>Reported purity</small>
              <dl>
                {resultRows(record).map(([label, method, value]) => (
                  <div key={label}>
                    <dt>{method && label !== "Net content" ? `${label} (${method})` : label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
                {record.lab && <div><dt>Laboratory</dt><dd>{record.lab}</dd></div>}
              </dl>
              <button
                type="button"
                className="pcert-review"
                onClick={() => {
                  setPicked(record.batch);
                  document.getElementById("certificates")?.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  });
                }}
              >
                Review this batch
              </button>
              <a href={record.url} className="pcert-doc">
                View certificate <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <footer className="pcert-foot">
        <span>
          <ShieldCheck size={17} aria-hidden="true" />
          Published exactly as the lab issued them.
        </span>
        <a href="/coa" className="text-link inline-flex items-center gap-1.5">
          All certificates <ArrowRight size={14} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}

// Below the buy area: the certificates across the full width, then the product record.
export default function ProductRecord({ product, size }) {
  const records = certificatesFor(product.id);
  return (
    <section className="bg-ground py-12 md:py-16" aria-label={`${product.name} certificates and details`}>
      <div className="wrap grid gap-8">
        {product.coa && <ProductCertificates product={product} records={records} size={size} />}
        <div className="max-w-3xl">
          <ProductInfo product={product} />
        </div>
      </div>
    </section>
  );
}
