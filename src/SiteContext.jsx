import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { findProduct } from './data/products';

const Context = createContext(null);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

export function SiteProvider({ children }) {
  const [cart, setCart] = useState(() => read('peak-cart2', {}));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickView, setQuickView] = useState(null);
  const [toast, setToast] = useState(null);
  const [gateOpen, setGateOpen] = useState(() => {
    try { return !localStorage.getItem('peak-age-ok') && !sessionStorage.getItem('peak-age-ok') && !/[?&]preview/.test(location.search); } catch { return true; }
  });
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  useEffect(() => { try { localStorage.setItem('peak-cart2', JSON.stringify(cart)); } catch {} }, [cart]);
  useEffect(() => { document.body.style.overflow = gateOpen || drawerOpen || menuOpen || quickView ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [gateOpen, drawerOpen, menuOpen, quickView]);
  useEffect(() => {
    const close = event => { if (event.key === 'Escape') { setDrawerOpen(false); setMenuOpen(false); setQuickView(null); } };
    window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close);
  }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), 2400); return () => clearTimeout(timer); }, [toast]);
  const add = (id, size, quantity = 1) => {
    const product = findProduct(id);
    if (!product) return;
    const chosen = size || product.sizes[0].size;
    const key = `${id}|${chosen}`;
    setCart(previous => {
      // A membership is one per order: adding one replaces any other.
      if (product.single) {
        const next = Object.fromEntries(Object.entries(previous).filter(([line]) => findProduct(line.split('|')[0])?.category !== product.category));
        return { ...next, [key]: 1 };
      }
      return { ...previous, [key]: (previous[key] || 0) + quantity };
    });
    // Open the cart so the shopper sees the shipping meter and suggestions.
    setQuickView(null);
    setDrawerOpen(true);
  };
  const change = (key, delta) => setCart(previous => {
    const next = { ...previous }; next[key] = Math.max(0, (next[key] || 0) + delta); if (!next[key]) delete next[key]; return next;
  });
  const remove = key => setCart(previous => { const next = { ...previous }; delete next[key]; return next; });
  const clearCart = () => setCart({});
  const value = useMemo(() => ({ cart, count, add, change, remove, clearCart, drawerOpen, setDrawerOpen, menuOpen, setMenuOpen, quickView, setQuickView, toast, gateOpen, setGateOpen }), [cart, count, drawerOpen, menuOpen, quickView, toast, gateOpen]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSite = () => useContext(Context);
