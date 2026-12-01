import Link from 'next/link';
import { Icon, Logo } from '@/components/ui';

const social = [
  { name: 'Facebook', href: 'https://facebook.com', d: 'M14 8h2V5h-2.5C11 5 10 6.6 10 8.5V10H8v3h2v6h3v-6h2.2l.5-3H13V8.7c0-.5.2-.7 1-.7Z' },
  { name: 'Instagram', href: 'https://instagram.com', d: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Zm4 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm4.6-1.6a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z' },
  { name: 'WhatsApp', href: 'https://wa.me/', d: 'M12 4a8 8 0 0 0-6.9 12L4 20l4.1-1.1A8 8 0 1 0 12 4Zm3.6 10.6c-.2.5-1.1.9-1.5.9-.4 0-.8.2-2.6-.5-2.2-.9-3.6-3.1-3.7-3.3-.1-.1-.9-1.2-.9-2.2s.5-1.5.7-1.7c.2-.2.4-.2.5-.2h.4c.1 0 .3 0 .4.3l.6 1.5c.1.1.1.3 0 .4l-.3.4-.3.3c-.1.1-.2.3-.1.4.5.9 1.2 1.6 2.1 2.1.2.1.3.1.4 0l.5-.6c.1-.2.3-.2.5-.1l1.4.7c.2.1.3.2.3.3 0 .2 0 .6-.2 1.2Z' },
];

export default function Footer({ settings }) {
  return (
    <footer className="bg-ink text-white/70">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">Raw honey and organic butter, sourced from trusted farms and delivered fresh to your door.</p>
          <div className="mt-6 flex gap-3">
            {social.map((s) => (
              <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-gold hover:text-gold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d={s.d} /></svg>
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="font-serif text-lg text-white">Shop</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="hover:text-gold" href="/shop">All Products</Link></li>
            <li><Link className="hover:text-gold" href="/shop?category=pure-honey">Pure Honey</Link></li>
            <li><Link className="hover:text-gold" href="/shop?category=organic-butter">Organic Butter</Link></li>
            <li><Link className="hover:text-gold" href="/shop?category=combo-packages">Combo Packages</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-serif text-lg text-white">Help</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="hover:text-gold" href="/track">Track Your Order</Link></li>
            <li><Link className="hover:text-gold" href="/cart">Your Cart</Link></li>
            <li><Link className="hover:text-gold" href="/checkout">Checkout</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-serif text-lg text-white">Contact</h3>
          <ul className="mt-5 space-y-3.5 text-sm">
            <li className="flex items-center gap-3"><Icon name="phone" size={18} className="text-gold" />{settings?.contactPhone || '+92 300 0000000'}</li>
            <li className="flex items-center gap-3"><Icon name="mail" size={18} className="text-gold" />{settings?.contactEmail || 'hello@punjabnaturalfoods.com'}</li>
            <li className="flex items-center gap-3"><Icon name="truck" size={18} className="text-gold" />Cash on delivery nationwide</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} Punjab Natural Foods. All rights reserved.</p>
          <p>Pure Nature. Premium Goodness.</p>
        </div>
      </div>
    </footer>
  );
}
