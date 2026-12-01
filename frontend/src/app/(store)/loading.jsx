import { ProductCardSkeleton } from '@/components/ProductCard';

export default function Loading() {
  return (
    <div className="container-x py-16" aria-busy="true" aria-live="polite">
      <div className="skeleton mx-auto h-10 w-64" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </div>
  );
}
