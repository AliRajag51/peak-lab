import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ImagePlus,
  PackageSearch,
  SearchCheck,
  ShieldCheck,
  X,
} from "lucide-react";
import { PageHead } from "../components/PageKit";
import { useSearch } from "../router";

// Shipment protection claims, after NG's claims portal. Front end only: a
// claim is kept in this browser so "Check status" can find it, and nothing
// is sent anywhere until the store's backend is connected.
const KEY = "peak-preview-claims";
const ISSUES = [
  "Package marked delivered but not received",
  "Package lost or tracking stalled",
  "Arrived damaged",
  "Wrong or missing item",
  "Other",
];
const MIN = 20;
const MAX = 3000;
const PHOTOS = 3;
const PHOTO_MB = 8;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const readClaims = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};
const clean = (value) => String(value).trim().replace(/^#/, "").toLowerCase();

function Steps() {
  const steps = [
    [ClipboardCheck, "Tell us what happened", "Your order number, the email on the order and a short description."],
    [ImagePlus, "Add photos if you have them", "Up to 3 photos of the box, label or items help us decide faster."],
    [SearchCheck, "We review it", "Our team checks the claim and replies by email, usually within 1 to 2 business days."],
  ];
  return (
    <ol className="claim-steps">
      {steps.map(([Icon, title, text], index) => (
        <li key={title}>
          <span className="claim-step-icon">
            <Icon size={19} aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">
              <span className="tnum text-blue-deep">{index + 1}.</span> {title}
            </p>
            <p className="mt-0.5 text-[14px] leading-relaxed text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function SubmitClaim({ onFiled }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [problem, setProblem] = useState("");

  // Free the preview images when they are removed or the page closes.
  const shown = useRef(photos);
  shown.current = photos;
  useEffect(() => () => shown.current.forEach((photo) => URL.revokeObjectURL(photo.url)), []);
  const drop = (photo) => {
    URL.revokeObjectURL(photo.url);
    setPhotos((current) => current.filter((item) => item !== photo));
  };

  const pick = (event) => {
    const chosen = [...event.target.files];
    event.target.value = "";
    const fits = chosen.filter((file) => TYPES.includes(file.type) && file.size <= PHOTO_MB * 1024 * 1024);
    if (fits.length < chosen.length) setProblem(`Photos must be JPEG, PNG or WebP, ${PHOTO_MB} MB or smaller.`);
    else setProblem("");
    setPhotos((current) =>
      [...current, ...fits.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }))].slice(0, PHOTOS)
    );
  };

  const submit = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const claim = {
      id: `CL-${String(Date.now()).slice(-6)}`,
      order: form.order.trim(),
      email: form.email.trim(),
      issue: form.issue,
      photos: photos.length,
      filed: new Date().toISOString(),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify([claim, ...readClaims()].slice(0, 10)));
    } catch {
      // Storage blocked: still show the confirmation for this visit.
    }
    onFiled(claim);
  };

  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <label className="field">
        <span>Order number</span>
        <input name="order" required placeholder="e.g. 12345" autoComplete="off" />
      </label>
      <label className="field">
        <span>Email used on the order</span>
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label className="field sm:col-span-2">
        <span>What went wrong?</span>
        <select name="issue" required defaultValue="">
          <option value="" disabled>
            Select one
          </option>
          {ISSUES.map((issue) => (
            <option key={issue}>{issue}</option>
          ))}
        </select>
      </label>
      <label className="field sm:col-span-2">
        <span>Tell us what happened</span>
        <textarea
          name="details"
          rows={6}
          required
          minLength={MIN}
          maxLength={MAX}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby="claim-count"
        />
        <small id="claim-count" className="claim-hint">
          {MIN}–{MAX} characters. Please describe the shipment issue.{" "}
          <span className="tnum">
            {text.length}/{MAX}
          </span>
        </small>
      </label>

      <div className="sm:col-span-2">
        <p className="mb-2 text-[14px] font-semibold">Photos</p>
        <div className="claim-photos">
          {photos.map((photo, index) => (
            <figure key={photo.url}>
              <img src={photo.url} alt={`Photo ${index + 1}: ${photo.name}`} />
              <button
                type="button"
                aria-label={`Remove ${photo.name}`}
                onClick={() => drop(photo)}
              >
                <X size={14} strokeWidth={2.6} />
              </button>
            </figure>
          ))}
          {photos.length < PHOTOS && (
            <label className="claim-add">
              <ImagePlus size={22} aria-hidden="true" />
              <span>Add photo</span>
              <input type="file" accept={TYPES.join(",")} multiple className="sr-only" onChange={pick} />
            </label>
          )}
        </div>
        <p className="claim-hint mt-2">
          Optional. Up to {PHOTOS} JPEG, PNG or WebP images, {PHOTO_MB} MB each.
        </p>
        {problem && (
          <p role="alert" className="mt-2 text-[13.5px] font-semibold text-red-700">
            {problem}
          </p>
        )}
      </div>

      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-ink min-h-[50px] w-full sm:w-auto sm:!px-10">
          Submit claim
        </button>
      </div>
    </form>
  );
}

function Filed({ claim, onAnother }) {
  return (
    <div className="claim-done" role="status">
      <CheckCircle2 size={40} className="text-blue-deep" aria-hidden="true" />
      <h2 className="font-display mt-4 text-[26px] font-bold tracking-[-0.03em]">Claim received</h2>
      <p className="mt-2 max-w-[48ch] leading-relaxed text-muted">
        Your claim reference is <strong className="tnum text-ink">{claim.id}</strong> for order{" "}
        <strong className="text-ink">{claim.order}</strong>. We'll review it and reply to{" "}
        <strong className="text-ink">{claim.email}</strong>.
      </p>
      <p className="preview-note mt-5">
        Preview: this claim is saved in your browser only and was not sent to our team.
      </p>
      <button type="button" className="btn btn-line mt-6" onClick={onAnother}>
        Submit another claim
      </button>
    </div>
  );
}

function CheckStatus() {
  const [result, setResult] = useState(null);
  const lookUp = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const claim = readClaims().find(
      (item) =>
        (clean(item.id) === clean(form.ref) || clean(item.order) === clean(form.ref)) &&
        clean(item.email) === clean(form.email)
    );
    setResult(claim || "none");
  };
  return (
    <>
      <form onSubmit={lookUp} className="grid gap-5 sm:grid-cols-2">
        <label className="field">
          <span>Claim reference or order number</span>
          <input name="ref" required placeholder="e.g. CL-123456" autoComplete="off" />
        </label>
        <label className="field">
          <span>Email used on the order</span>
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <div className="sm:col-span-2">
          <button type="submit" className="btn btn-ink min-h-[50px] w-full sm:w-auto sm:!px-10">
            Check status
          </button>
        </div>
      </form>
      <div aria-live="polite">
        {result === "none" && (
          <p className="mt-6 rounded-2xl border border-ink/10 bg-ground px-5 py-4 text-muted">
            We couldn't find a claim with those details. Check the reference and email, or{" "}
            <a href="/contact" className="text-link">contact us</a>.
          </p>
        )}
        {result && result !== "none" && (
          <div className="claim-status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-[20px] font-bold tracking-[-0.02em]">{result.id}</p>
              <span className="claim-badge">
                <Clock3 size={14} aria-hidden="true" />
                Under review
              </span>
            </div>
            <dl>
              <div>
                <dt>Order</dt>
                <dd>{result.order}</dd>
              </div>
              <div>
                <dt>Issue</dt>
                <dd>{result.issue}</dd>
              </div>
              <div>
                <dt>Filed</dt>
                <dd>
                  {new Date(result.filed).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </dd>
              </div>
              <div>
                <dt>Photos</dt>
                <dd>{result.photos || "None"}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </>
  );
}

export default function ClaimsPage() {
  const [tab, setTab] = useState(useSearch().get("tab") === "status" ? "status" : "submit");
  const [filed, setFiled] = useState(null);

  return (
    <>
      <PageHead title="Shipment protection claims" icon={ShieldCheck}>
        Something happened to your delivery? If your order was covered by Peak Lab
        Shipment Protection, tell us below and our team will review it.
      </PageHead>

      <div className="wrap grid items-start gap-8 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <section className="page-card" aria-label="Shipment claim">
          <div className="claim-tabs" role="tablist" aria-label="Claims">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "submit"}
              onClick={() => setTab("submit")}
            >
              <ClipboardCheck size={17} aria-hidden="true" />
              Submit a claim
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "status"}
              onClick={() => setTab("status")}
            >
              <PackageSearch size={17} aria-hidden="true" />
              Check status
            </button>
          </div>
          <div className="mt-7" role="tabpanel">
            {tab === "status" ? (
              <CheckStatus />
            ) : filed ? (
              <Filed claim={filed} onAnother={() => setFiled(null)} />
            ) : (
              <SubmitClaim onFiled={setFiled} />
            )}
          </div>
        </section>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="page-card">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em]">How claims work</h2>
            <Steps />
          </section>
          <section className="rounded-[22px] border border-blue/20 bg-blue/[0.05] p-5 text-[14.5px] leading-relaxed">
            <p className="font-semibold text-ink">Report within 7 days of delivery</p>
            <p className="mt-1 text-muted">
              For damaged, defective or incorrect shipments, include your order number,
              a description of the issue and clear photos. See our{" "}
              <a href="/refunds" className="text-link">refund policy</a> or{" "}
              <a href="/track-order" className="text-link">track an order</a>.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
