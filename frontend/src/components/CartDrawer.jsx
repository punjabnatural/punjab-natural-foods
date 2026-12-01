'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Icon, SmartImage } from '@/components/ui';
import { useCart } from '@/hooks/useCart';
import { money } from '@/services/format';

export default function CartDrawer() {
  const { open, setOpen, lines, subtotal, setQuantity, remove, count } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 animate-fade-in bg-ink/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in flex-col bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <h2 className="font-serif text-xl font-semibold">Your Cart <span className="text-sm font-normal text-ink/50">({count})</span></h2>
          <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-ink/5" aria-label="Close cart"><Icon name="close" /></button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="rounded-full bg-gold-soft p-5 text-gold-dark"><Icon name="bag" size={32} /></div>
            <p className="font-serif text-lg">Your cart is empty</p>
            <p className="text-sm text-ink/60">Discover our raw honey and organic butter.</p>
            <Link href="/shop" onClick={() => setOpen(false)} className="btn-gold">Start Shopping</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto px-6">
              {lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ink"><SmartImage src={l.image} alt={l.name} sizes="80px" /></div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${l.slug}`} onClick={() => setOpen(false)} className="line-clamp-1 font-serif font-semibold hover:text-gold-dark">{l.name}</Link>
                    <p className="text-xs text-ink/55">{l.variant.label}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-ink/15">
                        <button onClick={() => setQuantity(l.variantId, l.quantity - 1)} className="p-1.5 hover:text-gold-dark disabled:opacity-30" disabled={l.quantity <= 1} aria-label="Decrease quantity"><Icon name="minus" size={14} /></button>
                        <span className="w-7 text-center text-sm font-semibold">{l.quantity}</span>
                        <button onClick={() => setQuantity(l.variantId, l.quantity + 1)} className="p-1.5 hover:text-gold-dark disabled:opacity-30" disabled={l.quantity >= l.stock} aria-label="Increase quantity"><Icon name="plus" size={14} /></button>
                      </div>
                      <span className="text-sm font-bold">{money(l.lineTotal)}</span>
                    </div>
                  </div>
                  <button onClick={() => remove(l.variantId)} className="self-start p-1 text-ink/40 hover:text-bad" aria-label={`Remove ${l.name}`}><Icon name="trash" size={18} /></button>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-ink/10 bg-cream px-6 py-5">
              <div className="flex items-center justify-between"><span className="text-sm text-ink/60">Subtotal</span><span className="text-lg font-bold">{money(subtotal)}</span></div>
              <p className="text-xs text-ink/50">Shipping and promo codes are applied at checkout.</p>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/cart" onClick={() => setOpen(false)} className="btn-outline">View Cart</Link>
                <Link href="/checkout" onClick={() => setOpen(false)} className="btn-gold">Checkout</Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
