import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { findProduct, memberships } from './data/products';
import { comingFor } from './lib/incoming';
import { trackAddToCart, trackAddToCartFull, trackRemoveFromCart } from './lib/tracking';

/*
 * Site UI state plus the cart, which mirrors WooCommerce (Voltera's
 * CartContext pattern). The browser only ever talks to /api/cart; the cart
 * token stays in an httpOnly cookie and every figure (prices, discounts,
 * shipping, tax, totals) comes back from WooCommerce. Nothing is priced here.
 */

const Context = createContext(null);

const QUANTITY_PAUSE_MS = 400;

const EMPTY = { items: [], itemCount: 0, subtotal: 0, discount: 0, shipping: null, tax: 0, total: 0, fees: [], coupons: [], giftTiers: null, chosenGifts: [], needsShipping: true, currency: 'USD' };

async function cartRequest(body) {
  const res = await fetch('/api/cart', body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }
    : { credentials: 'same-origin', cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, ...data };
}

/** The WooCommerce id to add for a storefront product + size label. */
function purchasableId(product, size) {
  const variant = product.sizes.find((s) => s.size === size) || product.sizes[0];
  return { variant, id: variant?.variationId || product.wcId || null };
}

export function SiteProvider({ children }) {
  const [cart, setCart] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  // WooCommerce has told us what is in the cart. Until then it is loading, never "empty" (Devin, 23 Dec 2026).
  const [known, setKnown] = useState(false);
  const [pending, setPending] = useState(0);
  const [busyKeys, setBusyKeys] = useState(() => new Set());
  const [cartError, setCartError] = useState(null);
  // The products being added right now: their buttons show a loader, and a second press waits for the first.
  const [adding, setAdding] = useState([]);
  const addingRef = useRef([]);
  const markAdding = useCallback((ids) => { addingRef.current = ids; setAdding(ids); }, []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // The free gifts window: "cart", or "checkout" when Checkout was pressed with gifts still to choose.
  const [giftsFor, setGiftsFor] = useState(null);
  const [quickView, setQuickView] = useState(null);
  const [toast, setToast] = useState(null);
  // Only the browser knows whether this visitor passed the age gate, so the server's page has it open. It is
  // settled here before anything is painted (src/lib/first-paint.js hides it from the start for those who did).
  const [gateOpen, setGateOpen] = useState(true);
  const [gateKnown, setGateKnown] = useState(false);
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem('peak-age-ok') || sessionStorage.getItem('peak-age-ok') || /[?&]preview/.test(location.search)) setGateOpen(false);
    } catch { /* storage is blocked: the gate stays */ }
    setGateKnown(true);
  }, []);
  // Selections on their way to WooCommerce, shown in the cart at once as "Adding…", without a price (src/useCartLines.js).
  const [incoming, setIncoming] = useState([]);
  const incomingRef = useRef([]);
  const markIncoming = useCallback((list) => { incomingRef.current = list; setIncoming(list); }, []);
  // Changes go to WooCommerce one after another: two quick first adds would otherwise start two carts.
  const queue = useRef(Promise.resolve());
  const writes = useRef({ open: 0, started: 0, reread: false });
  const [failures, setFailures] = useState(0);
  // Quantities the shopper set that WooCommerce has not answered yet (0 = removing), shown at once, as on
  // StrikePoint. Quick clicks on + and - become one request after a short pause.
  const [edits, setEdits] = useState({});
  const editsRef = useRef({});
  const timers = useRef({});
  // The cart as last answered, for the tracking tags' "how many were there before" (src/lib/tracking.js).
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const lineOf = (key) => cartRef.current.items.find((item) => item.key === key);
  const setEdit = useCallback((key, quantity) => {
    const next = { ...editsRef.current };
    if (quantity === undefined) delete next[key];
    else next[key] = quantity;
    editsRef.current = next;
    setEdits(next);
  }, []);
  // WooCommerce answered: the mark goes, unless a newer click is already waiting.
  const settle = useCallback((key, quantity) => {
    if (editsRef.current[key] === quantity) setEdit(key, undefined);
  }, [setEdit]);

  const apply = useCallback((result) => {
    if (result.cart) {
      cartRef.current = result.cart;
      setCart(result.cart);
      setKnown(true);
    }
    if (!result.ok) {
      const message = result.error || 'That change could not be made to your cart.';
      setCartError(message);
      setToast({ error: true, message });
    } else {
      setCartError(null);
    }
    return result;
  }, []);

  const refresh = useCallback(async () => {
    // While a change is on its way its own answer carries the newer cart, so a read never overwrites it.
    if (writes.current.open) { writes.current.reread = true; return; }
    const { started } = writes.current;
    try {
      const result = await cartRequest();
      if (writes.current.started === started) apply(result);
      else if (writes.current.open) writes.current.reread = true;
    } catch {
      setCartError('Your cart is temporarily unavailable.');
    } finally {
      setReady(true);
    }
  }, [apply]);

  // Load once, and again when the tab comes back (another tab, or the
  // return from WooCommerce checkout, may have changed it).
  useEffect(() => {
    refresh();
    const onFocus = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [refresh]);

  // onStart runs when this change's turn comes, onAnswer right before its cart is shown.
  const send = useCallback(async (body, keys = [], { onStart, onAnswer } = {}) => {
    writes.current.open += 1;
    writes.current.started += 1;
    const turn = queue.current;
    let done;
    queue.current = new Promise((resolve) => { done = resolve; });
    setPending((n) => n + 1);
    if (keys.length) setBusyKeys((prev) => new Set([...prev, ...keys]));
    let result;
    try {
      await turn;
      onStart?.();
      result = await cartRequest(body);
    } catch {
      result = { ok: false, error: 'The store did not answer. Your cart was not changed — please try again.' };
    }
    try {
      onAnswer?.();
      if (!result.ok) setFailures((n) => n + 1);
      // Without a cart in the answer nobody knows what is in it now: read it once the changes are through.
      if (!result.cart) writes.current.reread = true;
      return apply(result);
    } finally {
      done();
      writes.current.open -= 1;
      setPending((n) => n - 1);
      if (!writes.current.open && writes.current.reread) { writes.current.reread = false; refresh(); }
      if (keys.length) setBusyKeys((prev) => { const next = new Set(prev); keys.forEach((k) => next.delete(k)); return next; });
    }
  }, [apply, refresh]);

  const add = useCallback(async (productId, size, quantity = 1) => {
    const product = findProduct(productId);
    if (!product || addingRef.current.includes(product.id)) return false;
    const { variant, id } = purchasableId(product, size);
    setQuickView(null);
    if (!id) {
      setToast({ error: true, message: `${product.name} isn't sold online yet.` });
      return false;
    }
    // Open the cart straight away so the shopper sees it update.
    setDrawerOpen(true);
    // Under the name the button used too: the membership page's differ from the catalogue's.
    const mark = [product.id, productId];
    markAdding([...addingRef.current, ...mark]);
    // A new quantity of this same item that is still in its short pause goes first, or it would undo this add.
    const same = cartRef.current.items.find((item) => item.id === id && !item.free);
    if (same) timers.current[same.key]?.run();
    const coming = { id, product, variant, quantity: product.single ? 1 : quantity };
    const arrived = () => markIncoming(incomingRef.current.filter((item) => item !== coming));
    try {
      if (product.single) {
        // One membership per order: a new plan replaces the other.
        const slugs = new Set(memberships.map((m) => m.id));
        const current = cart.items.filter((item) => slugs.has(item.slug));
        if (current.some((item) => item.id === id)) return false;
        markIncoming([...incomingRef.current, coming]);
        for (const item of current) {
          const removed = await send({ action: 'remove', key: item.key }, [item.key]);
          if (removed.ok) trackRemoveFromCart(item.id, item.quantity, removed.cart);
        }
        quantity = 1;
      } else {
        markIncoming([...incomingRef.current, coming]);
      }
      const result = await send({ action: 'add', id, quantity }, [], { onAnswer: arrived });
      if (result.ok) {
        trackAddToCart(id, quantity, result.cart);
        trackAddToCartFull(id, quantity);
        setToast({ product, size: variant?.size, quantity });
      }
      return Boolean(result.ok);
    } finally {
      arrived();
      markAdding(addingRef.current.filter((item) => !mark.includes(item)));
    }
  }, [cart.items, send, markAdding, markIncoming]);

  const setQuantity = useCallback((key, quantity) => {
    clearTimeout(timers.current[key]?.timer);
    delete timers.current[key];
    if (quantity <= 0) {
      setEdit(key, 0);
      const line = lineOf(key);
      return send({ action: 'remove', key }, [key])
        .then((result) => {
          if (result.ok && line) trackRemoveFromCart(line.id, line.quantity, result.cart);
          return result;
        })
        .finally(() => settle(key, 0));
    }
    setEdit(key, quantity);
    return new Promise((resolve) => {
      const run = () => {
        clearTimeout(timers.current[key]?.timer);
        delete timers.current[key];
        let line;
        send({ action: 'update', key, quantity }, [key], { onStart: () => { line = lineOf(key); } })
          .then((result) => {
            if (result.ok && line) {
              if (quantity > line.quantity) trackAddToCart(line.id, quantity - line.quantity, result.cart);
              else if (quantity < line.quantity) trackRemoveFromCart(line.id, line.quantity - quantity, result.cart);
            }
            return result;
          })
          .finally(() => settle(key, quantity))
          .then(resolve);
      };
      timers.current[key] = { run, timer: setTimeout(run, QUANTITY_PAUSE_MS) };
    });
  }, [send, setEdit, settle]);

  const change = useCallback((key, delta) => {
    const line = cart.items.find((item) => item.key === key);
    if (!line) return;
    const now = editsRef.current[key] ?? line.quantity + comingFor(incomingRef.current, line);
    return setQuantity(key, now + delta);
  }, [cart.items, setQuantity]);

  const remove = useCallback((key) => setQuantity(key, 0), [setQuantity]);
  const clearCart = useCallback(() => send({ action: 'clear' }), [send]);
  const applyCoupon = useCallback((code) => send({ action: 'apply-coupon', code }), [send]);
  const chooseGifts = useCallback((level, ids) => send({ action: 'gifts', level, ids }), [send]);
  const removeCoupon = useCallback((code) => send({ action: 'remove-coupon', code }), [send]);

  const count = cart.itemCount + incoming.reduce((sum, item) => sum + item.quantity, 0);
  // Something is still on its way to WooCommerce: Checkout waits for it (src/components/ProductBits.jsx).
  const settling = pending > 0 || Object.keys(edits).length > 0;

  useEffect(() => { document.body.style.overflow = (gateOpen && gateKnown) || drawerOpen || menuOpen || quickView ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [gateOpen, gateKnown, drawerOpen, menuOpen, quickView]);
  useEffect(() => {
    const close = event => { if (event.key === 'Escape') { setDrawerOpen(false); setMenuOpen(false); setQuickView(null); } };
    window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close);
  }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), toast.error ? 4200 : 2400); return () => clearTimeout(timer); }, [toast]);

  const value = useMemo(() => ({
    cart, count, ready, known, pending: pending > 0, adding, incoming, settling, failures, busyKeys, edits, cartError, refresh,
    add, change, setQuantity, remove, clearCart, applyCoupon, removeCoupon, chooseGifts, giftsFor, setGiftsFor,
    drawerOpen, setDrawerOpen, menuOpen, setMenuOpen, quickView, setQuickView, toast, setToast, gateOpen, gateKnown, setGateOpen,
  }), [cart, count, ready, known, pending, adding, incoming, settling, failures, busyKeys, edits, cartError, refresh, add, change, setQuantity, remove, clearCart, applyCoupon, removeCoupon, chooseGifts, giftsFor, drawerOpen, menuOpen, quickView, toast, gateOpen, gateKnown]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSite = () => useContext(Context);
