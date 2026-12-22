/*
 * A WooCommerce list longer than one page, complete.
 *
 * The pages are read (and cached) one by one, so the list can change between
 * them: a product then slips from one page to the other and is in both, or in
 * neither. On 22 Dec 2026 that took GLP-3R off the shop ("Product not found")
 * while WordPress had it. So the products are counted against WooCommerce's own
 * total, and a list that does not add up is read once more, past every cache.
 *
 * readPage(page, again) -> { data, totalPages, total }
 */
const MAX_PAGES = 10;

async function readOnce(readPage, again) {
  const rows = new Map();
  let whole = true;
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data, totalPages, total } = await readPage(page, again);
    if (!Array.isArray(data)) {
      whole = false;
      break;
    }
    for (const row of data) {
      if (rows.has(row.id)) whole = false;
      rows.set(row.id, row);
    }
    if (page >= totalPages || data.length === 0) {
      if (Number.isFinite(total) && total !== rows.size) whole = false;
      break;
    }
  }
  return { rows, whole };
}

export async function readAllPages(readPage, onIncomplete = () => {}) {
  const first = await readOnce(readPage, false);
  if (first.whole) return [...first.rows.values()];
  onIncomplete(first.rows.size);

  const second = await readOnce(readPage, true);
  if (second.whole) return [...second.rows.values()];
  // Still changing: rather a product too many until the next read than one missing.
  for (const [id, row] of first.rows) if (!second.rows.has(id)) second.rows.set(id, row);
  return [...second.rows.values()];
}
