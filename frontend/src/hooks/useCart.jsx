'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';

const STORAGE_KEY = 'pureharvest-cart-v1';
const CartContext = createContext(null);

/*
 * A cart line holds everything needed to render it and to switch variants without another request:
 * { variantId, productId, slug, name, image, quantity, variants: [{id,label,price,discount_price,stock}] }
 * Prices shown here are for display only; the server re-prices every line at checkout.
 */

const effective = (v) => v.discount_price ?? v.price;

function reducer(state, action) {
  switch (action.type) {
    case 'hydrate':
      return action.items;
    case 'add': {
      const { item } = action;
      const existing = state.find((l) => l.variantId === item.variantId);
      if (existing) {
        return state.map((l) => (l.variantId === item.variantId
          ? { ...l, quantity: Math.min(l.quantity + item.quantity, Math.max(1, Math.min(50, item.stock ?? 50))) } : l));
      }
      return [...state, { ...item, quantity: Math.min(item.quantity, Math.max(1, item.stock ?? 50)) }];
    }
    case 'remove':
      return state.filter((l) => l.variantId !== action.variantId);
    case 'quantity':
      return state.map((l) => {
        if (l.variantId !== action.variantId) return l;
        const v = l.variants.find((x) => x.id === l.variantId);
        const max = Math.max(1, Math.min(50, v?.stock ?? 50));
        return { ...l, quantity: Math.min(max, Math.max(1, action.quantity)) };
      });
    case 'variant': {
      const target = action.newVariantId;
      return state.flatMap((l) => {
        if (l.variantId !== action.variantId) return [l];
        const nv = l.variants.find((x) => x.id === target);
        if (!nv) return [l];
        const dupe = state.find((o) => o.variantId === target && o !== l);
        if (dupe) return []; // merge into the existing line (handled below)
        return [{ ...l, variantId: target, quantity: Math.min(l.quantity, Math.max(1, nv.stock)) }];
      });
    }
    case 'sync': {
      // Refresh display data (prices, stock, names) from the API.
      return state.map((l) => {
        const fresh = action.products[l.slug];
        if (!fresh) return l;
        const variants = fresh.variants.map((v) => ({ id: v.id, label: v.label, price: v.price, discount_price: v.discount_price, stock: v.stock }));
        const cur = variants.find((v) => v.id === l.variantId);
        return {
          ...l, name: fresh.name, image: fresh.images?.[0] ?? l.image, variants,
          quantity: cur ? Math.min(l.quantity, Math.max(1, cur.stock || 1)) : l.quantity,
          unavailable: !cur || cur.stock === 0,
        };
      });
    }
    case 'clear':
      return [];
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, []);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: 'hydrate', items: JSON.parse(raw) });
    } catch { /* corrupted or blocked storage: start empty */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items, ready]);

  // Keep carts in sync across tabs.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) dispatch({ type: 'hydrate', items: JSON.parse(e.newValue) });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback((item) => { dispatch({ type: 'add', item }); setOpen(true); }, []);
  const remove = useCallback((variantId) => dispatch({ type: 'remove', variantId }), []);
  const setQuantity = useCallback((variantId, quantity) => dispatch({ type: 'quantity', variantId, quantity }), []);
  const changeVariant = useCallback((variantId, newVariantId) => dispatch({ type: 'variant', variantId, newVariantId }), []);
  const sync = useCallback((products) => dispatch({ type: 'sync', products }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(() => {
    const lines = items.map((l) => {
      const v = l.variants.find((x) => x.id === l.variantId) || l.variants[0];
      return { ...l, variant: v, unitPrice: effective(v), originalPrice: v.price, lineTotal: effective(v) * l.quantity, stock: v.stock };
    });
    return {
      ready, lines, open, setOpen,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
      add, remove, setQuantity, changeVariant, sync, clear,
    };
  }, [items, ready, open, add, remove, setQuantity, changeVariant, sync, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
};
