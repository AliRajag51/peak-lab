/*
 * WordPress post HTML, reduced to a tree React can render safely (ported from
 * the Elite Edge storefront, src/lib/rich-text.ts).
 *
 * The storefront never injects WordPress markup as HTML. This parses it into an
 * allow-list of elements with a handful of checked attributes; text stays text,
 * so React escapes it. Anything else (scripts, styles, iframes, forms, event
 * handlers, inline styles, classes) is dropped, and elements the allow-list
 * does not know are unwrapped so their text survives.
 *
 * Headings are demoted one level (the page's own <h1> is the title) and given
 * stable ids for the table of contents. Links to the WordPress origin become
 * storefront paths (sitePath), so cross-links stay on this site.
 *
 * Pure: no DOM, so node:test can pin it.
 */

const KEEP = {
  p: "p", h1: "h2", h2: "h2", h3: "h3", h4: "h4", h5: "h4", h6: "h4",
  strong: "strong", b: "strong", em: "em", i: "em", u: "u", a: "a",
  ul: "ul", ol: "ol", li: "li", br: "br", hr: "hr", blockquote: "blockquote",
  table: "table", thead: "thead", tbody: "tbody", tr: "tr", th: "th", td: "td",
  img: "img", code: "code", figcaption: "figcaption", sup: "sup", sub: "sub",
};
/* Removed together with everything inside them. */
const DROP = new Set([
  "script", "style", "iframe", "object", "embed", "form", "input", "button", "select",
  "textarea", "svg", "math", "noscript", "template", "video", "audio", "canvas", "head", "title",
]);
const VOID = new Set(["br", "hr", "img", "input", "meta", "link", "source", "wbr", "col", "area", "base"]);

const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", copy: "©", reg: "®",
  trade: "™", middot: "·", bull: "•", deg: "°", times: "×", micro: "µ", eacute: "é", beta: "β", alpha: "α",
};

export function decodeEntities(value) {
  return String(value ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return NAMED[body.toLowerCase()] ?? match;
  });
}

function readAttrs(source) {
  const attrs = {};
  const pattern = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = pattern.exec(source))) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

/* A WordPress address as the storefront serves it (products, COAs, policy pages, posts). */
const MOVED = [
  [/^\/products\/([^/]+)\/?$/, (m) => `/product/${m[1]}`],
  [/^\/product-category\/.*$/, () => "/shop"],
  [/^\/certificate-of-analysis\/?$/, () => "/coa"],
  [/^\/contact-us\/?$/, () => "/contact"],
  [/^\/my-account\/?$/, () => "/account"],
  [/^\/terms-of-use\/?$/, () => "/terms"],
  [/^\/privacy-policy(-2)?\/?$/, () => "/privacy"],
  [/^\/refund_returns\/?$/, () => "/refunds"],
  [/^\/shipping-delivery-policy\/?$/, () => "/shipping"],
  [/^\/members\/?$/, () => "/membership"],
  [/^\/peak-lab-rewards\/?$/, () => "/rewards"],
];

export function sitePath(path, postSlugs = []) {
  for (const [pattern, to] of MOVED) {
    const m = path.match(pattern);
    if (m) return to(m);
  }
  // A post at WordPress's permalink (/what-is-bpc-157/), or under a category (/research/what-is-bpc-157/)
  const post = path.match(/^\/(?:[a-z0-9-]+\/)?([a-z0-9-]+)\/?$/);
  if (post && postSlugs.includes(post[1])) return `/blog/${post[1]}`;
  // the storefront's own paths have no trailing slash
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

function safeHref(raw, options) {
  const href = raw.trim();
  if (!href) return null;
  if (href.startsWith("#")) return href;
  const own = (path, rest = "") => `${sitePath(path, options.postSlugs)}${rest}`;
  if (href.startsWith("/") && !href.startsWith("//")) {
    const path = href.match(/^[^?#]*/)[0];
    return own(path, href.slice(path.length));
  }
  if (/^(mailto|tel):/i.test(href)) return href;
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "");
  const isOwn = (options.siteOrigins || []).some((origin) => {
    try {
      return new URL(origin).hostname.replace(/^www\./, "") === host;
    } catch {
      return false;
    }
  });
  if (isOwn) return own(url.pathname.replace(/\/{2,}/g, "/"), `${url.search}${url.hash}`);
  return url.href;
}

function cleanAttrs(tag, attrs, options) {
  if (tag === "a") {
    const href = safeHref(attrs.href ?? "", options);
    if (!href) return {};
    const external = /^https?:\/\//.test(href);
    return external ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };
  }
  if (tag === "img") {
    const raw = attrs.src ?? "";
    if (!/^https?:\/\//i.test(raw) && !raw.startsWith("/")) return null;
    const src = options.imageSrc ? options.imageSrc(raw) : raw;
    if (!src) return null;
    const out = { src, alt: attrs.alt ?? "" };
    if (/^\d+$/.test(attrs.width ?? "")) out.width = attrs.width;
    if (/^\d+$/.test(attrs.height ?? "")) out.height = attrs.height;
    return out;
  }
  if ((tag === "th" || tag === "td") && /^\d+$/.test(attrs.colspan ?? "")) return { colSpan: attrs.colspan };
  return {};
}

const isBlank = (node) => typeof node === "string" && !node.trim();

/* Paragraphs WordPress leaves holding only a non-breaking space or a <br>. */
function pruneEmpty(nodes) {
  return nodes.filter((node) => {
    if (typeof node === "string") return true;
    node.children = pruneEmpty(node.children);
    if (node.tag === "p" || node.tag === "strong" || node.tag === "em" || /^h[2-4]$/.test(node.tag)) {
      return node.children.some((child) => (typeof child === "string" ? child.trim() : child.tag !== "br"));
    }
    return true;
  });
}

/**
 * The safe tree: [string | { tag, attrs, children }].
 * options: { siteOrigins: [WordPress origins], imageSrc(src) -> src | null, postSlugs: [slugs at the root] }
 */
export function parseRichText(html, options = {}) {
  const root = { tag: "p", attrs: {}, children: [] };
  const stack = [{ name: "#root", element: root }];
  const parent = () => {
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      if (stack[index].element) return stack[index].element;
    }
    return root;
  };
  let dropping = 0;
  let dropName = "";

  const token = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)|</g;
  let match;
  while ((match = token.exec(String(html ?? "")))) {
    const [whole, closing, rawName, rawAttrs, text] = match;
    if (whole.startsWith("<!--")) continue;
    if (text !== undefined || whole === "<") {
      if (!dropping) parent().children.push(decodeEntities(text ?? "<"));
      continue;
    }
    const name = rawName.toLowerCase();
    if (dropping) {
      if (name === dropName) dropping += closing ? -1 : rawAttrs.trim().endsWith("/") ? 0 : 1;
      continue;
    }
    if (!closing && DROP.has(name)) {
      if (!VOID.has(name) && !rawAttrs.trim().endsWith("/")) {
        dropping = 1;
        dropName = name;
      }
      continue;
    }
    if (closing) {
      const at = stack.map((entry) => entry.name).lastIndexOf(name);
      if (at > 0) stack.length = at;
      continue;
    }
    const tag = KEEP[name];
    const selfClosing = VOID.has(name) || rawAttrs.trim().endsWith("/");
    if (!tag) {
      if (!selfClosing) stack.push({ name, element: null }); // unwrap: keep the children
      continue;
    }
    const attrs = cleanAttrs(tag, readAttrs(rawAttrs), options);
    if (attrs === null) continue;
    const element = { tag, attrs, children: [] };
    parent().children.push(element);
    if (!selfClosing) stack.push({ name, element });
  }

  const nodes = pruneEmpty(root.children);
  stripTableWhitespace(nodes);
  assignHeadingIds(nodes);
  return nodes.filter((node) => !isBlank(node));
}

/* HTML forbids text directly inside <table>, <thead>, <tbody> or <tr>; React warns about it. */
const TABLE_STRUCTURE = new Set(["table", "thead", "tbody", "tr", "ul", "ol"]);

function stripTableWhitespace(nodes) {
  for (const node of nodes) {
    if (typeof node === "string") continue;
    if (TABLE_STRUCTURE.has(node.tag)) {
      node.children = node.children.filter((child) => typeof child !== "string" || child.trim() !== "");
    }
    stripTableWhitespace(node.children);
  }
}

export function textOf(node) {
  return typeof node === "string" ? node : node.children.map(textOf).join("");
}

function slugify(value) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "section"
  );
}

function assignHeadingIds(nodes) {
  const used = new Map();
  const visit = (list) => {
    for (const node of list) {
      if (typeof node === "string") continue;
      if (node.tag === "h2" || node.tag === "h3") {
        const base = slugify(textOf(node).trim());
        const count = used.get(base) ?? 0;
        used.set(base, count + 1);
        node.attrs.id = count ? `${base}-${count + 1}` : base;
      }
      visit(node.children);
    }
  };
  visit(nodes);
}

/** The table of contents: the h2s, or the h3s when a post has fewer than two h2s. */
export function headingsOf(nodes) {
  const found = { h2: [], h3: [] };
  const visit = (list) => {
    for (const node of list) {
      if (typeof node === "string") continue;
      if ((node.tag === "h2" || node.tag === "h3") && node.attrs.id) {
        found[node.tag].push({ id: node.attrs.id, text: textOf(node).replace(/\s+/g, " ").trim() });
      }
      visit(node.children);
    }
  };
  visit(nodes);
  return found.h2.length >= 2 ? found.h2 : found.h3;
}

/** Minutes to read at 225 words a minute, at least 1. */
export function readingMinutes(nodes) {
  const words = nodes.map(textOf).join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 225));
}
