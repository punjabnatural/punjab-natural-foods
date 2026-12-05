'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { Empty, ErrorBox, FormError, Loading, Modal, OrderBadge, PageHeader, Pagination, useToast } from '@/components/admin/AdminUI';
import { Icon, Spinner } from '@/components/ui';
import { dateTime, money, STATUS_LABELS } from '@/services/format';
import ShippingLabel from '@/components/ShippingLabel';

const RECEIPT_STATUSES = new Set(['confirmed', 'processing', 'shipped', 'delivered']);

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
// Mirrors the server's allowed transitions.
const NEXT = { pending: ['confirmed', 'processing', 'cancelled'], confirmed: ['processing', 'shipped', 'cancelled'], processing: ['shipped', 'delivered', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] };

const STATUS_COLORS = {
  pending: { lane: 'border-amber-200 bg-amber-50', heading: 'text-amber-800', card: 'border-amber-300 bg-amber-100' },
  confirmed: { lane: 'border-sky-200 bg-sky-50', heading: 'text-sky-800', card: 'border-sky-300 bg-sky-100' },
  processing: { lane: 'border-violet-200 bg-violet-50', heading: 'text-violet-800', card: 'border-violet-300 bg-violet-100' },
  shipped: { lane: 'border-blue-200 bg-blue-50', heading: 'text-blue-800', card: 'border-blue-300 bg-blue-100' },
  delivered: { lane: 'border-emerald-200 bg-emerald-50', heading: 'text-emerald-800', card: 'border-emerald-300 bg-emerald-100' },
  cancelled: { lane: 'border-rose-200 bg-rose-50', heading: 'text-rose-800', card: 'border-rose-300 bg-rose-100' },
};

function OrderStatusBoard({ order, busy, onMove }) {
  const [dragOverStatus, setDragOverStatus] = useState(null);
  const allowed = NEXT[order.status] || [];

  function allowDrop(event, status) {
    if (!allowed.includes(status)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverStatus(status);
  }

  function dropOrder(event, status) {
    event.preventDefault();
    setDragOverStatus(null);
    if (event.dataTransfer.getData('text/plain') !== String(order.id) || !allowed.includes(status)) return;
    onMove(status);
  }

  return (
    <section className="rounded-xl border border-neutral-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-sans text-base font-bold">Order status workflow</h3>
        <OrderBadge status={order.status} />
      </div>
      <p className="mt-1 text-xs text-neutral-500">Drag the order card to an available lane, or use its Move button. Cancelled and delivered orders are final.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        {STATUSES.map((status) => {
          const canMoveHere = allowed.includes(status);
          const isCurrent = order.status === status;
          const highlighted = dragOverStatus === status;
          const colors = STATUS_COLORS[status];
          return (
            <section
              key={status}
              aria-label={`${STATUS_LABELS[status]} status lane`}
              onDragOver={(event) => allowDrop(event, status)}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setDragOverStatus(null);
              }}
              onDrop={(event) => dropOrder(event, status)}
              className={`rounded-xl border p-3 transition ${colors.lane} ${highlighted ? 'ring-2 ring-gold ring-offset-1' : ''}`}
            >
              <h4 className={`mb-3 text-sm font-bold ${colors.heading}`}>{STATUS_LABELS[status]}</h4>
              {isCurrent ? (
                <article
                  draggable={allowed.length > 0 && !busy}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', String(order.id));
                  }}
                  onDragEnd={() => setDragOverStatus(null)}
                  className={`rounded-lg border p-3 shadow-sm ${colors.card} ${allowed.length > 0 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  aria-label={`Drag order ${order.order_number} to change status`}
                >
                  <p className="font-bold">{order.order_number}</p>
                  <p className="mt-1 truncate text-sm">{order.customer_name}</p>
                  <p className="mt-2 text-xs font-semibold">{money(order.total)}</p>
                </article>
              ) : canMoveHere ? (
                <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-current/30 bg-white/60 p-2 text-center">
                  <p className="text-xs text-neutral-600">Drop order here</p>
                  <button
                    type="button"
                    onClick={() => onMove(status)}
                    disabled={busy}
                    className={status === 'cancelled' ? 'a-btn bg-bad px-3 py-2 text-xs text-white hover:bg-red-600' : 'a-btn-gold px-3 py-2 text-xs'}
                  >
                    {busy ? <Spinner /> : status === 'cancelled' ? 'Cancel order' : 'Move here'}
                  </button>
                </div>
              ) : (
                <p className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-current/20 bg-white/40 px-2 text-center text-xs text-neutral-500">
                  {allowed.length === 0 ? 'Final status' : 'Not an available next status'}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

function OrderModal({ id, onClose, onChanged }) {
  const toast = useToast();
  const { data: o, error, loading, reload } = useAdminQuery(`orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function update(nextStatus) {
    if (nextStatus === 'cancelled' && !window.confirm(`Cancel ${o.order_number}? The ordered quantities will be returned to inventory.`)) return;
    setBusy(true); setErr('');
    try {
      await adminApi.patch(`orders/${id}/status`, { status: nextStatus });
      toast(`Order marked ${STATUS_LABELS[nextStatus].toLowerCase()}`);
      await reload();
      await onChanged();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <Modal
      title={o ? `Order ${o.order_number}` : 'Order'}
      onClose={onClose}
      fullScreen
      headerActions={o && RECEIPT_STATUSES.has(o.status) ? <ShippingLabelActions order={o} /> : null}
    >
      {loading && !o ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="mx-auto w-full max-w-7xl space-y-6 text-sm">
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

          <FormError error={err} />
          <OrderStatusBoard order={o} busy={busy} onMove={update} />
        </div>
      )}
    </Modal>
  );
}

function ShippingLabelActions({ order }) {
  const toast = useToast();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [labelData, setLabelData] = useState(null);
  const [fetching, setFetching] = useState('');
  const [paper, setPaper] = useState('a5');
  const [labelError, setLabelError] = useState('');
  const labelRef = useRef(null);
  const modeRef = useRef('');

  async function loadLabel(mode) {
    modeRef.current = mode;
    setFetching(mode);
    setLabelError('');
    setLabelData(null);
    if (mode === 'print') setPreviewOpen(true);
    try {
      const [labelOrder, company] = await Promise.all([
        adminApi.get(`orders/${order.id}`),
        adminApi.get('settings'),
      ]);
      setLabelData({ order: labelOrder, company });
    } catch (error) {
      modeRef.current = '';
      if (mode === 'print') setLabelError(error.message);
      else toast(`Could not create shipping label PDF: ${error.message}`, 'error');
    } finally {
      setFetching('');
    }
  }

  const onAssetsReady = useCallback(async () => {
    if (modeRef.current !== 'pdf' || !labelRef.current) return;
    modeRef.current = 'pdf-rendering';
    try {
      await document.fonts.ready;
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const canvas = await html2canvas(labelRef.current, { backgroundColor: '#ffffff', scale: 2 });
      const pageWidth = paper === 'a4' ? 297 : 210;
      const pageHeight = paper === 'a4' ? 210 : 148;
      const labelHeight = pageWidth / 2.5;
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: paper });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, (pageHeight - labelHeight) / 2, pageWidth, labelHeight);
      const filename = `${String(order.order_number).replace(/[^\w-]/g, '_')}.pdf`;
      pdf.save(filename);
      toast('Shipping label PDF downloaded');
    } catch (error) {
      toast(`Could not create shipping label PDF: ${error.message}`, 'error');
    } finally {
      modeRef.current = '';
      setLabelData(null);
    }
  }, [order.order_number, paper, toast]);

  function closePreview() {
    modeRef.current = '';
    setPreviewOpen(false);
    setLabelData(null);
    setLabelError('');
  }

  return (
    <>
      <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
        <button type="button" title={`Print shipping label ${order.order_number}`} aria-label={`Print shipping label ${order.order_number}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 bg-white hover:border-gold disabled:opacity-50" onClick={() => loadLabel('print')} disabled={!!fetching}>
          {fetching === 'print' ? <Spinner /> : <Icon name="printer" size={17} />}
        </button>
        <button type="button" title={`Download shipping label PDF ${order.order_number}`} aria-label={`Download shipping label PDF ${order.order_number}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-300 bg-white hover:border-gold disabled:opacity-50" onClick={() => loadLabel('pdf')} disabled={!!fetching}>
          {fetching === 'pdf' ? <Spinner /> : <Icon name="download" size={17} />}
        </button>
      </div>

      {previewOpen && (
        <Modal title={`Shipping label ${order.order_number}`} onClose={closePreview} wide>
          <div className="shipping-label-print-root">
            {labelData && <ShippingLabel order={labelData.order} company={labelData.company} paper={paper} />}
          </div>
          {fetching === 'print' && <Loading />}
          {labelError && <ErrorBox error={labelError} onRetry={() => loadLabel('print')} />}
          {labelData && <div className="shipping-label-controls mt-5 flex flex-wrap items-center justify-end gap-3">
            <label className="flex items-center gap-2 text-sm"><span>Paper</span>
              <select className="a-input w-auto" value={paper} onChange={(event) => setPaper(event.target.value)}>
                <option value="a5">A5 landscape</option><option value="a4">A4 landscape</option>
              </select>
            </label>
            <button type="button" className="a-btn-gold" onClick={() => window.print()}><Icon name="printer" size={16} />Print label</button>
          </div>}
        </Modal>
      )}

      {modeRef.current === 'pdf' && labelData && (
        <div className="shipping-label-render-offscreen" aria-hidden="true" data-paper={paper}>
          <div ref={labelRef}><ShippingLabel order={labelData.order} company={labelData.company} paper={paper} onAssetsReady={onAssetsReady} /></div>
        </div>
      )}
    </>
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
            <thead className="bg-neutral-50"><tr><th className="a-th">Order</th><th className="a-th">Customer</th><th className="a-th">Phone</th><th className="a-th">Products</th><th className="a-th text-right">Total</th><th className="a-th">Payment</th><th className="a-th">Date</th><th className="a-th">Status</th><th className="a-th">Shipping label</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {data.items.map((o) => (
                <tr key={o.id} onClick={() => setOpenId(o.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenId(o.id)} tabIndex={0} className="cursor-pointer hover:bg-gold-soft/40 focus:bg-gold-soft/40">
                  <td className="a-td font-bold">{o.order_number}</td><td className="a-td">{o.customer_name}</td><td className="a-td text-neutral-600">{o.phone}</td>
                  <td className="a-td max-w-[240px]"><span className="block truncate text-neutral-700">{o.items.map((i) => `${i.product_name} (${i.variant_label}) ×${i.quantity}`).join(', ')}</span></td>
                  <td className="a-td text-right font-semibold">{money(o.total)}</td><td className="a-td text-neutral-600">COD</td>
                  <td className="a-td whitespace-nowrap text-neutral-500">{dateTime(o.created_at)}</td><td className="a-td"><OrderBadge status={o.status} /></td>
                  <td className="a-td">{RECEIPT_STATUSES.has(o.status) ? <ShippingLabelActions order={o} /> : <span className="text-neutral-300">—</span>}</td>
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
