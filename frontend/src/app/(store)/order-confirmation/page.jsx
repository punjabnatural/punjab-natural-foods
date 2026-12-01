'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui';
import { OrderBreakdown, StatusTimeline } from '@/components/OrderDetails';

export default function ConfirmationPage() {
  const [order, setOrder] = useState(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('pureharvest-last-order');
      setOrder(raw ? JSON.parse(raw) : null);
    } catch { setOrder(null); }
  }, []);

  if (order === undefined) return <div className="container-x py-20"><div className="skeleton mx-auto h-96 max-w-2xl" /></div>;

  if (!order) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-3xl font-semibold">No recent order found</h1>
        <p className="mx-auto mt-3 max-w-md text-ink/60">If you have already ordered, you can look it up with your order ID and phone number.</p>
        <div className="mt-8 flex justify-center gap-3"><Link href="/track" className="btn-gold">Track an Order</Link><Link href="/shop" className="btn-outline">Shop</Link></div>
      </div>
    );
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(order.orderNumber); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  };

  return (
    <div className="container-x py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="animate-fade-up text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold text-ink shadow-gold"><Icon name="check" size={38} /></div>
          <h1 className="mt-6 text-3xl font-semibold sm:text-4xl">Thank you, {order.customerName.split(' ')[0]}!</h1>
          <p className="mt-3 text-ink/65">Your order was placed successfully. We will contact you on <strong>{order.phone}</strong> to confirm delivery.</p>
        </div>

        <div className="mt-10 rounded-3xl bg-ink p-7 text-center text-white shadow-lift">
          <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Your order ID</p>
          <p className="mt-2 font-serif text-4xl font-semibold tracking-wide">{order.orderNumber}</p>
          <button onClick={copy} className="mt-4 text-xs font-semibold text-white/60 underline hover:text-gold">{copied ? 'Copied!' : 'Copy order ID'}</button>
          <p className="mt-4 text-xs text-white/50">Use this ID and your phone number in the Track Order section to check your order status.</p>
        </div>

        <div className="mt-6 rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <StatusTimeline status={order.status} />
          <div className="mt-8 grid gap-6 border-t border-ink/10 pt-8 text-sm sm:grid-cols-2">
            <div><h2 className="label">Delivering to</h2><p className="font-medium">{order.customerName}</p><p className="text-ink/65">{order.address}, {order.city}</p></div>
            <div><h2 className="label">Payment</h2><p className="font-medium">Cash on Delivery</p><p className="text-ink/65">Pay {`Rs ${order.total.toLocaleString()}`} on arrival</p></div>
          </div>
          <div className="mt-8 border-t border-ink/10 pt-8"><h2 className="mb-2 font-serif text-xl font-semibold">Order Summary</h2><OrderBreakdown order={order} /></div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/track?order=${encodeURIComponent(order.orderNumber)}`} className="btn-dark">Track Order</Link>
          <Link href="/shop" className="btn-outline">Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
}
