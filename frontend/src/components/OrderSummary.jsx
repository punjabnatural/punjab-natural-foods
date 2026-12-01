'use client';

import { useState } from 'react';
import { Spinner } from '@/components/ui';
import { money } from '@/services/format';

export default function OrderSummary({ summary, lines, children, showItems = false }) {
  const { subtotal, discount, shipping, total, promo, promoError, checking, applyPromo, removePromo, settings } = summary;
  const [code, setCode] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    if (await applyPromo(code.trim())) setCode('');
  };

  const toFree = settings.freeShippingThreshold - (subtotal - discount);

  return (
    <aside className="h-fit rounded-3xl bg-white p-6 shadow-soft sm:p-8 lg:sticky lg:top-24">
      <h2 className="font-serif text-xl font-semibold">Order Summary</h2>

      {showItems && (
        <ul className="mt-5 divide-y divide-ink/10 text-sm">
          {lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-4 py-3">
              <span className="min-w-0"><span className="block truncate font-medium">{l.name}</span><span className="text-xs text-ink/55">{l.variant.label} × {l.quantity}</span></span>
              <span className="font-semibold">{money(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        {promo ? (
          <div className="flex items-center justify-between rounded-xl bg-ok/10 px-4 py-3 text-sm">
            <span><span className="font-bold text-ok">{promo.code}</span> applied</span>
            <button type="button" onClick={removePromo} className="text-xs font-semibold text-ink/60 underline hover:text-bad">Remove</button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex gap-2">
            <label htmlFor="promo" className="sr-only">Promo code</label>
            <input id="promo" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Promo code" className="field py-2.5 uppercase" autoComplete="off" />
            <button type="submit" className="btn-dark btn-sm shrink-0" disabled={checking || !code.trim()}>{checking ? <Spinner /> : 'Apply'}</button>
          </form>
        )}
        {promoError && !promo && <p role="alert" className="mt-2 text-xs text-bad">{promoError}</p>}
      </div>

      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd className="font-medium">{money(subtotal)}</dd></div>
        {discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd className="font-medium">- {money(discount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink/60">Delivery</dt><dd className="font-medium">{shipping === 0 ? 'Free' : money(shipping)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-4"><dt className="font-semibold">Total</dt><dd className="text-2xl font-bold">{money(total)}</dd></div>
      </dl>
      {shipping > 0 && Number.isFinite(toFree) && toFree > 0 && (
        <p className="mt-4 rounded-xl bg-gold-soft px-4 py-3 text-xs text-ink/70">Add <strong>{money(toFree)}</strong> more for free delivery.</p>
      )}
      <p className="mt-4 text-xs text-ink/50">Payment: Cash on Delivery</p>
      {children}
    </aside>
  );
}
