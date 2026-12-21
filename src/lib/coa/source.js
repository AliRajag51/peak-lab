import "server-only";
import { certificates, setCoaLibrary } from "../../data/certificates";
import { getCoaLibrary } from "./library";

/*
 * COA batch records, built from the live COA library page
 * (src/lib/coa/library.js). No saved copy: when the page cannot be read the
 * list is empty.
 */
export async function getBatches() {
  const coa = await getCoaLibrary();
  if (coa) setCoaLibrary(coa);
  return {
    source: coa ? "live" : "unavailable",
    batches: coa
      ? certificates.map((c) => ({
          batch: c.batch,
          compound: c.compound,
          productName: c.name,
          testDate: c.issued,
          laboratory: c.lab || null,
          purity: c.purity,
          fileUrl: c.file,
          active: c.latest,
        }))
      : [],
  };
}
