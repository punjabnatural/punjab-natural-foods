'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon, Logo } from '@/components/ui';
import { auth } from '@/services/api';
import { UserCtx } from '@/components/admin/AdminUser';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: 'M3 12 12 4l9 8v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-8Z' },
  { href: '/admin/products', label: 'Products', icon: 'M4 7l8-4 8 4v10l-8 4-8-4V7Zm8 4 8-4M12 11v10M12 11 4 7' },
  { href: '/admin/categories', label: 'Categories', icon: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z' },
  { href: '/admin/banners', label: 'Banners & Campaigns', icon: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6M8 9h.01' },
  { href: '/admin/reviews', label: 'Reviews', icon: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z' },
  { href: '/admin/messages', label: 'Messages & Subscribers', icon: 'M3 5h18v14H3zM3 7l9 6 9-6' },
  { href: '/admin/inventory', label: 'Inventory', icon: 'M3 8h18M5 8v11h14V8M9 12h6M8 4h8l1 4H7l1-4Z' },
  { href: '/admin/orders', label: 'Orders', icon: 'M6 3h12l2 4v13H4V7l2-4Zm-2 4h16M9 11h6' },
  { href: '/admin/discounts', label: 'Discounts', icon: 'M20 12 12 20l-8-8V4h8l8 8ZM8 8h.01' },
  { href: '/admin/customers', label: 'Customers', icon: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 8v-1a4 4 0 0 0-3-3.9M15 5.2a3 3 0 0 1 0 5.6' },
  { href: '/admin/reports', label: 'Reports', icon: 'M4 20V10m6 10V4m6 16v-8m4 8H2' },
  { href: '/admin/settings', label: 'Settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2-1.2L14.6 3h-4l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5a7.4 7.4 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z' },
];

export default function PanelLayout({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    auth.me().then((r) => setUser(r.user)).catch(() => { window.location.href = '/admin/login'; });
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    try { await auth.logout(); } finally { window.location.href = '/admin/login'; }
  }

  const isActive = (href) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center border-b border-white/10 px-6"><Link href="/admin"><Logo light /></Link></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Admin">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive(n.href) ? 'bg-gold text-ink' : 'text-white/70 hover:bg-white/10 hover:text-gold'}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n.icon} /></svg>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/60 hover:text-gold"><Icon name="arrow" size={18} />View storefront</Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-bad/20 hover:text-red-300">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9" /></svg>
          Logout
        </button>
      </div>
    </div>
  );

  if (!user) return <div className="flex min-h-screen items-center justify-center bg-white"><span className="skeleton h-10 w-48" /></div>;

  return (
    <UserCtx.Provider value={user}>
      <div className="min-h-screen bg-neutral-50 font-sans text-ink">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 animate-fade-in">{sidebar}</aside>
          </div>
        )}
        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-neutral-200 bg-white/90 px-4 backdrop-blur sm:px-8">
            <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-neutral-100 lg:hidden" aria-label="Open navigation"><Icon name="menu" /></button>
            <div className="hidden text-sm text-neutral-500 lg:block">Welcome back, <span className="font-semibold text-ink">{user.name}</span></div>
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold capitalize text-gold-dark sm:inline">{user.role}</span>
              <span className="text-neutral-500">{user.email}</span>
            </div>
          </header>
          <main className="px-4 py-8 sm:px-8">{children}</main>
        </div>
      </div>
    </UserCtx.Provider>
  );
}
