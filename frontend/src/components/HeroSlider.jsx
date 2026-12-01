'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui';
import { imageUrl } from '@/services/api';

const fallbackSlides = [{
  eyebrow: 'Raw Honey · Organic Butter',
  headline: 'Pure Nature. Premium Goodness.',
  subtext: 'Small-batch goodness, sourced from trusted farms and delivered fresh to your table.',
  button_text: 'Shop now',
  button_link: '/shop',
  image_url: '/hero.svg',
}];

export default function HeroSlider({ slides = [] }) {
  const items = slides.length ? slides : fallbackSlides;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = items[index] || items[0];
  const image = slide.image_url?.startsWith('/uploads/')
    ? imageUrl(slide.image_url)
    : slide.image_url || '/hero.svg';

  useEffect(() => {
    if (paused || items.length < 2) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % items.length), 5000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  const move = (offset) => setIndex((current) => (current + offset + items.length) % items.length);

  return (
    <section className="relative isolate min-h-[520px] overflow-hidden bg-ink text-white sm:min-h-[580px] lg:min-h-[640px]" aria-roledescription="carousel" aria-label="Featured collections">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={image} src={image} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-35 animate-fade-in" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/20" />
      <div className="container-x flex min-h-[520px] items-center py-16 sm:min-h-[580px] lg:min-h-[640px]">
        <div key={index} className="max-w-2xl animate-fade-up">
          <p className="eyebrow">{slide.eyebrow || 'Punjab Natural Foods'}</p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
            {slide.headline}
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">{slide.subtext}</p>
          <Link href={slide.button_link || '/shop'} className="btn-gold mt-9 px-8 py-3.5">
            {slide.button_text || 'Shop now'} <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>

      {items.length > 1 && (
        <div className="container-x absolute inset-x-0 bottom-6 flex items-center justify-between">
          <div className="flex items-center gap-2" role="group" aria-label="Choose a slide">
            {items.map((item, i) => (
              <button key={item.id || `${item.headline}-${i}`} type="button" onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}`} aria-current={index === i ? 'true' : undefined}
                className={`h-2 rounded-full transition-all ${index === i ? 'w-8 bg-gold' : 'w-2 bg-white/50 hover:bg-white'}`} />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPaused((value) => !value)} className="rounded-full border border-white/30 p-2 text-white transition hover:border-gold hover:text-gold" aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}>
              {paused ? <span className="block h-4 w-4 text-xs leading-4">▶</span> : <span className="block h-4 w-4 text-xs leading-4">Ⅱ</span>}
            </button>
            <button type="button" onClick={() => move(-1)} className="rounded-full border border-white/30 p-2 text-white transition hover:border-gold hover:text-gold" aria-label="Previous slide"><span className="block rotate-180"><Icon name="arrow" size={18} /></span></button>
            <button type="button" onClick={() => move(1)} className="rounded-full border border-white/30 p-2 text-white transition hover:border-gold hover:text-gold" aria-label="Next slide"><Icon name="arrow" size={18} /></button>
          </div>
        </div>
      )}
    </section>
  );
}
