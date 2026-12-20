import React, { useState } from "react";
import { Plus } from "lucide-react";

export const EMAIL = "support@peaklabpeptides.com";

// The mountain ridges from the product label, drawn wide.
export function Ridges() {
  return (
    <svg className="page-ridges" viewBox="0 0 1440 320" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="ridge-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e9bff" stopOpacity=".5" />
          <stop offset="1" stopColor="#005cc2" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ridge-mid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b4c9c" />
          <stop offset="1" stopColor="#06245a" />
        </linearGradient>
        <linearGradient id="ridge-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4fb4ff" stopOpacity="0" />
          <stop offset=".55" stopColor="#4fb4ff" />
          <stop offset="1" stopColor="#bfe3ff" />
        </linearGradient>
      </defs>
      <path fill="url(#ridge-back)" d="M520 320 C640 296 720 236 792 186 C812 206 850 216 884 204 C960 176 1044 96 1104 34 C1128 70 1160 106 1204 124 C1224 132 1240 132 1256 126 C1300 108 1336 90 1370 72 C1390 96 1412 116 1440 128 V320Z" />
      <path fill="none" stroke="url(#ridge-line)" strokeWidth="2.5" d="M520 320 C640 296 720 236 792 186 C812 206 850 216 884 204 C960 176 1044 96 1104 34 C1128 70 1160 106 1204 124 C1224 132 1240 132 1256 126 C1300 108 1336 90 1370 72 C1390 96 1412 116 1440 128" />
      <path fill="url(#ridge-mid)" d="M380 320 C560 312 700 284 814 246 C840 262 880 268 912 262 C1000 240 1092 196 1170 148 C1196 182 1236 214 1290 222 C1340 222 1390 198 1440 172 V320Z" />
      <path fill="none" stroke="url(#ridge-line)" strokeWidth="1.5" strokeOpacity=".6" d="M380 320 C560 312 700 284 814 246 C840 262 880 268 912 262 C1000 240 1092 196 1170 148 C1196 182 1236 214 1290 222 C1340 222 1390 198 1440 172" />
    </svg>
  );
}

export function PageHead({ title, icon: Icon, children }) {
  return (
    <header className="page-head">
      <Ridges />
      <div className="wrap">
        {Icon && (
          <span className="page-head-icon">
            <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
          </span>
        )}
        <h1>{title}</h1>
        {children && <div className="page-head-text">{children}</div>}
      </div>
    </header>
  );
}

export function Questions({ title = "Questions, answered", items }) {
  return (
    <section className="wrap py-12 md:py-16" aria-label={title}>
      <h2 className="h-section mb-7">{title}</h2>
      <div className="max-w-3xl border-t border-ink/10">
        {items.map(([question, answer]) => (
          <details key={question} className="question">
            <summary>
              {question}
              <Plus size={18} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Input({ label, className = "", options, rows, required = true, ...props }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {options ? (
        <select required={required} defaultValue="" {...props}>
          <option value="" disabled>
            Select one
          </option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : rows ? (
        <textarea rows={rows} required={required} {...props} />
      ) : (
        <input required={required} {...props} />
      )}
    </label>
  );
}

// The approved contact / wholesale form. With `kind` it is sent to /api/contact
// (NVM Headless Core's contact relay on WordPress, which emails support@); without
// it, it stays a front-end preview. Same markup either way.
export function PreviewForm({ button, children, className = "", kind = null }) {
  const [done, setDone] = useState(null);
  const [sending, setSending] = useState(false);
  return (
    <form
      className={`grid gap-4 sm:grid-cols-2 ${className}`}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!kind) return setDone({ preview: true });
        if (sending) return;
        const form = event.currentTarget;
        setSending(true);
        setDone(null);
        try {
          const res = await fetch("/api/contact", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), kind }),
          });
          const data = await res.json().catch(() => ({}));
          setDone(res.ok ? { sent: true, local: data.local } : { error: data.error });
          if (res.ok) form.reset();
        } catch {
          setDone({ error: null });
        } finally {
          setSending(false);
        }
      }}
    >
      {children}
      {kind && (
        // Left empty by people; bots that fill it are answered without sending.
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      )}
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-ink min-h-[48px] w-full sm:w-auto sm:!px-9">
          {button}
        </button>
        <div aria-live="polite">
          {done?.preview && (
            <p className="preview-note mt-4">
              This form is a preview and didn't send anything. Email{" "}
              <a href={`mailto:${EMAIL}`} className="font-semibold underline">
                {EMAIL}
              </a>{" "}
              and we'll help.
            </p>
          )}
          {done?.sent && (
            <p className="preview-note mt-4">
              {done.local
                ? "Local preview: your message was checked but not emailed (it is printed in the dev-server log)."
                : "Thank you. Your message was sent and we'll reply within one business day."}
            </p>
          )}
          {done && "error" in done && (
            <p className="preview-note mt-4">
              {done.error || "Your message could not be sent just now."} You can also email{" "}
              <a href={`mailto:${EMAIL}`} className="font-semibold underline">
                {EMAIL}
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
