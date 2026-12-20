/* Text helpers shared by server and client. Ported from Voltera catalog.js. */

const ENTITIES = {
  "&amp;": "&",
  "&#038;": "&",
  "&#8211;": "–",
  "&#8212;": "—",
  "&#8217;": "’",
  "&#8216;": "‘",
  "&#8220;": "“",
  "&#8221;": "”",
  "&quot;": '"',
  "&#039;": "'",
  "&#36;": "$",
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
};

export function decodeText(value = "") {
  return String(value)
    .replace(/&[#a-z0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity)
    .trim();
}

export function plainText(html = "") {
  return decodeText(
    String(html)
      // WordPress descriptions sometimes carry inline <style>/<script> blocks.
      .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/(p|li|h\d)>/gi, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " "),
  );
}

/* "10MG" -> "10 mg", "5,000 iu" -> "5,000 IU", "10ML" -> "10 ml". */
export function sizeLabel(value = "") {
  return decodeText(value)
    .replace(/(\d[\d,.]*)\s*(mg|mcg|ml|iu)\b/gi, (_, amount, unit) => {
      const u = unit.toLowerCase();
      return `${amount} ${u === "iu" ? "IU" : u}`;
    })
    .replace(/\s+/g, " ")
    .trim();
}

export function amountOf(label = "") {
  const match = String(label).replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

/* Store API minor-unit strings ("10850") -> major units (108.5). No maths beyond units. */
export function toMajor(value, minorUnit = 2) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number / 10 ** minorUnit : null;
}
