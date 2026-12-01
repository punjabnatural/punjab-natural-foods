'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { Empty, ErrorBox, FormError, Loading, Modal, OrderBadge, PageHeader, Pagination, useToast } from '@/components/admin/AdminUI';
import { Spinner } from '@/components/ui';
import { dateOnly, dateTime, money, STATUS_LABELS } from '@/services/format';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
// Mirrors the server's allowed transitions.
const NEXT = { pending: ['confirmed', 'processing', 'cancelled'], confirmed: ['processing', 'shipped', 'cancelled'], processing: ['shipped', 'delivered', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] };

function OrderCard({ order, onOpen, onUpdate, onDragStart, busy, compact = false }) {
  const [nextStatus, setNextStatus] = useState('');
  const allowed = NEXT[order.status] || [];

  useEffect(() => { setNextStatus(''); }, [order.status]);

  async function move() {
    if (!nextStatus) return;
    const updated = await onUpdate(order, nextStatus);
    if (updated) setNextStatus('');
  }

  return (
    <article
      draggable={!compact && allowed.length > 0}
      onDragStart={(event) => {
        if (event.target instanceof Element && event.target.closest('button, select')) {
          event.preventDefault();
          return;
        }
        onDragStart(event, order);
      }}
      onDragEnd={() => onDragStart(null, null)}
      className={`rounded-xl border border-neutral-200 bg-white p-3 shadow-sm ${!compact && allowed.length ? 'cursor-grab active:cursor-grabbing' : ''}`}
      aria-label={`Order ${order.order_number}, ${STATUS_LABELS[order.status]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={() => onOpen(order.id)} className="min-w-0 text-left">
          <span className="block font-bold text-ink hover:text-gold-dark">{order.order_number}</span>
          <span className="mt-0.5 block truncate text-sm text-neutral-600">{order.customer_name}</span>
        </button>
        <OrderBadge status={order.status} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-neutral-500">
        <time dateTime={order.created_at}>{compact ? dateTime(order.created_at) : dateOnly(order.created_at)}</time>
        <span className="font-semibold text-ink">{money(order.total)}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-600">
        {order.items.map((item) => `${item.product_name} ×${item.quantity}`).join(', ')}
      </p>
      {allowed.length > 0 ? (
        <div className="mt-3 flex items-center gap-2 border-t border-neutral-100 pt-3">
          <select
            value={nextStatus}
            onChange={(event) => setNextStatus(event.target.value)}
            className="a-input min-w-0 flex-1 py-2 text-xs"
            aria-label={`Move order ${order.order_number} to status`}
            disabled={busy}
          >
            <option value="">Move to…</option>
            {allowed.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
          </select>
          <button
            type="button"
            onClick={move}
            className={nextStatus === 'cancelled' ? 'a-btn bg-bad px-3 py-2 text-xs text-white hover:bg-red-600' : 'a-btn-gold px-3 py-2 text-xs'}
            disabled={!nextStatus || busy}
          >
            {busy ? <Spinner /> : nextStatus === 'cancelled' ? 'Cancel' : 'Move'}
          </button>
        </div>
      ) : (
        <p className="mt-3 border-t border-neutral-100 pt-3 text-xs text-neutral-500">Status is final</p>
      )}
    </article>
  );
}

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
  const toast = useToast();
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [debounced, setDebounced] = useState(search);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [draggedOrderId, setDraggedOrderId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const { data, error, loading, reload } = useAdminQuery(`orders${qs({ status, search: debounced, from, to, page, limit: 100 })}`);

  async function updateOrder(order, nextStatus) {
    if (nextStatus === 'cancelled' && !window.confirm(`Cancel ${order.order_number}? The ordered quantities will be returned to inventory.`)) return false;
    setBusyOrderId(order.id);
    try {
      await adminApi.patch(`orders/${order.id}/status`, { status: nextStatus });
      toast(`Order ${order.order_number} moved to ${STATUS_LABELS[nextStatus].toLowerCase()}`);
      await reload();
      return true;
    } catch (updateError) {
      toast(updateError.message, 'error');
      return false;
    } finally {
      setBusyOrderId(null);
    }
  }

  function startDrag(event, order) {
    if (!order) {
      setDraggedOrderId(null);
      setDragOverStatus(null);
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(order.id));
    setDraggedOrderId(order.id);
  }

  function allowDrop(event, targetStatus) {
    const dragged = data?.items.find((order) => order.id === draggedOrderId);
    if (!dragged || !NEXT[dragged.status].includes(targetStatus)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverStatus(targetStatus);
  }

  function dropOrder(event, targetStatus) {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData('text/plain')) || draggedOrderId;
    const order = data?.items.find((item) => item.id === id);
    setDraggedOrderId(null);
    setDragOverStatus(null);
    if (!order || !NEXT[order.status].includes(targetStatus)) return;
    updateOrder(order, targetStatus);
  }

  return (
    <>
      <PageHeader title="Orders" subtitle="Review and fulfil customer orders." />
      <div className="a-card overflow-hidden">
        <div className="flex gap-2 overflow-x-auto border-b border-neutral-200 px-4 pt-4">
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
          <>
            <div className="hidden border-b border-neutral-200 p-4 md:block">
              <p className="mb-3 text-xs text-neutral-500">Drag an order to a valid status lane, or use its Move control. Cancelled and delivered orders are final.</p>
              <div className="overflow-x-auto pb-2">
                <div className="flex min-w-max items-start gap-3">
                  {STATUSES.map((laneStatus) => {
                    const laneOrders = data.items.filter((order) => order.status === laneStatus);
                    const highlighted = dragOverStatus === laneStatus;
                    return (
                      <section
                        key={laneStatus}
                        aria-label={`${STATUS_LABELS[laneStatus]} orders`}
                        onDragOver={(event) => allowDrop(event, laneStatus)}
                        onDragLeave={(event) => {
                          if (!event.currentTarget.contains(event.relatedTarget)) setDragOverStatus(null);
                        }}
                        onDrop={(event) => dropOrder(event, laneStatus)}
                        className={`w-64 shrink-0 rounded-xl border p-3 transition sm:w-72 ${highlighted ? 'border-gold bg-gold-soft/50' : 'border-neutral-200 bg-neutral-50'}`}
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h2 className="text-sm font-bold">{STATUS_LABELS[laneStatus]}</h2>
                          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-neutral-600">{laneOrders.length}</span>
                        </div>
                        <div className="space-y-3">
                          {laneOrders.map((order) => (
                            <OrderCard
                              key={order.id}
                              order={order}
                              onOpen={setOpenId}
                              onUpdate={updateOrder}
                              onDragStart={startDrag}
                              busy={busyOrderId === order.id}
                            />
                          ))}
                          {laneOrders.length === 0 && <p className="rounded-lg border border-dashed border-neutral-300 px-3 py-6 text-center text-xs text-neutral-400">Drop orders here</p>}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-3 p-3 md:hidden">
              <p className="px-1 text-xs text-neutral-500">Orders are listed by your current filters. Use each card to move an order forward or open its details.</p>
              {data.items.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onOpen={setOpenId}
                  onUpdate={updateOrder}
                  onDragStart={startDrag}
                  busy={busyOrderId === order.id}
                  compact
                />
              ))}
            </div>
          </>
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
