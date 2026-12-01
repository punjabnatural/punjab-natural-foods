'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, SmartImage, Stars } from '@/components/ui';
import { useCart } from '@/hooks/useCart';
import { api } from '@/services/api';
import { money } from '@/services/format';
import CountdownTimer from '@/components/CountdownTimer';

export default function ProductView({ product: initial }) {
  const router = useRouter();
  const { add } = useCart();
  const [product, setProduct] = useState(initial);
  const firstAvailable = initial.variants.find((v) => v.stock > 0) || initial.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [qty, setQty] = useState(1);
  const [image, setImage] = useState(0);
  const [added, setAdded] = useState(false);

  // The page itself is cached; refresh stock/price live on the client so the buyer sees current availability.
  useEffect(() => {
    let alive = true;
    api.productFresh(initial.slug).then((p) => alive && setProduct(p)).catch(() => {});
    return () => { alive = false; };
  }, [initial.slug]);

  const variant = useMemo(() => product.variants.find((v) => v.id === variantId) || product.variants[0], [product, variantId]);
  const hasDiscount = variant.discount_price !== null && variant.discount_price < variant.price;
  const unit = hasDiscount ? variant.discount_price : variant.price;
  const pct = hasDiscount ? Math.round((1 - variant.discount_price / variant.price) * 100) : 0;
  const maxQty = Math.max(1, Math.min(50, variant.stock));
  const out = variant.stock === 0;
  const low = !out && variant.stock <= 10;

  useEffect(() => { setQty((q) => Math.min(q, maxQty)); }, [maxQty]);

  const images = product.images?.length ? product.images : [null];

  function cartItem() {
    return {
      variantId: variant.id, productId: product.id, slug: product.slug, name: product.name, image: product.images?.[0] ?? null, quantity: qty, stock: variant.stock,
      variants: product.variants.map((v) => ({ id: v.id, label: v.label, price: v.price, discount_price: v.discount_price, stock: v.stock })),
    };
  }

  function addToCart() {
    add(cartItem());
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  function buyNow() {
    add(cartItem());
    router.push('/checkout');
  }

  return (
    <section className="container-x grid gap-10 py-8 lg:grid-cols-2 lg:gap-16 lg:py-12">
      {/* Gallery */}
      <div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-ink shadow-soft">
          <SmartImage key={image} src={images[image]} alt={`${product.name} image ${image + 1}`} priority sizes="(max-width: 1024px) 100vw, 50vw" className="animate-fade-in" />
          {hasDiscount && !out && <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">Save {pct}%</span>}
        </div>
        {images.length > 1 && (
          <div className="mt-4 grid grid-cols-4 gap-3" role="tablist" aria-label="Product images">
            {images.map((src, i) => (
              <button key={i} role="tab" aria-selected={i === image} onClick={() => setImage(i)}
                className={`relative aspect-square overflow-hidden rounded-xl bg-ink ring-2 transition ${i === image ? 'ring-gold' : 'ring-transparent opacity-70 hover:opacity-100'}`}>
                <SmartImage src={src} alt={`${product.name} thumbnail ${i + 1}`} sizes="120px" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div>
        <p className="eyebrow">{product.category_name}</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{product.name}</h1>
        <p className="mt-4 text-ink/70">{product.short_description}</p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Stars n={Math.round(Number(product.rating_average) || 0)} />
          <span className="text-sm text-ink/55">{Number(product.rating_average || 0).toFixed(1)} ({product.rating_count || 0} reviews)</span>
        </div>

        <div className="mt-6 flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-bold" aria-live="polite">{money(unit)}</span>
          {hasDiscount && <span className="text-lg text-ink/40 line-through">{money(variant.price)}</span>}
          {hasDiscount && <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold-dark">-{pct}%</span>}
        </div>
        {product.sale_ends_at && <CountdownTimer endsAt={product.sale_ends_at} />}

        <div className="mt-3 flex items-center gap-2 text-sm font-medium" aria-live="polite">
          <span className={`h-2 w-2 rounded-full ${out ? 'bg-bad' : 'bg-ok'}`} />
          <span className={out ? 'text-bad' : 'text-ok'}>{out ? 'Out of stock' : low ? `Only ${variant.stock} left` : 'In stock'}</span>
          <span className="text-ink/40">· SKU {variant.sku}</span>
        </div>

        <fieldset className="mt-8">
          <legend className="label">Size / Weight</legend>
          <div className="flex flex-wrap gap-3">
            {product.variants.map((v) => {
              const active = v.id === variant.id;
              return (
                <button key={v.id} type="button" onClick={() => setVariantId(v.id)} aria-pressed={active}
                  className={`rounded-xl border px-5 py-3 text-left text-sm transition ${active ? 'border-gold bg-gold-soft shadow-sm' : 'border-ink/15 bg-white hover:border-gold'} ${v.stock === 0 ? 'opacity-60' : ''}`}>
                  <span className="block font-semibold">{v.label}</span>
                  <span className="block text-xs text-ink/60">{money(v.discount_price ?? v.price)}{v.stock === 0 ? ' · Sold out' : ''}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <div className="flex items-center rounded-full border border-ink/20 bg-white" role="group" aria-label="Quantity">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || out} className="p-3 hover:text-gold-dark disabled:opacity-30" aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
            <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || out} className="p-3 hover:text-gold-dark disabled:opacity-30" aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
          </div>
          <button onClick={addToCart} disabled={out} className="btn-gold flex-1 py-3.5 sm:flex-none sm:px-12">
            {out ? 'Out of Stock' : added ? <><Icon name="check" size={16} /> Added</> : <><Icon name="bag" size={16} /> Add to Cart · {money(unit * qty)}</>}
          </button>
        </div>
        {!out && <button onClick={buyNow} className="btn-dark mt-3 w-full py-3.5">Buy with Cash on Delivery</button>}

        <ul className="mt-8 grid gap-3 border-t border-ink/10 pt-8 text-sm text-ink/70 sm:grid-cols-2">
          <li className="flex items-center gap-3"><Icon name="truck" className="text-gold-dark" />Free nationwide delivery</li>
          <li className="flex items-center gap-3"><Icon name="bag" className="text-gold-dark" />Cash on delivery</li>
          <li className="flex items-center gap-3"><Icon name="flask" className="text-gold-dark" />Lab tested quality</li>
          <li className="flex items-center gap-3"><Icon name="shield" className="text-gold-dark" />7-day returns</li>
        </ul>

        <div className="mt-10">
          <h2 className="font-serif text-xl font-semibold">Description</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/75">{product.description}</p>
        </div>

        {Object.keys(product.specifications || {}).length > 0 && (
          <div className="mt-10">
            <h2 className="font-serif text-xl font-semibold">Specifications</h2>
            <dl className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-white text-sm">
              <div className="grid grid-cols-5 gap-3 bg-cream px-5 py-3"><dt className="col-span-2 text-ink/55">Weight</dt><dd className="col-span-3 font-medium">{variant.weight_grams >= 1000 ? `${variant.weight_grams / 1000} kg` : `${variant.weight_grams} g`}</dd></div>
              {Object.entries(product.specifications).map(([k, v]) => (
                <div key={k} className="grid grid-cols-5 gap-3 px-5 py-3"><dt className="col-span-2 text-ink/55">{k}</dt><dd className="col-span-3 font-medium">{v}</dd></div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
