'use client';

import { useRef, useState } from 'react';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { adminApi } from '@/services/api';
import { ActiveBadge, Confirm, Empty, ErrorBox, FormError, Loading, Modal, PageHeader, useToast } from '@/components/admin/AdminUI';
import { SmartImage, Spinner } from '@/components/ui';
import { useAdminUser } from '@/components/admin/AdminUser';

export default function CategoriesPage() {
  const toast = useToast();
  const user = useAdminUser();
  const { data, error, loading, reload } = useAdminQuery('categories');
  const [editing, setEditing] = useState(null);   // {} for new, category for edit
  const [toDelete, setToDelete] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', imageUrl: null, isActive: true });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const fileRef = useRef(null);

  const open = (c) => { setEditing(c); setFormError(''); setForm({ name: c.name || '', description: c.description || '', imageUrl: c.image_url || null, isActive: c.is_active ?? true }); };

  async function uploadImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const result = await adminApi.upload(file);
      setForm((current) => ({ ...current, imageUrl: result.url }));
    } catch (uploadError) {
      toast(uploadError.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true); setFormError('');
    try {
      if (editing.id) await adminApi.put(`categories/${editing.id}`, form); else await adminApi.post('categories', form);
      toast(editing.id ? 'Category updated' : 'Category created'); setEditing(null); reload();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true);
    try { await adminApi.del(`categories/${toDelete.id}`); toast('Category deleted'); setToDelete(null); reload(); }
    catch (err) { toast(err.message, 'error'); setToDelete(null); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your products for easier browsing."><button className="a-btn-gold" onClick={() => open({})}>+ Add category</button></PageHeader>
      <div className="a-card overflow-hidden">
        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.length === 0 ? <Empty title="No categories" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-neutral-50"><tr><th className="a-th">Name</th><th className="a-th">Slug</th><th className="a-th">Products</th><th className="a-th">Status</th><th className="a-th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {data.map((c) => (
                <tr key={c.id} className="hover:bg-neutral-50">
                  <td className="a-td"><div className="flex items-center gap-3"><div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gold-soft"><SmartImage src={c.image_url} alt="" sizes="48px" /></div><div><span className="font-semibold">{c.name}</span>{c.description && <span className="block max-w-md truncate text-xs text-neutral-500">{c.description}</span>}</div></div></td>
                  <td className="a-td text-neutral-500">{c.slug}</td><td className="a-td">{c.product_count}</td><td className="a-td"><ActiveBadge active={c.is_active} /></td>
                  <td className="a-td"><div className="flex justify-end gap-2"><button className="a-btn-ghost py-1.5" onClick={() => open(c)}>Edit</button>
                    {user.role === 'admin' && <button className="a-btn-danger py-1.5" onClick={() => setToDelete(c)}>Delete</button>}</div></td>
                </tr>
              ))}
            </tbody></table></div>
        )}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit category' : 'New category'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <FormError error={formError} />
            <div><label className="a-label" htmlFor="cname">Name</label><input id="cname" required className="a-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="a-label" htmlFor="cdesc">Description</label><textarea id="cdesc" rows={3} className="a-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div>
              <span className="a-label">Category image</span>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadImage} />
              <div className="flex items-center gap-3">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-gold-soft">
                  <SmartImage src={form.imageUrl} alt={form.name ? `${form.name} category` : 'Category image preview'} sizes="80px" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="a-btn-ghost" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Spinner /> : 'Upload image'}</button>
                  {form.imageUrl && <button type="button" className="a-btn-ghost" onClick={() => setForm((current) => ({ ...current, imageUrl: null }))}>Remove image</button>}
                </div>
              </div>
              <p className="mt-1 text-xs text-neutral-500">JPEG, PNG or WebP; maximum 5 MB. Uploads are stored durably in Cloudinary.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 accent-[#D4AF37]" />Active</label>
            <div className="flex justify-end gap-2 pt-2"><button type="button" className="a-btn-ghost" onClick={() => setEditing(null)}>Cancel</button><button className="a-btn-gold" disabled={busy || uploading}>{busy ? <Spinner /> : 'Save'}</button></div>
          </form>
        </Modal>
      )}
      {toDelete && <Confirm title="Delete category?" message={`Delete “${toDelete.name}”? Categories that still contain products cannot be deleted.`} onConfirm={remove} onCancel={() => setToDelete(null)} busy={busy} />}
    </>
  );
}
