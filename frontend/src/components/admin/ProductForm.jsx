'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Icon, SmartImage, Spinner } from '@/components/ui';
import { FormError, useToast } from '@/components/admin/AdminUI';
import { adminApi } from '@/services/api';
import { useAdminQuery } from '@/hooks/useAdminQuery';

const blankVariant = () => ({ key: Math.random().toString(36).slice(2), label: '', weightGrams: '', sku: '', price: '', discountPrice: '', quantity: 0, isActive: true });

function slugify(value) {
  return value.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160);
}

function localDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromProduct(p) {
  if (!p) return { name: '', slug: '', categoryId: '', weightKg: '0.5', shortDescription: '', description: '', images: [], specs: [], isActive: true, isFeatured: false, saleEndsAt: '', variants: [blankVariant()] };
  return {
    name: p.name, slug: p.slug, categoryId: String(p.category_id), weightKg: String(p.weight_kg ?? 0.5), shortDescription: p.short_description, description: p.description, images: p.images || [],
    specs: Object.entries(p.specifications || {}).map(([k, v]) => ({ k, v })), isActive: p.is_active,
    isFeatured: p.is_featured, saleEndsAt: localDateTime(p.sale_ends_at),
    variants: p.variants.map((v) => ({ key: String(v.id), id: v.id, label: v.label, weightGrams: v.weight_grams, sku: v.sku, price: v.price, discountPrice: v.discount_price ?? '', quantity: v.stock, isActive: v.is_active })),
  };
}

export default function ProductForm({ product }) {
  const router = useRouter();
  const toast = useToast();
  const cats = useAdminQuery('categories');
  const [f, setF] = useState(() => fromProduct(product));
  const [slugEdited, setSlugEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const editing = !!product;

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const setVariant = (key, patch) => setF((s) => ({ ...s, variants: s.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)) }));

  async function onFiles(e) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const file of files) urls.push((await adminApi.upload(file)).url);
      setF((s) => ({ ...s, images: [...s.images, ...urls].slice(0, 10) }));
    } catch (err) { toast(err.message, 'error'); } finally { setUploading(false); }
  }

  const moveImage = (i, dir) => setF((s) => {
    const imgs = [...s.images]; const j = i + dir;
    if (j < 0 || j >= imgs.length) return s;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    return { ...s, images: imgs };
  });

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    const saleEnd = f.saleEndsAt ? new Date(f.saleEndsAt) : null;
    if (saleEnd && Number.isNaN(saleEnd.getTime())) {
      setError('Enter a valid sale end date and time');
      return;
    }
    const payload = {
      categoryId: Number(f.categoryId), name: f.name, weightKg: Number(f.weightKg), slug: f.slug.trim() || undefined,
      shortDescription: f.shortDescription, description: f.description, images: f.images, isActive: f.isActive,
      isFeatured: f.isFeatured, saleEndsAt: saleEnd ? saleEnd.toISOString() : null,
      specifications: Object.fromEntries(f.specs.filter((s) => s.k.trim() && s.v.trim()).map((s) => [s.k.trim(), s.v.trim()])),
      variants: f.variants.map((v) => ({
        ...(v.id ? { id: v.id } : { quantity: Number(v.quantity) || 0 }),
        label: v.label, weightGrams: Number(v.weightGrams), sku: v.sku, price: Number(v.price),
        discountPrice: v.discountPrice === '' ? undefined : Number(v.discountPrice), isActive: v.isActive,
      })),
    };
    setBusy(true);
    try {
      if (editing) await adminApi.put(`products/${product.id}`, payload); else await adminApi.post('products', payload);
      toast(editing ? 'Product updated' : 'Product created');
      router.push('/admin/products');
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError error={error} />

      <section className="a-card space-y-4 p-6">
        <h2 className="font-sans text-base font-bold">Basic information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="a-label" htmlFor="pname">Product name</label><input id="pname" required className="a-input" value={f.name} onChange={(e) => setF((s) => ({ ...s, name: e.target.value, ...(!slugEdited ? { slug: slugify(e.target.value) } : {}) }))} /></div>
          <div><label className="a-label" htmlFor="pcat">Category</label>
            <select id="pcat" required className="a-input" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">Select a category</option>{(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="a-label" htmlFor="pslug">Product URL slug</label><input id="pslug" maxLength={160} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="a-input" value={f.slug} onChange={(e) => { setSlugEdited(true); set('slug', slugify(e.target.value)); }} placeholder="generated-from-product-name" /><p className="mt-1 text-xs text-neutral-500">Lowercase letters, numbers and hyphens. Leave blank to generate from the name.</p></div>
          <div><label className="a-label" htmlFor="weightKg">Shipping weight (kg)</label><input id="weightKg" required type="number" min="0.001" max="1000" step="0.001" className="a-input" value={f.weightKg} onChange={(e) => set('weightKg', e.target.value)} /><p className="mt-1 text-xs text-neutral-500">Used to calculate the parcel's total label weight.</p></div>
          <div><label className="a-label" htmlFor="saleEndsAt">Sale ends at</label><input id="saleEndsAt" type="datetime-local" className="a-input" value={f.saleEndsAt} onChange={(e) => set('saleEndsAt', e.target.value)} /><p className="mt-1 text-xs text-neutral-500">After this time, discounted prices return to their regular price.</p></div>
        </div>
        <div><label className="a-label" htmlFor="pshort">Short description</label><input id="pshort" maxLength={300} className="a-input" value={f.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} placeholder="One line shown on product cards" /></div>
        <div><label className="a-label" htmlFor="pdesc">Full description</label><textarea id="pdesc" rows={5} className="a-input" value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.isActive} onChange={(e) => set('isActive', e.target.checked)} className="h-4 w-4 accent-[#D4AF37]" />Active (visible in the store)</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} className="h-4 w-4 accent-[#D4AF37]" />Featured on the homepage</label>
      </section>

      <section className="a-card p-6">
        <div className="flex items-center justify-between"><h2 className="font-sans text-base font-bold">Images</h2>
          <button type="button" className="a-btn-ghost" onClick={() => fileRef.current?.click()} disabled={uploading || f.images.length >= 10}>{uploading ? <Spinner /> : 'Upload images'}</button></div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={onFiles} />
        <p className="mt-1 text-xs text-neutral-500">JPEG, PNG or WebP, up to 5 MB each. The first image is the main photo.</p>
        {f.images.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-neutral-300 py-10 text-center text-sm text-neutral-500">No images yet</p> : (
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {f.images.map((src, i) => (
              <li key={src + i} className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200">
                <SmartImage src={src} alt={`Product image ${i + 1}`} sizes="(max-width: 640px) 50vw, 25vw" className="bg-ink" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold">Main</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/70 p-1.5 text-white opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                  <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} className="rounded px-2 text-sm disabled:opacity-30" aria-label="Move earlier">←</button>
                  <button type="button" onClick={() => set('images', f.images.filter((_, x) => x !== i))} className="rounded px-2 text-sm text-red-300" aria-label="Remove image">Remove</button>
                  <button type="button" onClick={() => moveImage(i, 1)} disabled={i === f.images.length - 1} className="rounded px-2 text-sm disabled:opacity-30" aria-label="Move later">→</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="a-card p-6">
        <div className="flex items-center justify-between"><h2 className="font-sans text-base font-bold">Weight variants &amp; pricing</h2>
          <button type="button" className="a-btn-ghost" onClick={() => set('variants', [...f.variants, blankVariant()])}><Icon name="plus" size={14} /> Add variant</button></div>
        <p className="mt-1 text-xs text-neutral-500">Each variant has its own price, discount price and stock. {editing && 'Stock for existing variants is changed in Inventory so every change is logged.'}</p>
        <div className="mt-4 space-y-3">
          {f.variants.map((v, idx) => (
            <div key={v.key} className="grid gap-3 rounded-xl border border-neutral-200 p-4 sm:grid-cols-6">
              <div className="sm:col-span-2"><label className="a-label">Label</label><input required className="a-input" placeholder="250g Jar" value={v.label} onChange={(e) => setVariant(v.key, { label: e.target.value })} /></div>
              <div><label className="a-label">Weight (g)</label><input required type="number" min="1" className="a-input" value={v.weightGrams} onChange={(e) => setVariant(v.key, { weightGrams: e.target.value })} /></div>
              <div><label className="a-label">SKU</label><input required className="a-input uppercase" value={v.sku} onChange={(e) => setVariant(v.key, { sku: e.target.value })} /></div>
              <div><label className="a-label">Price</label><input required type="number" min="0" step="0.01" className="a-input" value={v.price} onChange={(e) => setVariant(v.key, { price: e.target.value })} /></div>
              <div><label className="a-label">Discount price</label><input type="number" min="0" step="0.01" className="a-input" value={v.discountPrice} onChange={(e) => setVariant(v.key, { discountPrice: e.target.value })} placeholder="None" /></div>
              <div><label className="a-label">{v.id ? 'Stock' : 'Opening stock'}</label>
                <input type="number" min="0" className="a-input disabled:bg-neutral-100" value={v.quantity} disabled={!!v.id} onChange={(e) => setVariant(v.key, { quantity: e.target.value })} /></div>
              <div className="flex items-end"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.isActive} onChange={(e) => setVariant(v.key, { isActive: e.target.checked })} className="h-4 w-4 accent-[#D4AF37]" />Active</label></div>
              <div className="flex items-end justify-end sm:col-span-3">
                {f.variants.length > 1 && <button type="button" className="a-btn-danger py-1.5" onClick={() => set('variants', f.variants.filter((x) => x.key !== v.key))}>Remove variant {idx + 1}</button>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="a-card p-6">
        <div className="flex items-center justify-between"><h2 className="font-sans text-base font-bold">Specifications</h2>
          <button type="button" className="a-btn-ghost" onClick={() => set('specs', [...f.specs, { k: '', v: '' }])}><Icon name="plus" size={14} /> Add row</button></div>
        <div className="mt-4 space-y-3">
          {f.specs.length === 0 && <p className="text-sm text-neutral-500">e.g. Origin, Type, Shelf life, Storage</p>}
          {f.specs.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-3">
              <input aria-label="Specification name" className="a-input" placeholder="Name" value={s.k} onChange={(e) => set('specs', f.specs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} />
              <input aria-label="Specification value" className="a-input" placeholder="Value" value={s.v} onChange={(e) => set('specs', f.specs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} />
              <button type="button" className="a-btn-ghost px-3" aria-label="Remove row" onClick={() => set('specs', f.specs.filter((_, j) => j !== i))}><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <Link href="/admin/products" className="a-btn-ghost">Cancel</Link>
        <button disabled={busy} className="a-btn-gold px-8">{busy ? <Spinner /> : editing ? 'Save changes' : 'Create product'}</button>
      </div>
    </form>
  );
}
