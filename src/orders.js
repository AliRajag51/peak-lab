// Preview orders, kept in this browser only until the store is connected.
const KEY = "peak-preview-orders";

export const allOrders = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

export function saveOrder(order) {
  const id = `PL-${String(Date.now()).slice(-6)}`;
  const saved = { ...order, id, placedAt: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify([saved, ...allOrders()].slice(0, 10)));
  return id;
}

const clean = (value) => value.trim().replace(/^#/, "").toLowerCase();

export const findOrder = (id, email) =>
  allOrders().find(
    (order) =>
      clean(order.id) === clean(id) &&
      (email === undefined || clean(order.email) === clean(email))
  );
