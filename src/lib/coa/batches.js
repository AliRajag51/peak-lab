/*
 * COA batch model, mirroring the production "Peak Lab Batch Verification"
 * plugin (v1.6.0) without touching it.
 *
 * Production stores batches in `wp_pl_batches` (batch_number, compound_code,
 * product_name, test_date, lab_name, lab_location, purity_result,
 * coa_file_url, is_active) and links a product to its batch by the compound
 * code at the start of the product/variation SKU: longest match first, so
 * "B12" beats "B1" and "HCG" beats "HC". One batch covers every strength of a
 * compound; atomizers and 10-vial kits share the compound's batch. SKUs on the
 * exclusion list never get one.
 *
 * The records come from that table through the companion plugin's /batches
 * route (see src/lib/coa/library.js). The matching rules here are the plugin's.
 */

// pl_bv_get_excluded_skus() on production (read 2026-12-20).
export const EXCLUDED_SKUS = new Set(["CASE-1", "CASE-2", "CASE-3", "CASE-4", "SP-KIT"]);

const BATCH_PATTERN = /^([A-Z0-9]{2,6})-(\d{6})-(\d{3})$/i;

/** "BC-202607-001" -> "BC". Legacy numbers ("COA2880") have none. */
export function compoundOfBatch(batch = "") {
  const match = String(batch).trim().match(BATCH_PATTERN);
  return match && /[A-Z]/i.test(match[1]) ? match[1].toUpperCase() : null;
}

export function isExcludedSku(sku = "") {
  return EXCLUDED_SKUS.has(String(sku).trim().toUpperCase());
}

/**
 * The plugin's extractor: longest known compound code the SKU starts with.
 * Returns null when nothing matches (the plugin then stamps nothing).
 */
export function compoundOfSku(sku, knownCodes) {
  const value = String(sku || "").trim().toUpperCase();
  if (!value || isExcludedSku(value)) return null;
  const codes = [...knownCodes].sort((a, b) => b.length - a.length);
  return codes.find((code) => value.startsWith(code)) || null;
}

/**
 * Latest record per compound = the "active" batch. Production marks it with
 * is_active; a fixture without that flag falls back to the newest test date,
 * which is what the plugin itself does on upgrade.
 */
export function activeBatchByCompound(records) {
  const byCode = new Map();
  for (const record of records) {
    if (!record.compound) continue;
    const held = byCode.get(record.compound);
    const better =
      !held ||
      (record.active && !held.active) ||
      (record.active === held.active && String(record.issued).localeCompare(String(held.issued)) > 0);
    if (better) byCode.set(record.compound, record);
  }
  return byCode;
}
