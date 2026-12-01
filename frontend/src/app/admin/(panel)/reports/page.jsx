'use client';

import { useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { Empty, ErrorBox, Loading, PageHeader, StockBadge } from '@/components/admin/AdminUI';
import { BarChart } from '@/components/admin/Charts';
import { money } from '@/services/format';

function downloadCsv(name, rows) {
  if (!rows.length) return;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).map(esc).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` });
  a.click(); URL.revokeObjectURL(url);
}

function Stat({ label, value }) {
  return <div className="a-card p-5"><p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>;
}

export default function ReportsPage() {
  const [period, setPeriod] = useState('daily');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const sales = useAdminQuery(`reports/sales${qs({ period, from, to })}`);
  const best = useAdminQuery(`reports/best-sellers${qs({ from, to })}`);
  const inv = useAdminQuery('reports/inventory');

  const rows = sales.data?.rows || [];
  const chart = [...rows].slice(0, period === 'monthly' ? 12 : 30).reverse().map((r) => ({
    label: r.period, short: period === 'monthly' ? r.period.slice(2) : r.period.slice(8), value: r.revenue, sub: `${r.orders} orders`,
  }));

  return (
    <>
      <PageHeader title="Reports" subtitle="Sales, best sellers and stock. Revenue excludes cancelled orders.">
        <div className="flex rounded-lg bg-white p-1 ring-1 ring-neutral-300" role="group" aria-label="Period">
          {['daily', 'monthly'].map((p) => <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p} className={`rounded-md px-4 py-1.5 text-sm font-semibold capitalize transition ${period === p ? 'bg-ink text-white' : 'text-neutral-600'}`}>{p}</button>)}
        </div>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="a-input w-auto" aria-label="From date" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="a-input w-auto" aria-label="To date" />
      </PageHeader>

      {sales.loading && !sales.data ? <Loading /> : sales.error ? <ErrorBox error={sales.error} onRetry={sales.reload} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Total orders" value={sales.data.totals.orders} /><Stat label="Revenue" value={money(sales.data.totals.revenue)} /><Stat label="Discounts given" value={money(sales.data.totals.discounts)} />
          </div>
          <section className="a-card mt-6 p-6">
            <div className="mb-5 flex items-center justify-between"><h2 className="font-sans text-base font-bold">{period === 'monthly' ? 'Monthly' : 'Daily'} sales</h2>
              <button className="a-btn-ghost py-1.5" onClick={() => downloadCsv(`sales-${period}`, rows.map((r) => ({ period: r.period, orders: r.orders, revenue: r.revenue, discounts: r.discounts })))} disabled={!rows.length}>Export CSV</button></div>
            {chart.length === 0 ? <Empty title="No sales in this range" /> : <BarChart data={chart} />}
          </section>
          {rows.length > 0 && (
            <section className="a-card mt-6 overflow-hidden"><div className="overflow-x-auto"><table className="w-full">
              <thead className="bg-neutral-50"><tr><th className="a-th">{period === 'monthly' ? 'Month' : 'Date'}</th><th className="a-th text-right">Orders</th><th className="a-th text-right">Discounts</th><th className="a-th text-right">Revenue</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">{rows.map((r) => <tr key={r.period} className="hover:bg-neutral-50"><td className="a-td font-medium">{r.period}</td><td className="a-td text-right">{r.orders}</td><td className="a-td text-right text-neutral-500">{money(r.discounts)}</td><td className="a-td text-right font-semibold">{money(r.revenue)}</td></tr>)}</tbody></table></div></section>
          )}
        </>
      )}

      <section className="a-card mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4"><h2 className="font-sans text-base font-bold">Best-selling products</h2>
          <button className="a-btn-ghost py-1.5" disabled={!best.data?.length} onClick={() => downloadCsv('best-sellers', best.data)}>Export CSV</button></div>
        {best.loading && !best.data ? <Loading /> : best.error ? <div className="p-4"><ErrorBox error={best.error} onRetry={best.reload} /></div> : best.data.length === 0 ? <Empty title="No sales yet" /> : (
          <div className="overflow-x-auto"><table className="w-full"><thead className="border-y border-neutral-200 bg-neutral-50"><tr><th className="a-th">#</th><th className="a-th">Product</th><th className="a-th text-right">Units sold</th><th className="a-th text-right">Revenue</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">{best.data.map((b, i) => <tr key={b.product_name} className="hover:bg-neutral-50"><td className="a-td text-neutral-400">{i + 1}</td><td className="a-td font-semibold">{b.product_name}</td><td className="a-td text-right">{b.units}</td><td className="a-td text-right font-semibold">{money(b.revenue)}</td></tr>)}</tbody></table></div>
        )}
      </section>

      <section className="a-card mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"><h2 className="font-sans text-base font-bold">Inventory report</h2>
          <button className="a-btn-ghost py-1.5" disabled={!inv.data?.rows.length} onClick={() => downloadCsv('inventory', inv.data.rows.map((r) => ({ product: r.product_name, variant: r.label, sku: r.sku, quantity: r.quantity, unit_price: r.unit_price, stock_value: r.stock_value, status: r.status })))}>Export CSV</button></div>
        {inv.loading && !inv.data ? <Loading /> : inv.error ? <div className="p-4"><ErrorBox error={inv.error} onRetry={inv.reload} /></div> : (
          <>
            <div className="grid gap-4 px-6 pb-4 sm:grid-cols-4">
              <Stat label="Units in stock" value={inv.data.summary.totalUnits} /><Stat label="Stock value" value={money(inv.data.summary.stockValue)} /><Stat label="Low stock" value={inv.data.summary.lowStock} /><Stat label="Out of stock" value={inv.data.summary.outOfStock} />
            </div>
            <div className="overflow-x-auto"><table className="w-full"><thead className="border-y border-neutral-200 bg-neutral-50"><tr><th className="a-th">Product</th><th className="a-th">Variant</th><th className="a-th">SKU</th><th className="a-th text-right">Qty</th><th className="a-th text-right">Stock value</th><th className="a-th">Status</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">{inv.data.rows.map((r) => <tr key={r.sku} className="hover:bg-neutral-50"><td className="a-td font-semibold">{r.product_name}</td><td className="a-td">{r.label}</td><td className="a-td text-neutral-500">{r.sku}</td><td className="a-td text-right font-bold">{r.quantity}</td><td className="a-td text-right">{money(r.stock_value)}</td><td className="a-td"><StockBadge status={r.status} /></td></tr>)}</tbody></table></div>
          </>
        )}
      </section>
    </>
  );
}
