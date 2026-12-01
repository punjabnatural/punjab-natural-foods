import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container-x py-28 text-center">
      <p className="font-serif text-7xl font-semibold text-gold">404</p>
      <h1 className="mt-4 text-3xl font-semibold">We could not find that page</h1>
      <p className="mx-auto mt-3 max-w-md text-ink/60">The product or page may have moved, or the link may be incorrect.</p>
      <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-gold">Go Home</Link><Link href="/shop" className="btn-outline">Browse the Shop</Link></div>
    </div>
  );
}
