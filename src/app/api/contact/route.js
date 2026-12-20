import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { accountApi, commerceMode } from "@/lib/wp/commerce";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Contact and wholesale forms -> NVM Headless Core 2.3.13 POST /nvm/v1/contact
 * (includes/contact-relay.php). WordPress validates again and sends the message
 * with wp_mail() to support@peaklabpeptides.com through its own mailer; the
 * recipient and sender are fixed there. Nothing touches WooCommerce or orders.
 *
 * The relay takes {name, email, topic, reference, message, id}; topic must be
 * one of its five values and id is a 64-hex fingerprint (replays within ten
 * minutes are not sent twice). Our approved forms have other fields, so they
 * are folded into the message here.
 *
 * Local preview (no isolated test WordPress): the bridge emulator validates
 * the same way and prints the message to the dev-server log. Production is
 * never called (the production guard refuses bridge calls to the live site).
 */

const noStore = { "Cache-Control": "private, no-store" };
const MAX = { name: 200, email: 254, line: 200, message: 5000 };

// Same as the relay's single_line(): controls removed, whitespace collapsed.
const singleLine = (value) =>
  String(value ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const multiLine = (value) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();

function buildMessage(kind, f) {
  if (kind === "wholesale") {
    const lines = [
      ["Request", "Wholesale quote"],
      ["Company / institution", singleLine(f.company)],
      ["Phone", singleLine(f.phone)],
      ["Estimated monthly volume", singleLine(f.volume)],
      ["Products of interest", singleLine(f.products)],
    ]
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${value}`);
    const notes = multiLine(f.notes);
    return {
      topic: "Bulk or custom",
      reference: "",
      message: [...lines, notes && `\n${notes}`].filter(Boolean).join("\n"),
    };
  }
  const subject = singleLine(f.subject);
  const body = multiLine(f.message);
  return {
    topic: "Something else",
    reference: "",
    // The approved form's message is optional; the relay needs one.
    message: [subject && `Subject: ${subject}`, body].filter(Boolean).join("\n\n"),
  };
}

export async function POST(request) {
  if (!sameOrigin(request)) return forbidden();
  const limit = rateLimit(`contact:${clientKey(request)}`, { max: 5, windowMs: 10 * 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let fields = {};
  try {
    fields = await request.json();
  } catch {
    // handled as invalid below
  }
  if (!fields || typeof fields !== "object") fields = {};

  // A hidden field only bots fill in: answer as if it worked, send nothing.
  if (singleLine(fields.website)) return NextResponse.json({ ok: true }, { headers: noStore });

  const kind = fields.kind === "wholesale" ? "wholesale" : "contact";
  const name = singleLine(fields.name);
  const email = singleLine(fields.email).toLowerCase();
  const { topic, reference, message } = buildMessage(kind, fields);

  if (
    !name ||
    name.length > MAX.name ||
    !email ||
    email.length > MAX.email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !message ||
    message.length > MAX.message
  ) {
    return NextResponse.json(
      { ok: false, error: "Please enter your name, a valid email and a message." },
      { status: 400, headers: noStore }
    );
  }

  const id = createHash("sha256").update([kind, name, email, topic, message].join("\u0000")).digest("hex");

  try {
    await accountApi("/contact", { name, email, topic, reference, message, id });
    return NextResponse.json({ ok: true, local: commerceMode() === "local" }, { headers: noStore });
  } catch (error) {
    const status = error?.status === 429 ? 429 : error?.status === 400 ? 400 : 503;
    const text =
      status === 429
        ? "Too many messages in a short time. Please try again later."
        : status === 400
          ? "Please check your details and try again."
          : "Your message could not be sent just now.";
    return NextResponse.json({ ok: false, error: text }, { status, headers: noStore });
  }
}
