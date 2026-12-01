'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui';

/** Search + sort. Updates the URL so results are server-rendered, shareable and crawlable. */
export default function ShopControls({ search, sort, category, sorts }) {
  const router = useRouter();
  const [term, setTerm] = useState(search);
  const first = useRef(true);

  useEffect(() => setTerm(search), [search]);

  const go = (patch) => {
    const qs = new URLSearchParams();
    const next = { search: term, sort, category, ...patch };
    Object.entries(next).forEach(([k, v]) => { if (v && !(k === 'sort' && v === 'popularity')) qs.set(k, v); });
    router.push(qs.toString() ? `/shop?${qs}` : '/shop');
  };

  // Debounced live search
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (term === search) return;
    const t = setTimeout(() => go({ search: term.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  return (
    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
      <form role="search" onSubmit={(e) => { e.preventDefault(); go({ search: term.trim() }); }} className="relative flex-1">
        <label htmlFor="shop-search" className="sr-only">Search products</label>
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40"><Icon name="search" size={18} /></span>
        <input id="shop-search" type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search honey, butter, combos…" className="field pl-11" />
      </form>
      <div className="sm:w-64">
        <label htmlFor="shop-sort" className="sr-only">Sort products</label>
        <select id="shop-sort" value={sort} onChange={(e) => go({ sort: e.target.value })} className="field">
          {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
    </div>
  );
}
