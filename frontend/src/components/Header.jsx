'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon, Logo } from '@/components/ui';
import { useCart } from '@/hooks/useCart';

const links = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/shop?category=pure-honey', label: 'Honey' },
  { href: '/shop?category=organic-butter', label: 'Butter' },
  { href: '/shop?category=combo-packages', label: 'Combos' },
  { href: '/track', label: 'Track Order' },
  { href: '/contact', label: 'Contact' },
];

export default function Header({ settings }) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, setOpen, ready } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [term, setTerm] = useState('');

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setMenu(false); setSearching(false); }, [pathname]);

  const submit = (e) => {
    e.preventDefault();
    const q = term.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className={`sticky top-0 z-40 transition duration-300 ${scrolled ? 'bg-ink/95 shadow-lg backdrop-blur' : 'bg-ink'}`}>
      <div className="flex min-h-8 items-center justify-center bg-gold px-4 py-1 text-center text-[10px] font-semibold uppercase tracking-[.13em] text-ink sm:text-xs">
        {settings?.announcementText || 'FREE DELIVERY ALL OVER PAKISTAN | CASH ON DELIVERY AVAILABLE'}
      </div>
      <div className="container-x flex h-[68px] items-center justify-between gap-6">
        <Link href="/" aria-label="Punjab Natural Foods home"><Logo light /></Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          {links.map((l) => {
            const active = l.href === '/' ? pathname === '/' : pathname === l.href.split('?')[0] && !l.href.includes('?');
            return (
              <Link key={l.href} href={l.href} className={`text-sm font-medium tracking-wide transition hover:text-gold ${active ? 'text-gold' : 'text-white/80'}`}>
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          {searching ? (
            <form onSubmit={submit} className="flex items-center rounded-full bg-white/10 pl-4 pr-1 ring-1 ring-white/15 focus-within:ring-gold">
              <input autoFocus value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search honey, butter…" aria-label="Search products"
                className="w-36 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/40 sm:w-56" />
              <button className="p-2 text-gold" aria-label="Search"><Icon name="search" size={18} /></button>
              <button type="button" onClick={() => setSearching(false)} className="p-2 text-white/60 hover:text-white" aria-label="Close search"><Icon name="close" size={16} /></button>
            </form>
          ) : (
            <button onClick={() => setSearching(true)} className="rounded-full p-2.5 text-white/80 transition hover:text-gold" aria-label="Open search"><Icon name="search" /></button>
          )}
          <button onClick={() => setOpen(true)} className="relative rounded-full p-2.5 text-white/80 transition hover:text-gold" aria-label={`Open cart, ${ready ? count : 0} items`}>
            <Icon name="bag" />
            {ready && count > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{count}</span>
            )}
          </button>
          <button onClick={() => setMenu((m) => !m)} className="rounded-full p-2.5 text-white/80 lg:hidden" aria-label="Toggle menu" aria-expanded={menu}>
            <Icon name={menu ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      {menu && (
        <nav className="animate-fade-in border-t border-white/10 bg-ink lg:hidden" aria-label="Mobile">
          <div className="container-x flex flex-col py-3">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="border-b border-white/5 py-3.5 text-sm font-medium tracking-wide text-white/85 last:border-0 hover:text-gold">{l.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
