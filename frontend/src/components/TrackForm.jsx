'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Spinner } from '@/components/ui';
import { OrderBreakdown, StatusTimeline } from '@/components/OrderDetails';
import { api } from '@/services/api';

export default function TrackForm() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState({ status: 'idle' });

  async function onSubmit(e) {
    e.preventDefault();
    setState({ status: 'loading' });
    try {
      const order = await api.trackOrder(orderNumber, phone);
      setState({ status: 'done', order });
    } catch (err) {
      setState({ status: 'error', message: err.status === 404 ? 'We could not find an order with those details. Please check the order number and phone number.' : err.message });
    }
  }

  const order = state.order;

  return (
    <>
      <form onSubmit={onSubmit} className="mt-10 rounded-3xl bg-white p-6 shadow-soft sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="orderNumber" className="label">Order number</label>
            <input id="orderNumber" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="PNF-000123" className="field" autoComplete="off" /></div>
          <div><label htmlFor="trackPhone" className="label">Phone number</label>
            <input id="trackPhone" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX XXXXXXX" className="field" autoComplete="tel" /></div>
        </div>
        <button disabled={state.status === 'loading'} className="btn-gold mt-6 w-full">{state.status === 'loading' ? <><Spinner /> Searching…</> : 'Track Order'}</button>
        {state.status === 'error' && <p role="alert" className="mt-4 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{state.message}</p>}
      </form>

      {order && (
        <div className="mt-8 animate-fade-up rounded-3xl bg-white p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">{order.orderNumber}</h2>
            <span className="text-sm text-ink/55">For {order.customerName}</span>
          </div>
          <div className="mt-6"><StatusTimeline status={order.status} /></div>
          <p className="mt-6 text-sm text-ink/65">Delivering to {order.address}, {order.city}</p>
          <div className="mt-6 border-t border-ink/10 pt-6"><OrderBreakdown order={order} /></div>
        </div>
      )}
    </>
  );
}
