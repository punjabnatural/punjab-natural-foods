'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, SmartImage, Stars } from '@/components/ui';
import { useCart } from '@/hooks/useCart';
import { money } from '@/services/format';

function Countdown({ endsAt }) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000)));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (!seconds) return null;
  const units = [
    { label: 'Days', value: Math.floor(seconds / 86400) },
    { label: 'Hours', value: Math.floor((seconds % 86400) / 3600) },
    { label: 'Minutes', value: Math.floor((seconds % 3600) / 60) },
    { label: 'Seconds', value: seconds % 60 },
  ];

  return (
    <div className="mt-7" aria-label="Sale ends in">
      <p className="label">Limited-time offer</p>
      <div className="mt-2 flex gap-2">
        {units.map((unit) => <div key={unit.label} className="min-w-[58px] rounded-xl border border-ink/10 bg-white px-2 py-2 text-center">
          <span className="block font-serif text-xl font-semibold">{String(unit.value).padStart(2, '0')}</span>
          <span className="text-[9px] uppercase tracking-wider text-ink/50">{unit.label}</span>
        </div>)}
      </div>
    </div>
  );
}

export default function SpotlightProduct({ product }) {
  const router = useRouter();
  const { add } = useCart();
  const firstAvailable = product.variants.find((variant) => variant.stock > 0) || product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = useMemo(() => product.variants.find((item) => item.id === variantId) || firstAvailable, [product.variants, variantId, firstAvailable]);

  useEffect(() => setQuantity((current) => Math.min(current, Math.max(1, variant?.stock || 1))), [variant?.stock]);

  if (!variant) return null;
  const discounted = variant.discount_price !== null && variant.discount_price < variant.price;
  const unitPrice = discounted ? variant.discount_price : variant.price;
  const discount = discounted ? Math.round((1 - variant.discount_price / variant.price) * 100) : 0;
  const outOfStock = variant.stock === 0;

  function addToCart() {
    add({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images?.[0] ?? null,
      quantity,
      stock: variant.stock,
      variants: product.variants.map((item) => ({ id: item.id, label: item.label, price: item.price, discount_price: item.discount_price, stock: item.stock })),
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  function buyNow() {
    addToCart();
    router.push('/checkout');
  }

  return (
    <section className="bg-gold-soft/60 py-section sm:py-section-lg">
      <div className="container-x">
        <div className="grid items-center gap-9 rounded-3xl bg-white p-5 shadow-soft sm:p-8 lg:grid-cols-2 lg:gap-14 lg:p-12">
          <Link href={`/products/${product.slug}`} className="group relative block aspect-square overflow-hidden rounded-2xl bg-cream">
            <SmartImage src={product.images?.[0]} alt={product.name} priority sizes="(max-width: 1024px) 100vw, 50vw" className="transition duration-700 group-hover:scale-105" />
            <span className="absolute left-4 top-4 rounded-full bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold">Most popular</span>
            {discounted && <span className="absolute right-4 top-4 rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-ink">Save {discount}%</span>}
          </Link>

          <div className="py-2">
            <p className="eyebrow">The spotlight</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">{product.name}</h2>
            <p className="mt-4 leading-relaxed text-ink/65">{product.short_description}</p>
            <div className="mt-5 flex items-center gap-2"><Stars n={Math.round(Number(product.rating_average) || 0)} /><span className="text-sm text-ink/55">{Number(product.rating_average || 0).toFixed(1)} ({product.rating_count || 0} reviews)</span></div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-3xl font-bold">{money(unitPrice)}</span>
              {discounted && <span className="text-lg text-ink/40 line-through">{money(variant.price)}</span>}
            </div>

            {product.sale_ends_at && <Countdown endsAt={product.sale_ends_at} />}

            <fieldset className="mt-6">
              <legend className="label">Choose a size</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((item) => (
                  <button key={item.id} type="button" onClick={() => setVariantId(item.id)} aria-pressed={variant.id === item.id}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${variant.id === item.id ? 'border-gold bg-gold-soft' : 'border-ink/15 hover:border-gold'}`}>
                    <span className="block font-semibold">{item.label}</span><span className="text-ink/55">{money(item.discount_price ?? item.price)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-ink/20" role="group" aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} disabled={quantity <= 1 || outOfStock} className="p-3 disabled:opacity-30" aria-label="Decrease quantity"><Icon name="minus" size={15} /></button>
                <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
                <button type="button" onClick={() => setQuantity((current) => Math.min(Math.min(50, variant.stock), current + 1))} disabled={quantity >= Math.min(50, variant.stock) || outOfStock} className="p-3 disabled:opacity-30" aria-label="Increase quantity"><Icon name="plus" size={15} /></button>
              </div>
              <button type="button" onClick={addToCart} disabled={outOfStock} className="btn-outline flex-1 py-3">{added ? 'Added to cart' : 'Add to cart'}</button>
            </div>
            <button type="button" onClick={buyNow} disabled={outOfStock} className="btn-gold mt-3 w-full py-3.5">Buy with Cash on Delivery <Icon name="arrow" size={16} /></button>
            <p className="mt-5 text-center text-xs text-ink/55">Free nationwide delivery · Cash on delivery · 7-day returns</p>
          </div>
        </div>
      </div>
    </section>
  );
}
