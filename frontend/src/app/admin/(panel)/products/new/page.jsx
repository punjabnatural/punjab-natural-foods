'use client';

import Link from 'next/link';
import ProductForm from '@/components/admin/ProductForm';
import { PageHeader } from '@/components/admin/AdminUI';

export default function NewProduct() {
  return (
    <>
      <PageHeader title="Add product" subtitle="Create a product with its weight variants and pricing."><Link href="/admin/products" className="a-btn-ghost">← Back</Link></PageHeader>
      <ProductForm />
    </>
  );
}
