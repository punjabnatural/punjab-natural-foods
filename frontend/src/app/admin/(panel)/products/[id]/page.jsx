'use client';

import Link from 'next/link';
import { use } from 'react';
import ProductForm from '@/components/admin/ProductForm';
import { ErrorBox, Loading, PageHeader } from '@/components/admin/AdminUI';
import { useAdminQuery } from '@/hooks/useAdminQuery';

export default function EditProduct({ params }) {
  const { id } = use(params);
  const { data, error, loading, reload } = useAdminQuery(`products/${id}`);
  return (
    <>
      <PageHeader title="Edit product" subtitle={data?.name}><Link href="/admin/products" className="a-btn-ghost">← Back</Link></PageHeader>
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <ProductForm product={data} />}
    </>
  );
}
