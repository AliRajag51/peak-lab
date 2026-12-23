import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Download, FileCheck, Search } from "lucide-react";
import { certificateAt, certificates, certificatesFor, issuedOn } from "../data/certificates";
import { products } from "../data/products";
import { productOfItem } from "../data/order-products";
import { mediaUrl } from "../lib/catalog/map";
import { useSearch } from "../router";

// Certificate images go through the image optimizer (never hotlinked); links
// and downloads still point at the original document in WordPress uploads.
const thumb = (file) => mediaUrl(file, 640);
const sheet = (file) => mediaUrl(file, 1080);
const extension = (file) => (/\.(\w+)$/.exec(file || "")?.[1] || "webp").toLowerCase();
import NotFound from "./NotFound";
import { EMAIL, PageHead } from "../components/PageKit";
import { BusyLabel } from "../components/Busy";

const TYPES = ["All", "Single Peptide", "Blend", "Liquid"];
// The client can file a certificate as a picture or as a PDF. A PDF has no
// picture to show: the card gets an icon, the page the document itself.
const isPdf = (file) => /\.pdf(?:[?#]|$)/i.test(file || "");

function Sheet({ item, className = "" }) {
  const label = `Certificate of analysis for ${item.name}, batch ${item.batch}`;
  if (!isPdf(item.file)) return <img src={sheet(item.file)} alt={label} className={className} />;
  return (
    <div className={className}>
      {/* phones do not show a PDF inside a page: there the link opens it */}
      <iframe src={item.file} title={label} className="hidden aspect-[1000/1294] w-full border-0 sm:block" />
      <a href={item.file} target="_blank" rel="noopener noreferrer" className="block px-4 py-5 text-center font-semibold text-blue-deep underline underline-offset-4">
        Open the certificate (PDF)
      </a>
    </div>
  );
}

const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

function Certificate({ item }) {
  return (
    <li>
      <a
        href={item.url}
        className="coa-card"
        aria-label={`View certificate for ${item.name}, batch ${item.batch}`}
      >
        {isPdf(item.file) ? (
          <span className="coa-card-pdf" aria-hidden="true"><FileCheck size={34} /></span>
        ) : (
          <img src={thumb(item.file)} alt="" loading="lazy" />
        )}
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
  const startBatch = useSearch().get("batch") || "";
  const [result, setResult] = useState(() => (startBatch ? byBatch(startBatch) : null));
  const [fromOrder, setFromOrder] = useState(null);

  const submit = (event) => {
    event.preventDefault();
    setResult(byBatch(new FormData(event.currentTarget).get("batch")));
  };
  // WooCommerce confirms the order number + billing email (NVM /track-order via
  // /api/track-order); its items are matched to the catalogue by name, and each
  // product's certificates are shown, as before.
  const [orderError, setOrderError] = useState("");
  const [searching, setSearching] = useState(false);
  const submitOrder = async (event) => {
    event.preventDefault();
    if (searching) return;
    const form = new FormData(event.currentTarget);
    setOrderError("");
    setSearching(true);
    try {
      const res = await fetch("/api/track-order", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_number: form.get("order"), email: form.get("email") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.order && res.status !== 404) {
        setFromOrder(null);
        setOrderError(data.error || "Order lookup is temporarily unavailable. Please try again shortly.");
        return;
      }
      const ids = new Set(
        (data.order?.items || []).flatMap((item) => {
          const product = productOfItem(item.name, products);
          return product ? [product.id] : [];
        })
      );
      setFromOrder([...ids].flatMap(certificatesFor));
    } catch {
      setFromOrder(null);
      setOrderError("Order lookup is temporarily unavailable. Please try again shortly.");
    } finally {
      setSearching(false);
    }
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
                    ["Method", result.method],
                    ["Lab", result.lab],
                  ].filter(([, value]) => value).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4 py-3.5">
                      <dt className="text-muted">{key}</dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                <a href={result.url} className="btn btn-ink mt-6">
                  Open certificate page
                </a>
              </div>
              <Sheet item={result} className="w-full overflow-hidden rounded-2xl border border-ink/10" />
            </div>
          )}
        </div>

        <h2 className="record-title mt-12">Lookup by Order</h2>
        <p className="mb-4 mt-1 text-muted">We'll find all COAs for the products in your order.</p>
        <form onSubmit={submitOrder} className="grid max-w-[820px] items-end gap-3 sm:grid-cols-[1fr_1.3fr_auto]">
          <label className="field">
            <span>Order Number</span>
            <input name="order" required placeholder="12345" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email Address</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <button type="submit" disabled={searching} aria-busy={searching || undefined} className="btn btn-ink min-h-[48px]">
            <BusyLabel busy={searching} text="Searching">Find My COAs</BusyLabel>
          </button>
        </form>
        <div aria-live="polite" className="mt-6">
          {fromOrder?.length === 0 && (
            <p className="preview-note max-w-[820px]">
              No certificates found for that order. Check the order number and billing email, or
              email <a href={`mailto:${EMAIL}`} className="font-semibold underline">{EMAIL}</a>.
            </p>
          )}
          {orderError && <p className="preview-note max-w-[820px]">{orderError}</p>}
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

/* One certificate: the document beside its details, linked back to the product. */
export function CoaDetailPage({ slug }) {
  const item = certificateAt(slug);
  if (!item) return <NotFound />;
  const product = products.find((entry) => entry.id === item.product);
  const others = certificatesFor(item.product).filter((entry) => entry.batch !== item.batch);
  const rows = [
    ["Batch number", item.batch],
    ["Sample tested", item.tested],
    ["Content", item.content],
    ["Molecular weight", item.weight],
    ["Identity", (item.identity || item.method) && `Confirmed by ${item.identity || item.method}`],
    ["Received", issuedOn({ issued: item.received }, "long")],
    ["Issued", issuedOn(item, "long")],
    ["Laboratory", item.lab],
    ["Verification code", item.code],
  ].filter(([, value]) => value);

  return (
    <div className="bg-ground">
      <div className="wrap pb-16 pt-8 md:pb-24">
        <nav aria-label="Breadcrumb" className="mb-6 text-[14px] text-muted">
          <a href="/" className="hover:text-blue-deep">Home</a> <span aria-hidden="true">/</span>{" "}
          <a href="/coa" className="hover:text-blue-deep">COAs</a> <span aria-hidden="true">/</span>{" "}
          <span className="text-ink" aria-current="page">{item.name}</span>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
          {isPdf(item.file) ? (
            <div className="coa-sheet"><Sheet item={item} /></div>
          ) : (
            <a
              href={item.file}
              target="_blank"
              rel="noopener noreferrer"
              className="coa-sheet"
              aria-label={`Open the full certificate for ${item.name}, batch ${item.batch}, in a new tab`}
            >
              <Sheet item={item} />
            </a>
          )}

          <aside className="coa-facts lg:sticky lg:top-24" aria-labelledby="coa-heading">
            <header className="flex items-center gap-4 p-6">
              {product && (
                <img src={product.image} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
              )}
              <div className="min-w-0">
                <h1 id="coa-heading" className="account-title !text-[26px]">{item.name}</h1>
                <p className="mt-1 text-muted">Certificate of analysis</p>
              </div>
            </header>
            <div className="coa-score">
              <p>
                <strong className="tnum">{item.purity}</strong>
                <span>purity by HPLC</span>
              </p>
              <span className="coa-conforms">
                <CheckCircle2 size={18} aria-hidden="true" /> Conforms
              </span>
            </div>
            <dl className="divide-y divide-ink/[0.08] px-6">
              {rows.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-5 py-3.5 text-[15px]">
                  <dt className="shrink-0 text-muted">{name}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3 border-t border-ink/10 p-6">
              <a href={item.file} download={`Peak-Lab-COA-${item.batch}.${extension(item.file)}`} className="btn btn-ink min-h-[48px] flex-1">
                <Download size={17} aria-hidden="true" /> Download COA
              </a>
              {product && (
                <a href={product.url} className="btn btn-line min-h-[48px] flex-1">
                  View product <ArrowRight size={17} aria-hidden="true" />
                </a>
              )}
            </div>
            {item.code && (
              <p className="px-6 pb-6 text-[14px] leading-relaxed text-muted">
                Enter the verification code in the certificate search on the lab's
                website to confirm this report with the lab.
              </p>
            )}
          </aside>
        </div>

        {others.length > 0 && (
          <section className="mt-12" aria-labelledby="other-heading">
            <h2 id="other-heading" className="h-section mb-6">More certificates for {item.name}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              {others.map((entry) => (
                <Certificate key={entry.batch} item={entry} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
