'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { imageUrl } from '@/services/api';

/** next/image for raster images (optimised, lazy, responsive); plain lazy <img> for SVG art. */
export function SmartImage({ src, alt, sizes = '(max-width: 768px) 100vw, 50vw', priority = false, className = '', fill = true, ...rest }) {
  const url = imageUrl(src);
  if (url.endsWith('.svg')) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className={`absolute inset-0 h-full w-full object-cover ${className}`} />;
  }
  return <Image src={url} alt={alt} fill={fill} sizes={sizes} priority={priority} className={`object-cover ${className}`} {...rest} />;
}

/** Fades children in when they scroll into view. */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

export function Logo({ light = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <polygon points="16,2 28,9 28,23 16,30 4,23 4,9" stroke="#D4AF37" strokeWidth="1.8" />
        <path d="M16 10c3 3.2 4.4 5.4 4.4 7.4a4.4 4.4 0 0 1-8.8 0c0-2 1.4-4.2 4.4-7.4Z" fill="#D4AF37" />
      </svg>
      <span className={`whitespace-nowrap font-serif text-sm font-semibold tracking-wide sm:text-xl ${light ? 'text-white' : 'text-ink'}`}>
        Punjab <span className="text-gold">Natural Foods</span>
      </span>
    </span>
  );
}

export function Stars({ n = 5 }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 20 20" fill={i < n ? 'currentColor' : 'none'} stroke="currentColor"><path d="m10 1.6 2.5 5.3 5.8.8-4.2 4.1 1 5.8L10 14.8l-5.1 2.8 1-5.8L1.7 7.7l5.8-.8L10 1.6Z" /></svg>
      ))}
    </span>
  );
}

export function Icon({ name, size = 20, className = '' }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true };
  const paths = {
    bag: <><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    check: <><path d="m5 12.5 4.5 4.5L19 7.5" /></>,
    shield: <><path d="M12 3 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6l-7-3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></>,
    flask: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 15h9" /></>,
    leaf: <><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14Z" /><path d="M5 19c3-5 6-8 10-10" /></>,
    truck: <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7.5" cy="17.5" r="1.7" /><circle cx="17.5" cy="17.5" r="1.7" /></>,
    phone: <><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1C10.7 20 4 13.3 4 5a1 1 0 0 1 1-1Z" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
    pin: <><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    minus: <><path d="M5 12h14" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    printer: <><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6zM18 12h.01" /></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v4h16v-4" /></>,
  };
  return <svg {...p}>{paths[name]}</svg>;
}

export function Spinner({ className = '' }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} role="status" aria-label="Loading" />;
}
