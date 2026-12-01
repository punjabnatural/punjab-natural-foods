import { api } from '@/services/api';
import { SITE_URL } from '@/services/format';

export const revalidate = 300;

export default async function sitemap() {
  const [products, categories] = await Promise.all([api.sitemapData().catch(() => []), api.categories().catch(() => [])]);
  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/shop`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/track`, changeFrequency: 'yearly', priority: 0.3 },
    ...categories.map((c) => ({ url: `${SITE_URL}/shop?category=${c.slug}`, changeFrequency: 'weekly', priority: 0.8 })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: 'weekly', priority: 0.7 })),
  ];
}
