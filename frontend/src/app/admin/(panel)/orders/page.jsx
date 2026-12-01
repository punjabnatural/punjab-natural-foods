'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { Empty, ErrorBox, FormError, Loading, Modal, OrderBadge, PageHeader, Pagination, useToast } from '@/components/admin/AdminUI';
import { Spinner } from '@/components/ui';
import { dateTime, money, STATUS_LABELS } from '@/services/format';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
// Mirrors the server's allowed transitions.
const NEXT = { pending: ['confirmed', 'processing', 'cancelled'], confirmed: ['processing', 'shipped', 'cancelled'], processing: ['shipped', 'delivered', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] };

function OrderModal({ id, onClose, onChanged }) {
  const toast = useToast();
  const { data: o, error, loading, reload } = useAdminQuery(`orders/${id}`);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function update() {
    setBusy(true); setErr('');
    try {
      await adminApi.patch(`orders/${id}/status`, { status });
      toast(`Order marked ${STATUS_LABELS[status].toLowerCase()}`); setStatus(''); await reload(); onChanged();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const allowed = o ? NEXT[o.status] : [];

  return (
    <Modal title={o ? `Order ${o.order_number}` : 'Order'} onClose={onClose} wide>
      {loading && !o ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="space-y-6 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><OrderBadge status={o.status} /><span className="text-neutral-500">{dateTime(o.created_at)}</span></div><span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold">{o.payment_method === 'COD' ? 'Cash on Delivery' : o.payment_method}</span></div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div><h3 className="a-label">Customer</h3><p className="font-semibold">{o.customer_name}</p><p>{o.phone}</p>{o.email && <p className="text-neutral-500">{o.email}</p>}</div>
            <div><h3 className="a-label">Delivery address</h3><p>{o.address}</p><p>{o.city}</p>{o.instructions && <p className="mt-1 rounded-lg bg-gold-soft px-3 py-2 text-xs text-ink/70">Note: {o.instructions}</p>}</div>
          </div>

          <div className="overflow-hidden rounded-xl border border-neutral-200">
            <table className="w-full"><thead className="bg-neutral-50"><tr><th className="a-th">Item</th><th className="a-th text-right">Price</th><th className="a-th text-right">Qty</th><th className="a-th text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">{o.items.map((i, k) => (
                <tr key={k}><td className="a-td"><span className="font-semibold">{i.product_name}</span><span className="block text-xs text-neutral-500">{i.variant_label}</span></td><td className="a-td text-right">{money(i.unit_price)}</td><td className="a-td text-right">{i.quantity}</td><td className="a-td text-right font-semibold">{money(i.line_total)}</td></tr>
              ))}</tbody></table>
            <dl className="space-y-1.5 border-t border-neutral-200 bg-neutral-50 px-4 py-3">
              <div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
              {o.discount_amount > 0 && <div className="flex justify-between text-ok"><dt>Discount ({o.discount_code})</dt><dd>- {money(o.discount_amount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-neutral-500">Delivery</dt><dd>{o.shipping_fee ? money(o.shipping_fee) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </div>

          <div className="rounded-xl border border-neutral-200 p-4">
            <h3 className="a-label">Update status</h3>
            {allowed.length === 0 ? <p className="text-neutral-500">This order is {STATUS_LABELS[o.status].toLowerCase()} and can no longer be changed.</p> : (
              <>
                <FormError error={err} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className="a-input max-w-xs" aria-label="New status">
                    <option value="">Select new status…</option>{allowed.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                  <button className={status === 'cancelled' ? 'a-btn bg-bad text-white hover:bg-red-600' : 'a-btn-gold'} disabled={!status || busy} onClick={update}>{busy ? <Spinner /> : status === 'cancelled' ? 'Cancel order' : 'Update'}</button>
                </div>
                {status === 'cancelled' && <p className="mt-2 text-xs text-neutral-500">Cancelling returns the ordered quantities to stock.</p>}
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Content() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [debounced, setDebounced] = useState(search);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const { data, error, loading, reload } = useAdminQuery(`orders${qs({ status, search: debounced, from, to, page, limit: 12 })}`);

  return (
    <>
      <PageHeader title="Orders" subtitle="Review and fulfil customer orders." />
      <div className="a-card overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-neutral-200 px-4 pt-4">
          {['', ...STATUSES].map((s) => (
            <button key={s || 'all'} onClick={() => { setStatus(s); setPage(1); }} className={`-mb-px rounded-t-lg border-b-2 px-3 py-2 text-sm font-semibold transition ${status === s ? 'border-gold text-ink' : 'border-transparent text-neutral-500 hover:text-ink'}`}>{s ? STATUS_LABELS[s] : 'All'}</button>
          ))}
        </div>
        <div className="grid gap-3 border-b border-neutral-200 p-4 sm:grid-cols-[1fr_160px_160px]">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order number, name or phone…" className="a-input" aria-label="Search orders" />
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="a-input" aria-label="From date" />
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="a-input" aria-label="To date" />
        </div>

        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.items.length === 0 ? <Empty title="No orders found" text="Orders placed in the store will appear here." /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-neutral-50"><tr><th className="a-th">Order</th><th className="a-th">Customer</th><th className="a-th">Phone</th><th className="a-th">Products</th><th className="a-th text-right">Total</th><th className="a-th">Payment</th><th className="a-th">Date</th><th className="a-th">Status</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {data.items.map((o) => (
                <tr key={o.id} onClick={() => setOpenId(o.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenId(o.id)} tabIndex={0} className="cursor-pointer hover:bg-gold-soft/40 focus:bg-gold-soft/40">
                  <td className="a-td font-bold">{o.order_number}</td><td className="a-td">{o.customer_name}</td><td className="a-td text-neutral-600">{o.phone}</td>
                  <td className="a-td max-w-[240px]"><span className="block truncate text-neutral-700">{o.items.map((i) => `${i.product_name} (${i.variant_label}) ×${i.quantity}`).join(', ')}</span></td>
                  <td className="a-td text-right font-semibold">{money(o.total)}</td><td className="a-td text-neutral-600">COD</td>
                  <td className="a-td whitespace-nowrap text-neutral-500">{dateTime(o.created_at)}</td><td className="a-td"><OrderBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody></table></div>
        )}
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>
      {openId && <OrderModal id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}

export default function OrdersPage() {
  return <Suspense fallback={<Loading />}><Content /></Suspense>;
}
