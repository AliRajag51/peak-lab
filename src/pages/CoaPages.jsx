import React, { useState } from "react";
import { FileCheck, Search } from "lucide-react";
import { certificates, certificatesFor } from "../data/certificates";
import { findOrder } from "../orders";
import { EMAIL, PageHead } from "../components/PageKit";

const TYPES = ["All", "Single Peptide", "Blend", "Liquid"];
const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

function Certificate({ item }) {
  return (
    <li>
      <a
        href={item.file}
        target="_blank"
        rel="noopener noreferrer"
        className="coa-card"
        aria-label={`View certificate for ${item.name}, batch ${item.batch} (opens in a new tab)`}
      >
        <img src={item.file} alt="" loading="lazy" />
        <span className="flex min-w-0 flex-1 flex-col p-4">
          <strong className="text-[16px] leading-snug">{item.name}</strong>
          <span className="tnum mt-1 text-[13px] text-muted">{item.batch}</span>
          <span className="mt-3 flex items-center justify-between gap-2 text-[14px]">
            <span className="tnum font-bold">{item.purity} pure</span>
            <span className="font-semibold text-blue-deep underline underline-offset-4">View COA</span>
          </span>
        </span>
      </a>
    </li>
  );
}

export function CoaPage() {
  const [type, setType] = useState("All");
  const [query, setQuery] = useState("");
  const shown = certificates.filter(
    (item) =>
      (type === "All" || item.type === type) &&
      plain(item.name + item.batch).includes(plain(query))
  );

  return (
    <>
      <PageHead title="Certificate of Analysis.">
        Every product tested by an independent third-party laboratory. Results published
        here — unedited, unfiltered, as issued.
      </PageHead>
      <section className="wrap py-8 md:py-10" aria-label="Certificates">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="filter-row" role="group" aria-label="Filter by type">
            {TYPES.map((name) => (
              <button
                key={name}
                type="button"
                className="filter-chip"
                aria-pressed={name === type}
                onClick={() => setType(name)}
              >
                {name === "All" ? name : `${name}s`}
              </button>
            ))}
          </div>
          <label className="search-field w-full md:w-72">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search by product or batch number</span>
            <input
              type="search"
              placeholder="Product or batch number"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <p className="mb-4 mt-6 text-[14px] text-muted" aria-live="polite">
          {shown.length} {shown.length === 1 ? "report" : "reports"}
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {shown.map((item) => (
            <Certificate key={item.batch} item={item} />
          ))}
        </ul>
        <div className="prose-text mt-14">
          <h2 className="h-section mb-4 text-ink">Why we publish everything</h2>
          <p>
            Buyers deserve the actual data. Every report is issued by an independent
            third-party laboratory and published here exactly as received — no
            cherry-picking, no modifications.
          </p>
          <h2 className="h-section mb-4 mt-12 text-ink">About these reports</h2>
          <p>
            COA availability varies by product and batch. Some batches have complete
            third-party documentation published above; others may be in queue for testing or
            awaiting laboratory processing. The reports on this page are issued by
            independent third-party laboratories and posted exactly as received.
          </p>
          <p>
            If a COA isn’t available for the specific batch you received, our{" "}
            <a href={`mailto:${EMAIL}`}>support team</a> can provide documentation for the
            most recent comparable batch on request.
          </p>
        </div>
      </section>
    </>
  );
}

export function VerifyPage() {
  const byBatch = (batch) =>
    certificates.find((item) => plain(item.batch) === plain(batch)) || "missing";
  const startBatch = new URLSearchParams(location.search).get("batch") || "";
  const [result, setResult] = useState(() => (startBatch ? byBatch(startBatch) : null));
  const [fromOrder, setFromOrder] = useState(null);

  const submit = (event) => {
    event.preventDefault();
    setResult(byBatch(new FormData(event.currentTarget).get("batch")));
  };
  const submitOrder = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const order = findOrder(form.get("order"), form.get("email"));
    const ids = new Set(order?.lines.map((line) => line.key.split("|")[0]));
    setFromOrder([...ids].flatMap(certificatesFor));
  };

  return (
    <>
      <PageHead title="Verify Your Batch">
        Enter your batch number or order details to view your Certificate of Analysis.
      </PageHead>
      <section className="wrap py-10 md:py-14" aria-label="Batch lookup">
        <h2 className="record-title">Lookup by Batch Number</h2>
        <p className="mb-4 mt-1 text-muted">
          Enter the batch number printed on your packing slip or product label.
        </p>
        <form onSubmit={submit} className="grid max-w-[620px] items-end gap-3 sm:grid-cols-[1fr_auto]">
          <label className="field">
            <span>Batch Number</span>
            <input name="batch" required defaultValue={startBatch} placeholder="BC-202607-001" autoComplete="off" />
          </label>
          <button type="submit" className="btn btn-ink min-h-[48px]">Verify Batch</button>
        </form>
        <div aria-live="polite" className="mt-8">
          {result === "missing" && (
            <p className="preview-note max-w-[620px]">
              We don't have a certificate under that number. Check it against your vial,
              or <a href="/coa" className="font-semibold underline">browse all certificates</a>.
            </p>
          )}
          {result && result !== "missing" && (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div>
                <h2 className="h-section flex items-center gap-3">
                  <FileCheck size={34} className="shrink-0 text-blue-deep" aria-hidden="true" />
                  {result.name}
                </h2>
                <dl className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                  {[
                    ["Batch", result.batch],
                    ["Purity", result.purity],
                    ["Method", "HPLC + MS"],
                    ["Lab", "Bioviridian"],
                  ].map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4 py-3.5">
                      <dt className="text-muted">{key}</dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                <a href={result.file} target="_blank" rel="noopener noreferrer" className="btn btn-ink mt-6">
                  Open full certificate
                </a>
              </div>
              <img
                src={result.file}
                alt={`Certificate of analysis for ${result.name}, batch ${result.batch}`}
                className="w-full rounded-2xl border border-ink/10"
              />
            </div>
          )}
        </div>

        <h2 className="record-title mt-12">Lookup by Order</h2>
        <p className="mb-4 mt-1 text-muted">We'll find all COAs for the products in your order.</p>
        <form onSubmit={submitOrder} className="grid max-w-[820px] items-end gap-3 sm:grid-cols-[1fr_1.3fr_auto]">
          <label className="field">
            <span>Order Number</span>
            <input name="order" required placeholder="PL-123456" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email Address</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <button type="submit" className="btn btn-ink min-h-[48px]">Find My COAs</button>
        </form>
        <div aria-live="polite" className="mt-6">
          {fromOrder?.length === 0 && (
            <p className="preview-note max-w-[820px]">
              No certificates found for that order. Only preview orders placed in this
              browser can be looked up for now.
            </p>
          )}
          {fromOrder?.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              {fromOrder.map((item) => (
                <Certificate key={item.batch} item={item} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
