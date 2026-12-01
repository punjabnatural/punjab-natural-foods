'use client';

import { useEffect, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { Empty, ErrorBox, Loading, Modal, OrderBadge, PageHeader, Pagination } from '@/components/admin/AdminUI';
import { dateOnly, dateTime, money } from '@/services/format';

function CustomerModal({ id, onClose }) {
  const { data: c, error, loading, reload } = useAdminQuery(`customers/${id}`);
  return (
    <Modal title={c?.full_name || 'Customer'} onClose={onClose} wide>
      {loading && !c ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <div className="space-y-6 text-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><h3 className="a-label">Phone</h3><p className="font-semibold">{c.phone}</p></div>
            <div><h3 className="a-label">Email</h3><p>{c.email || '—'}</p></div>
            <div><h3 className="a-label">Customer since</h3><p>{dateOnly(c.created_at)}</p></div>
            <div className="sm:col-span-3"><h3 className="a-label">Last used address</h3><p>{c.address}{c.city ? `, ${c.city}` : ''}</p></div>
          </div>
          <div><h3 className="mb-2 font-bold">Order history</h3>
            {c.orders.length === 0 ? <p className="text-neutral-500">No orders.</p> : (
              <div className="overflow-hidden rounded-xl border border-neutral-200"><table className="w-full"><thead className="bg-neutral-50"><tr><th className="a-th">Order</th><th className="a-th">Date</th><th className="a-th text-right">Total</th><th className="a-th">Status</th></tr></thead>
                <tbody className="divide-y divide-neutral-100">{c.orders.map((o) => <tr key={o.id}><td className="a-td font-semibold">{o.order_number}</td><td className="a-td text-neutral-500">{dateTime(o.created_at)}</td><td className="a-td text-right">{money(o.total)}</td><td className="a-td"><OrderBadge status={o.status} /></td></tr>)}</tbody></table></div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);
  const { data, error, loading, reload } = useAdminQuery(`customers${qs({ search: debounced, page, limit: 15 })}`);

  return (
    <>
      <PageHeader title="Customers" subtitle="People who have placed orders." />
      <div className="a-card overflow-hidden">
        <div className="border-b border-neutral-200 p-4"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone or email…" className="a-input" aria-label="Search customers" /></div>
        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.items.length === 0 ? <Empty title="No customers yet" text="Customers are created automatically when they place an order." /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-neutral-50"><tr><th className="a-th">Name</th><th className="a-th">Phone</th><th className="a-th">City</th><th className="a-th text-right">Orders</th><th className="a-th text-right">Total spent</th><th className="a-th">Last order</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">{data.items.map((c) => (
              <tr key={c.id} onClick={() => setOpenId(c.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenId(c.id)} tabIndex={0} className="cursor-pointer hover:bg-gold-soft/40 focus:bg-gold-soft/40">
                <td className="a-td font-semibold">{c.full_name}</td><td className="a-td">{c.phone}</td><td className="a-td text-neutral-600">{c.city || '—'}</td>
                <td className="a-td text-right">{c.order_count}</td><td className="a-td text-right font-semibold">{money(c.total_spent)}</td><td className="a-td text-neutral-500">{c.last_order_at ? dateOnly(c.last_order_at) : '—'}</td>
              </tr>))}</tbody></table></div>
        )}
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>
      {openId && <CustomerModal id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
