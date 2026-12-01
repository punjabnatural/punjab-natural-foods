'use client';

import { useState } from 'react';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { ActiveBadge, Badge, Confirm, Empty, ErrorBox, FormError, Loading, Modal, PageHeader, useToast } from '@/components/admin/AdminUI';
import { Spinner } from '@/components/ui';
import { useAdminUser } from '@/components/admin/AdminUser';
import { dateOnly, money } from '@/services/format';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
const blank = { code: '', type: 'percentage', value: '', minOrder: '', startsAt: '', expiresAt: '', usageLimit: '', isActive: true };

function state(c) {
  const now = new Date();
  if (!c.is_active) return ['red', 'Inactive'];
  if (c.expires_at && new Date(c.expires_at) < now) return ['red', 'Expired'];
  if (c.starts_at && new Date(c.starts_at) > now) return ['gold', 'Scheduled'];
  if (c.usage_limit !== null && c.times_used >= c.usage_limit) return ['red', 'Used up'];
  return ['green', 'Active'];
}

export default function DiscountsPage() {
  const toast = useToast();
  const user = useAdminUser();
  const { data, error, loading, reload } = useAdminQuery('discounts');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const open = (c) => {
    setEditing(c); setFormError('');
    setForm(c.id ? { code: c.code, type: c.type, value: c.value, minOrder: c.min_order || '', startsAt: toDateInput(c.starts_at), expiresAt: toDateInput(c.expires_at), usageLimit: c.usage_limit ?? '', isActive: c.is_active } : blank);
  };

  async function save(e) {
    e.preventDefault();
    setBusy(true); setFormError('');
    const payload = { code: form.code, type: form.type, value: Number(form.value), minOrder: form.minOrder === '' ? 0 : Number(form.minOrder), startsAt: form.startsAt || undefined, expiresAt: form.expiresAt || undefined, usageLimit: form.usageLimit === '' ? undefined : Number(form.usageLimit), isActive: form.isActive };
    try {
      if (editing.id) await adminApi.put(`discounts/${editing.id}`, payload); else await adminApi.post('discounts', payload);
      toast(editing.id ? 'Promo code updated' : 'Promo code created'); setEditing(null); reload();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  }
  async function toggle(c) {
    try { await adminApi.patch(`discounts/${c.id}/active`, { isActive: !c.is_active }); toast(`${c.code} ${c.is_active ? 'deactivated' : 'activated'}`); reload(); } catch (e) { toast(e.message, 'error'); }
  }
  async function remove() {
    setBusy(true);
    try { await adminApi.del(`discounts/${toDelete.id}`); toast('Promo code deleted'); setToDelete(null); reload(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Discounts" subtitle="Promo codes customers can apply at checkout."><button className="a-btn-gold" onClick={() => open({})}>+ Create code</button></PageHeader>
      <div className="a-card overflow-hidden">
        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.length === 0 ? <Empty title="No promo codes" text="Create one, for example HONEY10." /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-neutral-50"><tr><th className="a-th">Code</th><th className="a-th">Discount</th><th className="a-th">Min order</th><th className="a-th">Valid</th><th className="a-th">Used</th><th className="a-th">Status</th><th className="a-th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {data.map((c) => { const [tone, label] = state(c); return (
                <tr key={c.id} className="hover:bg-neutral-50">
                  <td className="a-td"><span className="rounded-md bg-ink px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-gold">{c.code}</span></td>
                  <td className="a-td font-semibold">{c.type === 'percentage' ? `${c.value}%` : money(c.value)}</td>
                  <td className="a-td text-neutral-600">{c.min_order ? money(c.min_order) : '—'}</td>
                  <td className="a-td whitespace-nowrap text-neutral-600">{c.starts_at ? dateOnly(c.starts_at) : 'Any time'} → {c.expires_at ? dateOnly(c.expires_at) : 'No expiry'}</td>
                  <td className="a-td">{c.times_used}{c.usage_limit !== null ? ` / ${c.usage_limit}` : ''}</td>
                  <td className="a-td"><Badge tone={tone}>{label}</Badge></td>
                  <td className="a-td"><div className="flex justify-end gap-2">
                    <button className="a-btn-ghost py-1.5" onClick={() => toggle(c)}>{c.is_active ? 'Deactivate' : 'Activate'}</button>
                    <button className="a-btn-ghost py-1.5" onClick={() => open(c)}>Edit</button>
                    {user.role === 'admin' && <button className="a-btn-danger py-1.5" onClick={() => setToDelete(c)}>Delete</button>}
                  </div></td>
                </tr>); })}
            </tbody></table></div>
        )}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit promo code' : 'New promo code'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <FormError error={formError} />
            <div><label className="a-label" htmlFor="code">Code</label><input id="code" required className="a-input font-mono uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="HONEY10" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="a-label" htmlFor="dtype">Type</label><select id="dtype" className="a-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percentage">Percentage (%)</option><option value="fixed">Fixed amount</option></select></div>
              <div><label className="a-label" htmlFor="dval">{form.type === 'percentage' ? 'Percent off' : 'Amount off'}</label><input id="dval" required type="number" min="0.01" max={form.type === 'percentage' ? 100 : undefined} step="0.01" className="a-input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
              <div><label className="a-label" htmlFor="dmin">Minimum order</label><input id="dmin" type="number" min="0" className="a-input" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} placeholder="None" /></div>
              <div><label className="a-label" htmlFor="dlimit">Usage limit</label><input id="dlimit" type="number" min="1" className="a-input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} placeholder="Unlimited" /></div>
              <div><label className="a-label" htmlFor="dstart">Starts</label><input id="dstart" type="date" className="a-input" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></div>
              <div><label className="a-label" htmlFor="dend">Expires</label><input id="dend" type="date" className="a-input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 accent-[#D4AF37]" />Active</label>
            <div className="flex justify-end gap-2 pt-2"><button type="button" className="a-btn-ghost" onClick={() => setEditing(null)}>Cancel</button><button className="a-btn-gold" disabled={busy}>{busy ? <Spinner /> : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {toDelete && <Confirm title="Delete promo code?" message={`Delete ${toDelete.code}? Past orders keep their discount record.`} onConfirm={remove} onCancel={() => setToDelete(null)} busy={busy} />}
    </>
  );
}
