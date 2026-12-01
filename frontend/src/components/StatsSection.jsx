'use client';

import { useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/ui';

const statsList = [
  { key: 'visitors', label: 'Store visitors', suffix: '+' },
  { key: 'peopleReached', label: 'People reached', suffix: '+' },
  { key: 'happyCustomers', label: 'Happy customers', suffix: '+' },
  { key: 'fiveStarRating', label: '5-star rating', suffix: '/ 5', decimals: 1 },
];

function CountUp({ value, decimals = 0, active }) {
  const [count, setCount] = useState(0);
  const target = Number(value) || 0;

  useEffect(() => {
    if (!active) return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setCount(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const duration = 1200;
    const update = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setCount(target * (1 - ((1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [active, target]);

  return <>{count.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>;
}

export default function StatsSection({ stats = {} }) {
  const section = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = section.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setActive(true);
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className="overflow-hidden bg-ink py-section text-white sm:py-section-lg">
      <div className="container-x">
        <Reveal className="text-center">
          <p className="eyebrow">Goodness that keeps growing</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Pakistan is choosing pure</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60">Every jar connects trusted local farms with families looking for honest, simple food.</p>
        </Reveal>

        <div className="relative mt-12">
          <svg className="pointer-events-none absolute inset-x-0 top-0 hidden h-24 w-full text-gold/40 md:block" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 85 C120 80 130 40 245 55 S380 68 470 33 S620 58 700 25 S860 47 1000 8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" />
          </svg>
          <div className="relative grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statsList.map((stat) => (
              <div key={stat.key} className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-7 text-center backdrop-blur sm:px-6 sm:py-9">
                <p className="font-serif text-3xl font-semibold text-gold sm:text-4xl">
                  <CountUp value={stats[stat.key]} decimals={stat.decimals || 0} active={active} />{stat.suffix}
                </p>
                <p className="mt-2 text-xs text-white/60 sm:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
