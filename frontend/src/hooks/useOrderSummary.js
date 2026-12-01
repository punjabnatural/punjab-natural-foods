'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useCart } from '@/hooks/useCart';

const PROMO_KEY = 'pureharvest-promo';

/**
 * Totals shown in cart and checkout. Display only: the server recalculates everything from the database when the order is placed.
 */
export function useOrderSummary() {
  const { subtotal, ready } = useCart();
  const [settings, setSettings] = useState({ shippingFee: 0, freeShippingThreshold: Infinity, currency: 'PKR' });
  const [promo, setPromo] = useState(null);      // { code, discountAmount }
  const [promoError, setPromoError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => { api.settings().then(setSettings).catch(() => {}); }, []);

  const validate = useCallback(async (code) => {
    setChecking(true);
    setPromoError('');
    try {
      const r = await api.validatePromo(code, subtotal);
      setPromo({ code: r.code, discountAmount: r.discountAmount });
      try { sessionStorage.setItem(PROMO_KEY, r.code); } catch { /* ignore */ }
      return true;
    } catch (e) {
      setPromo(null);
      setPromoError(e.message);
      try { sessionStorage.removeItem(PROMO_KEY); } catch { /* ignore */ }
      return false;
    } finally { setChecking(false); }
  }, [subtotal]);

  // Restore an applied code, and re-validate whenever the subtotal changes.
  useEffect(() => {
    if (!ready || subtotal <= 0) { setPromo(null); return; }
    let code = null;
    try { code = sessionStorage.getItem(PROMO_KEY); } catch { /* ignore */ }
    if (code) validate(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, subtotal]);

  const removePromo = () => {
    setPromo(null);
    setPromoError('');
    try { sessionStorage.removeItem(PROMO_KEY); } catch { /* ignore */ }
  };

  const discount = promo?.discountAmount || 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 ? 0 : afterDiscount >= settings.freeShippingThreshold ? 0 : settings.shippingFee;

  return {
    settings, promo, promoError, checking, applyPromo: validate, removePromo,
    subtotal, discount, shipping, total: afterDiscount + shipping,
    clearPromo: removePromo,
  };
}
