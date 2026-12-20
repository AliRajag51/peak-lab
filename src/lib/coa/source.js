import "server-only";
import { companionApi } from "../wp/store-api";
import { certificates, coaLibraryMeta, setCoaLibrary } from "../../data/certificates";
import { getCoaLibrary } from "./library";
import { compoundOfBatch } from "./batches";

/*
 * Where COA batch records come from.
 *
 * COA_SOURCE
 *   fixture (default) — src/data/certificates.js, mirroring wp_pl_batches.
 *   live              — the same records, built from the live COA library page
 *                       (src/lib/coa/library.js).
 *   companion         — POST /wp-json/peaklab/v1/batches on an ISOLATED test
 *                       WordPress running the prepared companion plugin. The
 *                       production guard refuses this against the live site.
 *
 * Both return the same normalised record shape.
 */

function fromFixture() {
  return certificates.map((c) => ({
    batch: c.batch,
    compound: c.compound,
    productName: c.name,
    testDate: c.issued,
    laboratory: null,
    purity: c.purity,
    fileUrl: c.file,
    active: null,
  }));
}

function fromCompanion(rows) {
  return rows.map((row) => ({
    batch: row.batch_number,
    compound: row.compound_code || compoundOfBatch(row.batch_number),
    productName: row.product_name,
    testDate: row.test_date,
    laboratory: [row.lab_name, row.lab_location].filter(Boolean).join(", ") || null,
    purity: row.purity_result,
    fileUrl: row.coa_file_url,
    active: row.is_active === true,
  }));
}

export async function getBatches() {
  const source = String(process.env.COA_SOURCE || "fixture").toLowerCase();
  if (source === "companion") {
    const data = await companionApi("/batches");
    return { source, batches: fromCompanion(Array.isArray(data?.batches) ? data.batches : []) };
  }
  const coa = await getCoaLibrary();
  if (coa) setCoaLibrary(coa);
  return { source: coaLibraryMeta.source === "live" ? "live" : "fixture", batches: fromFixture() };
}
