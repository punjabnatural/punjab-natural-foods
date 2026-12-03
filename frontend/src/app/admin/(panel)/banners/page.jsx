'use client';

import { useRef, useState } from 'react';
import { adminApi } from '@/services/api';
import { useAdminQuery } from '@/hooks/useAdminQuery';
import { ActiveBadge, Confirm, Empty, ErrorBox, FormError, Loading, Modal, PageHeader, useToast } from '@/components/admin/AdminUI';
import { SmartImage, Spinner } from '@/components/ui';
import { useAdminUser } from '@/components/admin/AdminUser';

const blank = (placement = 'hero') => ({
  placement, eyebrow: '', headline: '', subtext: '', buttonText: 'Shop now',
  buttonLink: '/shop', imageUrl: '', sortOrder: 0, isActive: true,
});

function fromBanner(banner) {
  return {
    placement: banner.placement, eyebrow: banner.eyebrow, headline: banner.headline, subtext: banner.subtext,
    buttonText: banner.button_text, buttonLink: banner.button_link, imageUrl: banner.image_url,
    sortOrder: banner.sort_order, isActive: banner.is_active,
  };
}

function BannerEditor({ banner, initialPlacement, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => banner ? fromBanner(banner) : blank(initialPlacement));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));

  async function upload(event) {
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

  async function save(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (banner) await adminApi.put(`banners/${banner.id}`, form);
      else await adminApi.post('banners', form);
      toast(banner ? 'Content updated' : 'Content created');
      await onSaved();
      onClose();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={banner ? 'Edit storefront content' : 'Add storefront content'} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <FormError error={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="placement">Placement</label><select id="placement" className="a-input" value={form.placement} onChange={set('placement')}><option value="hero">Hero slide</option><option value="campaign">Campaign card</option></select></div>
          <div><label className="a-label" htmlFor="order">Sort order</label><input id="order" type="number" min="0" max="10000" className="a-input" value={form.sortOrder} onChange={set('sortOrder')} /></div>
        </div>
        <div><label className="a-label" htmlFor="eyebrow">Eyebrow</label><input id="eyebrow" maxLength="120" className="a-input" value={form.eyebrow} onChange={set('eyebrow')} /></div>
        <div><label className="a-label" htmlFor="headline">Headline</label><input id="headline" required minLength="2" maxLength="180" className="a-input" value={form.headline} onChange={set('headline')} /></div>
        <div><label className="a-label" htmlFor="subtext">Supporting text</label><textarea id="subtext" maxLength="600" rows="3" className="a-input" value={form.subtext} onChange={set('subtext')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="buttonText">Button text</label><input id="buttonText" required maxLength="80" className="a-input" value={form.buttonText} onChange={set('buttonText')} /></div>
          <div><label className="a-label" htmlFor="buttonLink">Button link (internal path)</label><input id="buttonLink" required maxLength="300" className="a-input" value={form.buttonLink} onChange={set('buttonLink')} placeholder="/shop" /></div>
        </div>
        <div>
          <label className="a-label" htmlFor="imageUrl">Image URL</label>
          <div className="flex gap-2"><input id="imageUrl" required maxLength="500" className="a-input" value={form.imageUrl} onChange={set('imageUrl')} /><button type="button" className="a-btn-ghost shrink-0" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Spinner /> : 'Upload'}</button></div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
          {form.imageUrl && <div className="relative mt-3 h-40 overflow-hidden rounded-xl bg-neutral-100"><SmartImage src={form.imageUrl} alt="Content preview" sizes="(max-width: 640px) 100vw, 40vw" /></div>}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="h-4 w-4 accent-[#D4AF37]" />Visible on the storefront</label>
        <div className="flex justify-end gap-2 border-t border-neutral-200 pt-4">
          <button type="button" className="a-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="a-btn-gold" disabled={busy || uploading}>{busy ? <Spinner /> : 'Save content'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function BannersPage() {
  const toast = useToast();
  const user = useAdminUser();
  const { data, error, loading, reload } = useAdminQuery('banners');
  const [placement, setPlacement] = useState('hero');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = (data || []).filter((item) => item.placement === placement);

  async function toggle(item) {
    try {
      await adminApi.patch(`banners/${item.id}/active`, { isActive: !item.is_active });
      toast(item.is_active ? 'Content deactivated' : 'Content activated');
      reload();
    } catch (toggleError) { toast(toggleError.message, 'error'); }
  }

  async function move(item, direction) {
    const ordered = [...current].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    const index = ordered.findIndex((entry) => entry.id === item.id);
    const next = index + direction;
    if (next < 0 || next >= ordered.length) return;
    [ordered[index], ordered[next]] = [ordered[next], ordered[index]];
    try {
      await adminApi.put('banners/order', { placement, ids: ordered.map((entry) => entry.id) });
      reload();
    } catch (moveError) { toast(moveError.message, 'error'); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await adminApi.del(`banners/${deleting.id}`);
      toast('Content deleted');
      setDeleting(null);
      reload();
    } catch (deleteError) { toast(deleteError.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Banners & campaigns" subtitle="Manage homepage slides and campaign cards.">
        <button className="a-btn-gold" onClick={() => setEditor({ placement })}>Add {placement === 'hero' ? 'slide' : 'campaign'}</button>
      </PageHeader>
      <div className="mb-4 flex gap-2" role="tablist" aria-label="Content placement">
        {['hero', 'campaign'].map((value) => <button key={value} role="tab" aria-selected={placement === value} onClick={() => setPlacement(value)} className={`rounded-full px-4 py-2 text-sm font-semibold ${placement === value ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-gold-soft'}`}>{value === 'hero' ? 'Hero slides' : 'Campaign cards'}</button>)}
      </div>
      <div className="a-card overflow-hidden">
        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : current.length === 0 ? <Empty title="No content yet" text="Add a slide or campaign card to show it on the homepage." /> : (
          <div className="divide-y divide-neutral-200">
            {current.map((item, index) => (
              <article key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="relative h-24 w-full overflow-hidden rounded-xl bg-neutral-100 sm:w-40"><SmartImage src={item.image_url} alt="" sizes="160px" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{item.headline}</h2><ActiveBadge active={item.is_active} /></div>
                  <p className="mt-1 text-xs text-neutral-500">{item.eyebrow || '—'} · Order {item.sort_order}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-neutral-600">{item.subtext}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="a-btn-ghost px-3" onClick={() => move(item, -1)} disabled={index === 0} aria-label="Move earlier">↑</button>
                  <button className="a-btn-ghost px-3" onClick={() => move(item, 1)} disabled={index === current.length - 1} aria-label="Move later">↓</button>
                  <button className="a-btn-ghost" onClick={() => setEditor(item)}>Edit</button>
                  <button className="a-btn-ghost" onClick={() => toggle(item)}>{item.is_active ? 'Deactivate' : 'Activate'}</button>
                  {user.role === 'admin' && <button className="a-btn-danger" onClick={() => setDeleting(item)}>Delete</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {editor && <BannerEditor banner={editor.id ? editor : null} initialPlacement={editor.placement} onClose={() => setEditor(null)} onSaved={reload} />}
      {deleting && <Confirm title="Delete homepage content?" message={`“${deleting.headline}” will be permanently removed.`} onCancel={() => setDeleting(null)} onConfirm={remove} busy={busy} />}
    </>
  );
}
