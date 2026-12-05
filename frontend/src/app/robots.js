import { SITE_URL } from '@/services/format';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cart', '/checkout', '/order-confirmation', '/order/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
