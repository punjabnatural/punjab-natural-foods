import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, imageUrl, ApiError } from '@/services/api';
import { SITE_URL } from '@/services/format';
import ProductView from '@/components/ProductView';
import ProductCard from '@/components/ProductCard';
import ReviewSection from '@/components/ReviewSection';

export const revalidate = 30;

async function load(slug) {
  try { return await api.product(slug); } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await load(slug).catch(() => null);
  if (!p) return { title: 'Product not found' };
  const low = Math.min(...p.variants.map((v) => v.discount_price ?? v.price));
  const image = p.images?.[0] ? imageUrl(p.images[0]) : undefined;
  return {
    title: p.name,
    description: `${p.short_description} From Rs ${low}. Cash on delivery.`.slice(0, 160),
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description: p.short_description, type: 'website', url: `${SITE_URL}/products/${p.slug}`, images: image ? [{ url: image }] : undefined },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) notFound();
  const reviews = await api.reviews(product.slug).catch(() => []);

  const prices = product.variants.map((v) => v.discount_price ?? v.price);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.short_description,
    image: (product.images || []).map(imageUrl),
    brand: { '@type': 'Brand', name: 'Punjab Natural Foods' },
    category: product.category_name,
    offers: {
      '@type': 'AggregateOffer', priceCurrency: 'PKR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: product.variants.length,
      availability: product.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-x pt-8 text-sm text-ink/60">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-gold-dark">Home</Link><span>/</span>
          <Link href="/shop" className="hover:text-gold-dark">Shop</Link><span>/</span>
          <Link href={`/shop?category=${product.category_slug}`} className="hover:text-gold-dark">{product.category_name}</Link><span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <ProductView product={product} />

      <ReviewSection reviews={reviews} products={[product]} />

      {product.related.length > 0 && (
        <section className="container-x pb-20">
          <h2 className="text-center text-3xl font-semibold">You May Also Like</h2>
          <div className="gold-rule" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </>
  );
}
