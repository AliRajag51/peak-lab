/**
 * Only ever accept a same-origin relative path.
 *
 * Blocks open redirects. Browsers drop tab/CR/LF anywhere in a URL and read
 * "\" as "/", so "/%09/evil.com" or "/\evil.com" would become "//evil.com".
 * Same rule as NVM Headless Core 2.3.4+ safe_path(): any ASCII control
 * character or backslash anywhere is refused.
 */
export function safePath(path, fallback = "/") {
  if (typeof path !== "string") return fallback;

  const value = path.trim();

  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1F\x7F\\]/.test(value)) return fallback;

  return value;
}
