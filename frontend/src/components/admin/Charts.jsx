'use client';

import { useState } from 'react';
import { money } from '@/services/format';

/** Lightweight SVG bar chart (no dependency). Gold bars on white, hover for exact values. */
export function BarChart({ data, valueLabel = 'Revenue', height = 220, format = money }) {
  const [hover, setHover] = useState(null);
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  const W = 100 / data.length;
  const nice = (() => { const p = 10 ** Math.floor(Math.log10(max)); return Math.ceil(max / p) * p; })();
  const ticks = [0, 0.5, 1].map((t) => nice * t);

  return (
    <div className="relative">
      <div className="flex" style={{ height }}>
        <div className="flex w-14 shrink-0 flex-col-reverse justify-between pb-6 pr-2 text-right text-[10px] text-neutral-400">
          {ticks.map((t) => <span key={t}>{t >= 1000 ? `${Math.round(t / 100) / 10}k` : t}</span>)}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6">
            {ticks.map((t, i) => <div key={t} className="absolute inset-x-0 border-t border-dashed border-neutral-200" style={{ bottom: `${(t / nice) * 100}%` }} />)}
            <div className="relative flex h-full items-end">
              {data.map((d, i) => (
                <div key={d.label} className="relative flex h-full items-end justify-center" style={{ width: `${W}%` }}
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`}>
                  <div className={`w-[60%] max-w-8 rounded-t-md transition-all duration-300 ${hover === i ? 'bg-gold-dark' : 'bg-gold'}`} style={{ height: `${Math.max((d.value / nice) * 100, d.value > 0 ? 2 : 0)}%` }} />
                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-lift" style={{ left: '50%', transform: 'translateX(-50%)' }}>
                      <div className="font-semibold">{d.label}</div><div>{valueLabel}: {format(d.value)}</div>{d.sub && <div className="text-white/60">{d.sub}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex h-6 items-center">
            {data.map((d, i) => <span key={d.label} className="truncate text-center text-[10px] text-neutral-400" style={{ width: `${W}%` }}>{data.length > 16 && i % 2 ? '' : d.short || d.label}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Horizontal share bars with labels and counts. */
export function ShareBars({ items }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <ul className="space-y-3.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-medium">{i.label}</span><span className="text-neutral-500">{i.value} · {Math.round((i.value / total) * 100)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-neutral-100"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${(i.value / total) * 100}%`, background: i.color }} /></div>
        </li>
      ))}
    </ul>
  );
}
