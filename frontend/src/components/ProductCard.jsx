import Link from 'next/link';
import { SmartImage, Stars } from '@/components/ui';
import { money } from '@/services/format';

export default function ProductCard({ product, priority = false }) {
  const hasDiscount = product.discount_price !== null && product.discount_price < product.price;
  const pct = hasDiscount ? Math.round((1 - product.discount_price / product.price) * 100) : 0;
  const out = !product.in_stock;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-square overflow-hidden bg-ink">
        <SmartImage
          src={product.images?.[0]}
          alt={product.name}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="transition duration-700 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {hasDiscount && !out && <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-ink">SALE · -{pct}%</span>}
          {out && <span className="rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold text-white">Sold out</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-gold-dark">{product.category_name}</p>
        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug">{product.name}</h3>
        <div className="mt-2 flex items-center gap-1.5"><Stars n={Math.round(Number(product.rating_average) || 0)} /><span className="text-[11px] text-ink/50">{Number(product.rating_average || 0).toFixed(1)} ({product.rating_count || 0})</span></div>
        <p className="mt-2 line-clamp-2 text-sm text-ink/60">{product.short_description}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <span className="text-[11px] text-ink/50">From</span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold">{money(product.effective)}</span>
              {hasDiscount && <span className="text-sm text-ink/40 line-through">{money(product.price)}</span>}
            </div>
          </div>
          <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${out ? 'text-bad' : 'text-ok'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${out ? 'bg-bad' : 'bg-ok'}`} />
            {out ? 'Out of stock' : 'In stock'}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-soft">
      <div className="skeleton aspect-square rounded-none" />
      <div className="space-y-3 p-5"><div className="skeleton h-3 w-1/3" /><div className="skeleton h-5 w-3/4" /><div className="skeleton h-4 w-full" /><div className="skeleton h-6 w-1/2" /></div>
    </div>
  );
}
