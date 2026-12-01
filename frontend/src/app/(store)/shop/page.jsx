import Link from 'next/link';
import { api } from '@/services/api';
import ProductCard from '@/components/ProductCard';
import ShopControls from '@/components/ShopControls';

export const metadata = {
  title: 'Shop Raw Honey & Organic Butter',
  description: 'Browse Punjab Natural Foods raw honey, grass-fed organic butter and gift combo packages. Filter by category, search and sort by price or popularity.',
  alternates: { canonical: '/shop' },
};

const SORTS = [
  { value: 'popularity', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
];

function hrefWith(params, patch) {
  const next = { ...params, ...patch };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v !== undefined && v !== '' && v !== null));
  const s = qs.toString();
  return s ? `/shop?${s}` : '/shop';
}

export default async function ShopPage({ searchParams }) {
  const sp = await searchParams;
  const params = {
    search: typeof sp.search === 'string' ? sp.search : undefined,
    category: typeof sp.category === 'string' ? sp.category : undefined,
    sort: SORTS.some((s) => s.value === sp.sort) ? sp.sort : 'popularity',
    page: Math.max(1, parseInt(sp.page, 10) || 1),
  };

  const [categories, result] = await Promise.all([
    api.categories().catch(() => []),
    api.products({ ...params, limit: 12 }).catch(() => null),
  ]);

  const activeCat = categories.find((c) => c.slug === params.category);
  const { items = [], pagination = { page: 1, totalPages: 1, total: 0 } } = result || {};

  return (
    <>
      <section className="bg-ink py-14 text-center text-white">
        <div className="container-x">
          <p className="eyebrow">The Collection</p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{activeCat ? activeCat.name : 'Shop All'}</h1>
          <p className="mx-auto mt-4 max-w-xl text-white/60">{activeCat?.description || 'Raw honey, organic butter and gift-ready combo packages.'}</p>
        </div>
      </section>

      <section className="container-x py-10">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={hrefWith(params, { category: undefined, page: undefined })}
            className={`rounded-full border px-5 py-2 text-sm font-medium transition ${!params.category ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-gold'}`}>
            All
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={hrefWith(params, { category: c.slug, page: undefined })}
              className={`rounded-full border px-5 py-2 text-sm font-medium transition ${params.category === c.slug ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white hover:border-gold'}`}>
              {c.name} <span className="opacity-50">({c.product_count})</span>
            </Link>
          ))}
        </div>

        <ShopControls search={params.search || ''} sort={params.sort} category={params.category || ''} sorts={SORTS} />

        {!result ? (
          <div className="mt-16 rounded-2xl bg-white p-12 text-center shadow-soft">
            <p className="font-serif text-xl">We could not load products right now.</p>
            <p className="mt-2 text-sm text-ink/60">Please try again in a moment.</p>
            <Link href={hrefWith(params, {})} className="btn-dark mt-6">Try again</Link>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-16 rounded-2xl bg-white p-12 text-center shadow-soft">
            <p className="font-serif text-xl">No products match your search.</p>
            <p className="mt-2 text-sm text-ink/60">Try a different keyword or clear the filters.</p>
            <Link href="/shop" className="btn-dark mt-6">Clear filters</Link>
          </div>
        ) : (
          <>
            <p className="mt-8 text-sm text-ink/60" aria-live="polite">{pagination.total} product{pagination.total === 1 ? '' : 's'}</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
            </div>
            {pagination.totalPages > 1 && (
              <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((n) => (
                  <Link key={n} href={hrefWith(params, { page: n === 1 ? undefined : n })} aria-current={n === pagination.page ? 'page' : undefined}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition ${n === pagination.page ? 'bg-ink text-white' : 'bg-white hover:bg-gold-soft'}`}>{n}</Link>
                ))}
              </nav>
            )}
          </>
        )}
      </section>
    </>
  );
}
