'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { Empty, ErrorBox, FormError, Loading, Modal, PageHeader, Pagination, StockBadge, useToast } from '@/components/admin/AdminUI';
import { Spinner } from '@/components/ui';
import { dateTime } from '@/services/format';

const REASONS = { initial: 'Initial stock', restock: 'Restock', manual_adjustment: 'Manual decrease', set_quantity: 'Set quantity', order: 'Order placed', order_cancelled: 'Order cancelled' };

function AdjustModal({ item, onClose, onDone }) {
  const toast = useToast();
  const [mode, setMode] = useState('increase');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [threshold, setThreshold] = useState(item.low_stock_threshold);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const q = Number(quantity) || 0;
  const preview = mode === 'increase' ? item.quantity + q : mode === 'decrease' ? item.quantity - q : q;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await adminApi.post(`inventory/${item.variant_id}/adjust`, { mode, quantity: q, note: note || undefined, lowStockThreshold: Number(threshold) });
      toast('Stock updated'); onDone();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Modal title="Adjust stock" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-neutral-50 p-4 text-sm"><p className="font-semibold">{item.product_name}</p><p className="text-neutral-500">{item.label} · {item.sku} · currently <strong>{item.quantity}</strong></p></div>
        <FormError error={error} />
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Adjustment type">
          {[['increase', 'Increase'], ['decrease', 'Decrease'], ['set', 'Set exact']].map(([v, l]) => (
            <button type="button" key={v} role="radio" aria-checked={mode === v} onClick={() => setMode(v)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${mode === v ? 'border-gold bg-gold-soft text-gold-dark' : 'border-neutral-300 hover:border-gold'}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="qty">{mode === 'set' ? 'New quantity' : 'Quantity'}</label><input id="qty" required type="number" min={mode === 'set' ? 0 : 1} className="a-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} autoFocus /></div>
          <div><label className="a-label" htmlFor="thr">Low-stock alert at</label><input id="thr" type="number" min="0" className="a-input" value={threshold} onChange={(e) => setThreshold(e.target.value)} /></div>
        </div>
        <div><label className="a-label" htmlFor="note">Note (optional)</label><input id="note" className="a-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. New batch received" /></div>
        {quantity !== '' && <p className={`text-sm ${preview < 0 ? 'text-bad' : 'text-neutral-600'}`}>Stock will become <strong>{preview}</strong>{preview < 0 ? ' (not allowed)' : ''}.</p>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="a-btn-ghost" onClick={onClose}>Cancel</button><button className="a-btn-gold" disabled={busy || quantity === '' || preview < 0}>{busy ? <Spinner /> : 'Apply'}</button></div>
      </form>
    </Modal>
  );
}

function Content() {
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get('filter') === 'history' ? 'history' : 'stock');
  const [filter, setFilter] = useState(['low', 'out'].includes(params.get('filter')) ? params.get('filter') : '');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [adjust, setAdjust] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  const stock = useAdminQuery(tab === 'stock' ? `inventory${qs({ filter, search: debounced, page, limit: 15 })}` : null);
  const history = useAdminQuery(tab === 'history' ? `inventory-history${qs({ page, limit: 20 })}` : null);

  const tabBtn = (id, label) => (
    <button onClick={() => { setTab(id); setPage(1); }} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === id ? 'bg-ink text-white' : 'bg-white text-neutral-600 ring-1 ring-neutral-300 hover:ring-gold'}`}>{label}</button>
  );

  return (
    <>
      <PageHeader title="Inventory" subtitle="Track stock levels and every adjustment.">{tabBtn('stock', 'Stock levels')}{tabBtn('history', 'Adjustment history')}</PageHeader>

      {tab === 'stock' ? (
        <div className="a-card overflow-hidden">
          <div className="grid gap-3 border-b border-neutral-200 p-4 sm:grid-cols-[1fr_200px]">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by product or SKU…" className="a-input" aria-label="Search inventory" />
            <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }} className="a-input" aria-label="Stock filter">
              <option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
            </select>
          </div>
          {stock.loading && !stock.data ? <Loading /> : stock.error ? <div className="p-4"><ErrorBox error={stock.error} onRetry={stock.reload} /></div> : stock.data.items.length === 0 ? <Empty title="Nothing to show" text="No variants match this filter." /> : (
            <div className="overflow-x-auto"><table className="w-full">
              <thead className="bg-neutral-50"><tr><th className="a-th">Product</th><th className="a-th">Variant</th><th className="a-th">SKU</th><th className="a-th text-right">Quantity</th><th className="a-th text-right">Alert at</th><th className="a-th">Status</th><th className="a-th text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {stock.data.items.map((i) => (
                  <tr key={i.variant_id} className="hover:bg-neutral-50">
                    <td className="a-td font-semibold">{i.product_name}</td><td className="a-td">{i.label}</td><td className="a-td text-neutral-500">{i.sku}</td>
                    <td className={`a-td text-right text-base font-bold ${i.quantity === 0 ? 'text-bad' : ''}`}>{i.quantity}</td>
                    <td className="a-td text-right text-neutral-500">{i.low_stock_threshold}</td><td className="a-td"><StockBadge status={i.status} /></td>
                    <td className="a-td text-right"><button className="a-btn-ghost py-1.5" onClick={() => setAdjust(i)}>Adjust</button></td>
                  </tr>
                ))}
              </tbody></table></div>
          )}
          {stock.data && <Pagination pagination={stock.data.pagination} onPage={setPage} />}
        </div>
      ) : (
        <div className="a-card overflow-hidden">
          {history.loading && !history.data ? <Loading /> : history.error ? <div className="p-4"><ErrorBox error={history.error} onRetry={history.reload} /></div> : history.data.items.length === 0 ? <Empty title="No adjustments yet" /> : (
            <div className="overflow-x-auto"><table className="w-full">
              <thead className="bg-neutral-50"><tr><th className="a-th">When</th><th className="a-th">Product</th><th className="a-th">Reason</th><th className="a-th text-right">Change</th><th className="a-th text-right">Stock after</th><th className="a-th">By</th><th className="a-th">Note</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {history.data.items.map((h) => (
                  <tr key={h.id} className="hover:bg-neutral-50">
                    <td className="a-td whitespace-nowrap text-neutral-500">{dateTime(h.created_at)}</td>
                    <td className="a-td"><span className="font-semibold">{h.product_name}</span><span className="block text-xs text-neutral-500">{h.label} · {h.sku}</span></td>
                    <td className="a-td">{REASONS[h.reason] || h.reason}</td>
                    <td className={`a-td text-right font-bold ${h.change > 0 ? 'text-ok' : 'text-bad'}`}>{h.change > 0 ? `+${h.change}` : h.change}</td>
                    <td className="a-td text-right">{h.quantity_after}</td><td className="a-td text-neutral-500">{h.user_name || (h.order_id ? 'Customer order' : 'System')}</td><td className="a-td text-neutral-500">{h.note || '—'}</td>
                  </tr>
                ))}
              </tbody></table></div>
          )}
          {history.data && <Pagination pagination={history.data.pagination} onPage={setPage} />}
        </div>
      )}

      {adjust && <AdjustModal item={adjust} onClose={() => setAdjust(null)} onDone={() => { setAdjust(null); stock.reload(); }} />}
    </>
  );
}

export default function InventoryPage() {
  return <Suspense fallback={<Loading />}><Content /></Suspense>;
}
