'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { adminApi, imageUrl } from '@/services/api';
import { ActiveBadge, Confirm, Empty, ErrorBox, Loading, PageHeader, Pagination, StockBadge, useToast } from '@/components/admin/AdminUI';
import { useAdminUser } from '@/components/admin/AdminUser';
import { money } from '@/services/format';

export default function ProductsPage() {
  const toast = useToast();
  const user = useAdminUser();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  const cats = useAdminQuery('categories');
  const { data, error, loading, reload } = useAdminQuery(`products${qs({ search: debounced, category, status, page, limit: 12 })}`);

  async function toggle(p) {
    try { await adminApi.patch(`products/${p.id}/active`, { isActive: !p.is_active }); toast(`${p.name} ${p.is_active ? 'deactivated' : 'activated'}`); reload(); }
    catch (e) { toast(e.message, 'error'); }
  }
  async function remove() {
    setBusy(true);
    try { await adminApi.del(`products/${toDelete.id}`); toast('Product deleted'); setToDelete(null); reload(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Products" subtitle="Manage your catalogue, variants and pricing.">
        <Link href="/admin/products/new" className="a-btn-gold">+ Add product</Link>
      </PageHeader>

      <div className="a-card overflow-hidden">
        <div className="grid gap-3 border-b border-neutral-200 p-4 sm:grid-cols-[1fr_200px_160px]">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className="a-input" aria-label="Search products" />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="a-input" aria-label="Category">
            <option value="">All categories</option>{(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="a-input" aria-label="Status">
            <option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>

        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.items.length === 0 ? <Empty title="No products found" text="Try different filters or add a new product." /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50"><tr><th className="a-th">Product</th><th className="a-th">Category</th><th className="a-th">From</th><th className="a-th">Variants</th><th className="a-th">Stock</th><th className="a-th">Status</th><th className="a-th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50">
                    <td className="a-td"><div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageUrl(p.images?.[0])} alt="" className="h-11 w-11 rounded-lg bg-ink object-cover" loading="lazy" />
                      <span className="font-semibold">{p.name}</span></div></td>
                    <td className="a-td text-neutral-600">{p.category_name}</td>
                    <td className="a-td font-medium">{money(p.min_price)}</td>
                    <td className="a-td">{p.variant_count}</td>
                    <td className="a-td"><StockBadge status={p.total_stock === 0 ? 'out_of_stock' : p.total_stock <= 10 ? 'low_stock' : 'in_stock'} /> <span className="ml-1 text-xs text-neutral-500">{p.total_stock}</span></td>
                    <td className="a-td"><button onClick={() => toggle(p)} aria-label={`Toggle ${p.name}`} title="Click to toggle"><ActiveBadge active={p.is_active} /></button></td>
                    <td className="a-td"><div className="flex justify-end gap-2">
                      <Link href={`/admin/products/${p.id}`} className="a-btn-ghost py-1.5">Edit</Link>
                      {user.role === 'admin' && <button onClick={() => setToDelete(p)} className="a-btn-danger py-1.5">Delete</button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>

      {toDelete && <Confirm title="Delete product?" message={`“${toDelete.name}” and all of its variants will be permanently removed. Past orders keep their own record. To hide it temporarily, deactivate it instead.`} onConfirm={remove} onCancel={() => setToDelete(null)} busy={busy} />}
    </>
  );
}
