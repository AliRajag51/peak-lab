/*
 * WordPress page HTML (REST content.rendered) -> the block list the approved
 * policy layout draws: { h2 } | { h3 } | { p } | { ul: [...] }.
 *
 * The same clean-up the original hand-made copies applied:
 *  - Elementor / Gutenberg wrappers (div, section) are ignored; h1 is the page
 *    title, which the layout already shows.
 *  - A bold-only "01 Title" paragraph is a numbered section heading -> h2 "1. Title".
 *  - A bold-only defined term (“Company”) followed by "means …" is one paragraph.
 *  - Tags are stripped, entities decoded, whitespace collapsed. Links keep only
 *    their text, except internal ones, which become [text](/path) (the layout
 *    turns those back into links).
 *
 * Pure: no I/O, tested against the hand-made copies in src/data/policies.
 */

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", middot: "·", copy: "©", reg: "®", trade: "™" };

export function decodeHtml(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

const SITE_HOSTS = /^https?:\/\/(www\.)?peaklabpeptides\.com/i;

function inline(html) {
  const withLinks = String(html).replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (whole, href, body) => {
    const text = body.replace(/<[^>]*>/g, "");
    const internal = href.startsWith("/") ? href : SITE_HOSTS.test(href) ? href.replace(SITE_HOSTS, "") || "/" : null;
    return internal && /^\/[^\s()]*$/.test(internal) && !/^mailto:/i.test(href) ? `[${text}](${internal})` : text;
  });
  return decodeHtml(withLinks.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

// The whole paragraph is bold (one or more <strong> runs and nothing else).
const boldOnly = (html) =>
  /^(?:\s|&nbsp;|&#160;)*(<(strong|b)\b[^>]*>[\s\S]*?<\/\2>(?:\s|&nbsp;|&#160;)*)+$/i.test(html);

export function pageBlocks(html) {
  const source = String(html || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    // Text the editor left in a plain <div> (no paragraph inside it) is a paragraph too, or it is lost
    // (the Purity Guarantee's last two sentences).
    .replace(/<div\b[^>]*>((?:(?!<\/?div\b)[\s\S])*?)<\/div>/gi, (whole, inner) =>
      /<(p|ul|ol|h[1-6]|table|section|figure)\b/i.test(inner) ? whole : `<p>${inner}</p>`,
    );
  const raw = [];
  const pattern = /<(h1|h2|h3|h4|h5|p|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = pattern.exec(source))) {
    const [, tag, body] = match;
    const name = tag.toLowerCase();
    if (name === "ul" || name === "ol") {
      const items = [...body.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => inline(m[1])).filter(Boolean);
      if (items.length) raw.push({ ul: items });
      continue;
    }
    if (name === "h1") continue;
    if (name !== "p") {
      const text = inline(body);
      if (text) raw.push(name === "h2" ? { h2: text } : { h3: text });
      continue;
    }
    // A paragraph that is only large text (font-size ≥ 20px) is a section heading.
    const big = body.match(/^\s*<span\b[^>]*font-size:\s*(\d+)px[^>]*>([\s\S]*?)<\/span>\s*$/i);
    if (big && Number(big[1]) >= 20) {
      const text = inline(big[2]);
      if (text) raw.push({ h2: text });
      continue;
    }
    // A paragraph broken with <br> is several lines (addresses, "• " lists).
    for (const line of body.split(/<br\s*\/?>/i)) {
      const text = inline(line);
      if (text) raw.push({ p: text, bold: boldOnly(line) });
    }
  }

  const blocks = [];
  for (let i = 0; i < raw.length; i += 1) {
    const block = raw[i];
    const next = raw[i + 1];
    // Typed bullets ("• item") become a list.
    if (block.p !== undefined && /^[•·▪●]\s*/.test(block.p)) {
      const items = [];
      while (raw[i]?.p !== undefined && /^[•·▪●]\s*/.test(raw[i].p)) {
        items.push(raw[i].p.replace(/^[•·▪●]\s*/, ""));
        i += 1;
      }
      i -= 1;
      const last = blocks[blocks.length - 1];
      if (last?.ul) last.ul.push(...items);
      else blocks.push({ ul: items });
      continue;
    }
    if (block.p !== undefined && block.bold) {
      const numbered = block.p.match(/^0*(\d{1,2})\.?\s+(.{2,120})$/);
      if (numbered && !/[.:]$/.test(numbered[2])) {
        blocks.push({ h2: `${Number(numbered[1])}. ${numbered[2]}` });
        continue;
      }
      if (/^“[^”]+”(?: or “[^”]+”)?$/.test(block.p) && next?.p && /^(means|refers)\b/.test(next.p)) {
        blocks.push({ p: `${block.p} ${next.p}` });
        i += 1;
        continue;
      }
      // A short bold line that is not a sentence or a shouted warning is a sub-heading.
      const letters = block.p.replace(/[^A-Za-z]/g, "");
      const shouted = letters.length > 12 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6;
      if (block.p.length <= 80 && !/[.:!?]$/.test(block.p) && !shouted && !/^“/.test(block.p) && next && blocks.length) {
        blocks.push({ h3: block.p });
        continue;
      }
    }
    blocks.push(block.p !== undefined ? { p: block.p } : block);
  }
  // The layout builds its section list from h2s: a page with none uses its h3s.
  if (!blocks.some((b) => b.h2)) return blocks.map((b) => (b.h3 ? { h2: b.h3 } : b));
  return blocks;
}
