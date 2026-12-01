'use client';

import Link from 'next/link';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { Empty, ErrorBox, Loading, OrderBadge, PageHeader } from '@/components/admin/AdminUI';
import { BarChart, ShareBars } from '@/components/admin/Charts';
import { dateTime, money, STATUS_LABELS } from '@/services/format';

const STATUS_COLORS = { pending: '#D4AF37', confirmed: '#34D399', processing: '#10B981', shipped: '#059669', delivered: '#047857', cancelled: '#EF4444' };

function Card({ label, value, hint, accent, href }) {
  const body = (
    <div className="a-card relative h-full overflow-hidden p-5 transition hover:shadow-lift">
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} />
      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function Dashboard() {
  const { data, error, loading, reload } = useAdminQuery('dashboard');

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const chart = data.dailySales.map((d) => ({
    label: new Date(d.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    short: new Date(d.day).getDate().toString(), value: d.revenue, sub: `${d.orders} order${d.orders === 1 ? '' : 's'}`,
  }));
  const status = data.statusBreakdown.map((s) => ({ label: STATUS_LABELS[s.status], value: s.count, color: STATUS_COLORS[s.status] }));

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A snapshot of your store." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Total Orders" value={data.totalOrders} accent="#0B0B0B" href="/admin/orders" />
        <Card label="Total Revenue" value={money(data.totalRevenue)} hint="Excludes cancelled orders" accent="#D4AF37" href="/admin/reports" />
        <Card label="Pending Orders" value={data.pendingOrders} hint="Awaiting confirmation" accent="#D4AF37" href="/admin/orders?status=pending" />
        <Card label="Completed Orders" value={data.completedOrders} hint="Delivered" accent="#10B981" href="/admin/orders?status=delivered" />
        <Card label="Cancelled Orders" value={data.cancelledOrders} accent="#EF4444" href="/admin/orders?status=cancelled" />
        <Card label="Total Products" value={data.totalProducts} accent="#0B0B0B" href="/admin/products" />
        <Card label="Low Stock Products" value={data.lowStockProducts} hint={data.lowStockProducts ? 'Needs restocking' : 'All stocked'} accent={data.lowStockProducts ? '#EF4444' : '#10B981'} href="/admin/inventory?filter=low" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="a-card p-6 xl:col-span-2">
          <h2 className="font-sans text-base font-bold">Revenue, last 14 days</h2>
          <p className="mb-5 text-xs text-neutral-500">Daily revenue excluding cancelled orders</p>
          {data.dailySales.every((d) => d.revenue === 0) ? <Empty title="No sales yet" text="Revenue will appear here once orders come in." /> : <BarChart data={chart} />}
        </section>
        <section className="a-card p-6">
          <h2 className="font-sans text-base font-bold">Orders by status</h2>
          <p className="mb-5 text-xs text-neutral-500">All time</p>
          {status.length ? <ShareBars items={status} /> : <Empty title="No orders yet" />}
        </section>
      </div>

      <section className="a-card mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4"><h2 className="font-sans text-base font-bold">Recent orders</h2><Link href="/admin/orders" className="text-sm font-semibold text-gold-dark hover:underline">View all</Link></div>
        {data.recentOrders.length === 0 ? <Empty title="No orders yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-y border-neutral-200 bg-neutral-50"><tr><th className="a-th">Order</th><th className="a-th">Customer</th><th className="a-th">Date</th><th className="a-th text-right">Total</th><th className="a-th">Status</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50">
                    <td className="a-td font-semibold"><Link href={`/admin/orders?search=${o.order_number}`} className="hover:text-gold-dark">{o.order_number}</Link></td>
                    <td className="a-td">{o.customer_name}</td><td className="a-td text-neutral-500">{dateTime(o.created_at)}</td>
                    <td className="a-td text-right font-semibold">{money(o.total)}</td><td className="a-td"><OrderBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
