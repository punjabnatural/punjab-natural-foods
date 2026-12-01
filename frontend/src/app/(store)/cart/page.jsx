'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Icon, SmartImage } from '@/components/ui';
import OrderSummary from '@/components/OrderSummary';
import { useCart } from '@/hooks/useCart';
import { useOrderSummary } from '@/hooks/useOrderSummary';
import { api } from '@/services/api';
import { money } from '@/services/format';

export default function CartPage() {
  const cart = useCart();
  const { lines, ready, setQuantity, remove, changeVariant, sync } = cart;
  const summary = useOrderSummary();

  // Refresh prices and stock for the products in the cart.
  const slugKey = [...new Set(lines.map((l) => l.slug))].sort().join('|');
  useEffect(() => {
    if (!ready || !slugKey) return;
    let alive = true;
    Promise.all(slugKey.split('|').map((s) => api.productFresh(s).then((p) => [s, p]).catch(() => null)))
      .then((res) => { if (alive) sync(Object.fromEntries(res.filter(Boolean))); });
    return () => { alive = false; };
  }, [ready, slugKey, sync]);

  if (!ready) {
    return <div className="container-x py-20"><div className="skeleton h-64 w-full" /></div>;
  }

  const blocked = lines.some((l) => l.stock === 0);

  return (
    <div className="container-x py-12">
      <h1 className="text-3xl font-semibold sm:text-4xl">Your Cart</h1>
      <div className="mt-2 h-px w-16 bg-gold" />

      {lines.length === 0 ? (
        <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-12 text-center shadow-soft">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold-soft text-gold-dark"><Icon name="bag" size={34} /></div>
          <h2 className="mt-6 font-serif text-2xl font-semibold">Your cart is empty</h2>
          <p className="mt-2 text-ink/60">Add some golden goodness to get started.</p>
          <Link href="/shop" className="btn-gold mt-8">Continue Shopping</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-4">
            {lines.map((l) => (
              <li key={l.variantId} className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-soft sm:flex-row">
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-ink"><SmartImage src={l.image} alt={l.name} sizes="112px" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/products/${l.slug}`} className="font-serif text-lg font-semibold hover:text-gold-dark">{l.name}</Link>
                    <button onClick={() => remove(l.variantId)} className="p-1 text-ink/40 hover:text-bad" aria-label={`Remove ${l.name}`}><Icon name="trash" size={18} /></button>
                  </div>

                  <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                    <div>
                      <label htmlFor={`v-${l.variantId}`} className="label">Size</label>
                      <select id={`v-${l.variantId}`} value={l.variantId} onChange={(e) => changeVariant(l.variantId, Number(e.target.value))} className="field py-2">
                        {l.variants.map((v) => <option key={v.id} value={v.id} disabled={v.stock === 0}>{v.label} · {money(v.discount_price ?? v.price)}{v.stock === 0 ? ' (sold out)' : ''}</option>)}
                      </select>
                    </div>
                    <div>
                      <span className="label">Quantity</span>
                      <div className="flex w-fit items-center rounded-full border border-ink/15">
                        <button onClick={() => setQuantity(l.variantId, l.quantity - 1)} disabled={l.quantity <= 1} className="p-2.5 hover:text-gold-dark disabled:opacity-30" aria-label="Decrease quantity"><Icon name="minus" size={14} /></button>
                        <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{l.quantity}</span>
                        <button onClick={() => setQuantity(l.variantId, l.quantity + 1)} disabled={l.quantity >= Math.min(50, l.stock)} className="p-2.5 hover:text-gold-dark disabled:opacity-30" aria-label="Increase quantity"><Icon name="plus" size={14} /></button>
                      </div>
                    </div>
                    <div className="text-right">
                      {l.originalPrice > l.unitPrice && <span className="block text-xs text-ink/40 line-through">{money(l.originalPrice * l.quantity)}</span>}
                      <span className="text-lg font-bold">{money(l.lineTotal)}</span>
                    </div>
                  </div>
                  {l.stock === 0 && <p role="alert" className="mt-3 text-sm font-medium text-bad">This size is out of stock. Choose another size or remove it.</p>}
                  {l.stock > 0 && l.stock <= 5 && <p className="mt-3 text-xs font-medium text-gold-dark">Only {l.stock} left</p>}
                </div>
              </li>
            ))}
            <li className="pt-2"><Link href="/shop" className="text-sm font-semibold text-gold-dark hover:underline">← Continue shopping</Link></li>
          </ul>

          <OrderSummary summary={summary} lines={lines}>
            {blocked ? (
              <button disabled className="btn-gold mt-6 w-full">Resolve out-of-stock items</button>
            ) : (
              <Link href="/checkout" className="btn-gold mt-6 w-full">Proceed to Checkout</Link>
            )}
          </OrderSummary>
        </div>
      )}
    </div>
  );
}
