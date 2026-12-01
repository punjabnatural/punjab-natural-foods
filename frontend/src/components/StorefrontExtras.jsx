'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { imageUrl } from '@/services/api';
import { money } from '@/services/format';
import { Icon } from '@/components/ui';

export function WhatsAppButton({ number }) {
  const digits = (number || '').replace(/\D/g, '');
  const href = digits.length >= 10 ? `https://wa.me/${digits}` : '/contact';

  return (
    <a href={href} target={href.startsWith('https:') ? '_blank' : undefined} rel={href.startsWith('https:') ? 'noopener noreferrer' : undefined}
      aria-label={digits.length >= 10 ? 'Chat with us on WhatsApp' : 'Contact Punjab Natural Foods'}
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 focus-visible:outline-white">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.01L2.5 22l5.15-1.35A9.96 9.96 0 1 0 12.04 2Zm0 18.1a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.06.8.82-2.98-.2-.31a8.14 8.14 0 1 1 6.87 3.8Zm4.47-6.1c-.25-.13-1.48-.73-1.71-.81-.23-.08-.4-.13-.57.13-.17.25-.65.81-.8.98-.15.17-.3.19-.55.06-.25-.13-1.06-.39-2.02-1.24-.75-.67-1.25-1.5-1.4-1.75-.15-.25-.02-.38.11-.5.12-.12.25-.3.38-.44.12-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.57-1.37-.78-1.88-.2-.49-.41-.42-.57-.43h-.49c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.44 1.03 2.61c.13.17 1.77 2.7 4.29 3.79.6.26 1.07.42 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.48-.61 1.69-1.2.21-.59.21-1.09.15-1.2-.06-.11-.23-.17-.48-.3Z" /></svg>
    </a>
  );
}

export function TrendingPopup({ products = [] }) {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [cityIndex, setCityIndex] = useState(0);
  const cities = ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad'];
  const product = products[index % Math.max(products.length, 1)];

  useEffect(() => {
    if (!products.length) return undefined;
    const show = window.setTimeout(() => setVisible(true), 7000);
    const cycle = window.setInterval(() => {
      setIndex((current) => (current + 1) % products.length);
      setCityIndex((current) => (current + 1) % cities.length);
      setVisible(true);
    }, 18000);
    return () => {
      window.clearTimeout(show);
      window.clearInterval(cycle);
    };
  }, [products.length]);

  if (!product || !visible) return null;
  const price = product.effective ?? product.discount_price ?? product.price;

  return (
    <aside className="fixed bottom-5 left-5 z-40 flex max-w-[calc(100vw-6rem)] items-center gap-3 rounded-2xl border border-ink/10 bg-white p-3 pr-10 shadow-lift sm:max-w-sm" aria-live="polite">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.images?.[0] ? imageUrl(product.images[0]) : '/placeholder.svg'} alt="" className="h-full w-full object-cover" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-dark">Trending now</p>
        <p className="truncate text-sm font-semibold">{product.name}</p>
        <p className="text-xs text-ink/55">{money(price)} · Delivery available in {cities[cityIndex]}</p>
      </div>
      <Link href={`/products/${product.slug}`} className="sr-only">View {product.name}</Link>
      <button type="button" onClick={() => setVisible(false)} className="absolute right-2 top-2 rounded-full p-1 text-ink/45 hover:text-ink" aria-label="Dismiss trending product"><Icon name="close" size={14} /></button>
    </aside>
  );
}
