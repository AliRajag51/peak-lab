import { bestsellers } from "./products";
import { lineTotal } from "./pricing";

/* Where the affiliate buttons go. These are the same three addresses the other
   stores use on WordPress. For now each one is a screen in this front end; to
   hand over to the affiliate plugin, put the WordPress addresses here. */
export const AFFILIATE = {
  program: "/affiliates",
  register: "/affiliate-registration",
  login: "/affiliate-login",
  area: "/affiliate-area",
  terms: "/affiliate-terms",
};

export const COMMISSION = 0.15;

/* ---- sample account, until the plugin supplies the real one ---- */

export const SAMPLE = { code: "SAMPLE10", visits: 486 };

const DAY = 86400000;
// [days ago, bestseller, size, vials]
const ORDERS = [
  [2, 0, 1, 3], [5, 3, 0, 1], [8, 1, 0, 5], [11, 7, 1, 2], [16, 0, 0, 10],
  [21, 5, 1, 1], [27, 2, 1, 3], [33, 1, 1, 3], [38, 0, 2, 1], [44, 6, 0, 5],
  [52, 3, 0, 3], [59, 4, 0, 3], [66, 0, 0, 5], [74, 7, 0, 3], [83, 5, 0, 2],
  [91, 1, 0, 3], [102, 2, 0, 1], [113, 0, 1, 1], [126, 6, 0, 3], [139, 3, 0, 1],
  [151, 5, 0, 1], [163, 1, 0, 1],
];

const monthOf = (date) => date.getFullYear() * 12 + date.getMonth();
const cents = (value) => Math.round(value * 100) / 100;

const now = new Date();
export const commissions = ORDERS.map(([ago, item, size, vials], index) => {
  const product = bestsellers[item];
  const variant = product.sizes[size];
  const date = new Date(now.getTime() - ago * DAY);
  const sale = lineTotal(product, variant.price, vials);
  const age = monthOf(now) - monthOf(date);
  return {
    id: 1000 + ORDERS.length - index,
    date,
    product: `${product.name} ${variant.size} × ${vials}`,
    sale,
    amount: cents(sale * COMMISSION),
    // This month waits for review, last month is approved, older is paid.
    status: age === 0 ? "Pending" : age === 1 ? "Approved" : "Paid",
  };
});

const sum = (rows) => cents(rows.reduce((total, row) => total + row.amount, 0));
const withStatus = (status) => commissions.filter((row) => row.status === status);

export const totals = {
  pending: sum(withStatus("Pending")),
  approved: sum(withStatus("Approved")),
  paid: sum(withStatus("Paid")),
  orders: commissions.length,
  sales: cents(commissions.reduce((total, row) => total + row.sale, 0)),
};

// The last six calendar months, oldest first.
export const months = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
  const rows = commissions.filter((row) => monthOf(row.date) === monthOf(date));
  return { date, amount: sum(rows), orders: rows.length };
});

// One payout per paid month, sent early the month after.
export const payouts = months
  .filter(({ date, amount }) => monthOf(now) - monthOf(date) >= 2 && amount > 0)
  .map(({ date, amount }) => ({
    date: new Date(date.getFullYear(), date.getMonth() + 1, 5),
    month: date,
    amount,
  }))
  .reverse();

export const nextPayout = new Date(now.getFullYear(), now.getMonth() + (now.getDate() < 5 ? 0 : 1), 5);

export const visits = [
  [0, "/", "Instagram", false],
  [0, "/product/glp", "Newsletter", false],
  [1, "/shop", "Direct", false],
  [2, "/product/glp", "Instagram", true],
  [3, "/coa", "YouTube", false],
  [5, "/product/klow", "Newsletter", true],
  [6, "/", "Direct", false],
  [8, "/product/glp-1-t", "YouTube", true],
].map(([ago, page, source, ordered]) => ({
  date: new Date(now.getTime() - ago * DAY),
  page,
  source,
  ordered,
}));
