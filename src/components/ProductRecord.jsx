import React, { useState } from "react";
import { ArrowRight, ArrowUpRight, FileText, Plus, ShieldCheck } from "lucide-react";
import { certificatesFor, issuedOn } from "../data/certificates";

const CATEGORY = {
  glps: "GLPs",
  peptides: "Peptides",
  blends: "Blends",
  sprays: "Research atomizers",
  supplies: "Supplies",
};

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

function ProductInfo({ product, count }) {
  const [tab, setTab] = useState("record");
  const powder = product.form === "Lyophilised powder";
  const tabs = [
    ["record", "Product record"],
    ["storage", "Storage and handling"],
    ...(product.coa ? [["documents", "Documentation"]] : []),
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
        {tab === "documents" && (
          <>
            <h2 className="record-title">Documentation</h2>
            <p className="pt-3 leading-relaxed text-muted">
              {count
                ? "Each batch certificate lists HPLC purity, identity by mass spectrometry, the lot and the date it was issued."
                : "No batch certificate has been filed for this product yet. Contact us for the most recent comparable report."}
            </p>
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
              <a href="/verify" className="text-link">Verify a batch</a>
              <a href="/peak-lab-standard" className="text-link">How we test</a>
              {!count && <a href="/contact" className="text-link">Contact us</a>}
            </p>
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

function CertificateTable({ product, records }) {
  return (
    <section
      id="certificates"
      aria-labelledby="certificates-heading"
      className="min-w-0 scroll-mt-28 overflow-hidden rounded-[22px] border border-ink/10 bg-white"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-5 pt-6 sm:px-7">
        <div>
          <h2 id="certificates-heading" className="record-title">Certificates of analysis</h2>
          <p className="mt-1 text-[14.5px] text-muted">{product.name}</p>
        </div>
        <span className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-white">
          {records.length} on file
        </span>
      </header>

      {records.length ? (
        <table className="coa-table">
          <caption className="sr-only">Batch certificates for {product.name}, newest first</caption>
          <thead>
            <tr>
              <th scope="col">Lot</th>
              <th scope="col">Issued</th>
              <th scope="col">Purity</th>
              <th scope="col">Laboratory</th>
              <th scope="col"><span className="sr-only">File</span></th>
            </tr>
          </thead>
          <tbody>
            {records.map((record, index) => (
              <tr key={record.batch}>
                <th scope="row">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    {record.batch}
                    {index === 0 && <span className="coa-current">Current</span>}
                  </span>
                  <small>{record.tested} tested</small>
                </th>
                <td data-label="Issued">{issuedOn(record)}</td>
                <td data-label="Purity" className="!font-bold !text-ink">{record.purity}</td>
                <td data-label="Laboratory">
                  <span>
                    Bioviridian
                    <small>HPLC + MS</small>
                  </span>
                </td>
                <td>
                  <a
                    href={record.file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ink !px-4 !py-2.5"
                    aria-label={`View certificate ${record.batch} (opens in a new tab)`}
                  >
                    View
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="border-t border-ink/10 px-5 py-12 text-center">
          <FileText size={28} className="mx-auto text-blue-deep" aria-hidden="true" />
          <p className="mx-auto mt-3 max-w-[36ch] text-muted">
            No batch certificate has been filed for this product yet.
          </p>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-ink/10 px-5 py-4 text-[14px] text-muted sm:px-7">
        <span className="flex items-center gap-2">
          <ShieldCheck size={17} className="shrink-0 text-blue-deep" aria-hidden="true" />
          Published exactly as the lab issued them.
        </span>
        <a href="/coa" className="text-link inline-flex items-center gap-1.5">
          All certificates <ArrowRight size={14} aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}

// Below the buy area: product details on the left, every certificate on the right.
export default function ProductRecord({ product }) {
  const records = certificatesFor(product.id);
  return (
    <section className="bg-ground py-12 md:py-16" aria-label={`${product.name} details and certificates`}>
      <div
        className={`wrap grid items-start gap-6 lg:gap-8 ${
          product.coa ? "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "max-w-3xl"
        }`}
      >
        <ProductInfo product={product} count={records.length} />
        {product.coa && <CertificateTable product={product} records={records} />}
      </div>
    </section>
  );
}
