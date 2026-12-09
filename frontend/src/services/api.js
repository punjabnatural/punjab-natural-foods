/**
 * API client.
 *  - Server components call the Fastify API through API_URL.
 *  - Browser code calls it through NEXT_PUBLIC_API_URL for public endpoints.
 *  - Admin calls always go through the Next.js proxy (/api/admin-proxy) so the JWT stays in an httpOnly cookie.
 */
import { apiUrl, fetchWithRetry, getPublicApiBase, getServerApiBase, logApiTransportFailure } from './api-url.mjs';

const PUBLIC_API = getPublicApiBase();
const SERVER_API = getServerApiBase();

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(url, options = {}) {
  let res;
  const method = (options.method || 'GET').toUpperCase();
  const { onRetry, ...fetchOptions } = options;
  try {
    res = await fetchWithRetry(url, {
      ...fetchOptions,
      headers: { Accept: 'application/json', ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    }, { onRetry });
  } catch (error) {
    logApiTransportFailure('Frontend API', method, url, error);
    throw new ApiError(0, 'Cannot reach the server. Please check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || `Request failed with HTTP ${res.status}`;
    console.error('[api] Frontend API returned an error response', {
      method,
      endpoint: new URL(url, typeof window === 'undefined' ? SERVER_API : window.location.origin).pathname,
      status: res.status,
      message,
      details: data.details,
    });
    throw new ApiError(res.status, message, data.details);
  }
  return data;
}

const base = () => (typeof window === 'undefined' ? SERVER_API : PUBLIC_API);
const body = (data) => (data === undefined ? undefined : JSON.stringify(data));
const endpoint = (path) => apiUrl(base(), path);

/* ---------------- public ---------------- */
export const api = {
  /** `revalidate` seconds for server-side fetches; the API itself is Redis-cached. */
  home: () => request(endpoint('api/home'), { next: { revalidate: 30 } }),
  banners: () => request(endpoint('api/banners'), { next: { revalidate: 60 } }),
  campaigns: () => request(endpoint('api/campaigns'), { next: { revalidate: 60 } }),
  categories: () => request(endpoint('api/categories'), { next: { revalidate: 60 } }),
  products: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null));
    return request(endpoint(`api/products?${qs}`), { next: { revalidate: 30 } });
  },
  product: (slug) => request(endpoint(`api/products/${encodeURIComponent(slug)}`), { next: { revalidate: 30 } }),
  productFresh: (slug) => request(endpoint(`api/products/${encodeURIComponent(slug)}`), { cache: 'no-store' }),
  sitemapData: () => request(endpoint('api/sitemap-data'), { next: { revalidate: 300 } }),
  settings: () => request(endpoint('api/settings'), { next: { revalidate: 60 } }),
  reviews: (productSlug) => {
    const qs = new URLSearchParams(productSlug ? { product: productSlug } : {});
    return request(endpoint(`api/reviews?${qs}`), { next: { revalidate: 60 } });
  },
  submitReview: (payload) => request(endpoint('api/reviews'), { method: 'POST', body: body(payload) }),
  contact: (payload) => request(endpoint('api/contact'), { method: 'POST', body: body(payload) }),
  validatePromo: (code, subtotal) => request(endpoint('api/promo/validate'), { method: 'POST', body: body({ code, subtotal }) }),
  placeOrder: (payload, { idempotencyKey, onRetry } = {}) => request(endpoint('api/orders'), {
    method: 'POST',
    body: body(payload),
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    onRetry,
  }),
  orderReceipt: (orderNumber, phone) => {
    const params = new URLSearchParams({ orderNumber });
    return request(endpoint(`api/orders/receipt?${params}`), {
      cache: 'no-store',
      headers: { 'X-Receipt-Phone': phone },
    });
  },
  trackOrder: (orderNumber, phone) => request(endpoint('api/orders/track'), { method: 'POST', body: body({ orderNumber, phone }) }),
  subscribe: (email) => request(endpoint('api/newsletter'), { method: 'POST', body: body({ email }) }),
};

/* ---------------- admin (browser only, via proxy) ---------------- */
export const adminApi = {
  get: (path) => request(`/api/admin-proxy/${path}`, { cache: 'no-store' }),
  post: (path, data) => request(`/api/admin-proxy/${path}`, { method: 'POST', body: body(data) }),
  put: (path, data) => request(`/api/admin-proxy/${path}`, { method: 'PUT', body: body(data) }),
  patch: (path, data) => request(`/api/admin-proxy/${path}`, { method: 'PATCH', body: body(data) }),
  del: (path) => request(`/api/admin-proxy/${path}`, { method: 'DELETE' }),
  upload: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/api/admin-proxy/uploads', { method: 'POST', body: form });
  },
};

export const auth = {
  login: (email, password) => request('/api/admin-session', { method: 'POST', body: body({ email, password }) }),
  logout: () => request('/api/admin-session', { method: 'DELETE' }),
  me: () => request('/api/admin-session', { cache: 'no-store' }),
};

export const imageUrl = (path) => {
  if (!path) return '/placeholder.svg';
  if (/^https?:\/\//.test(path) || (!path.startsWith('/uploads/') && !path.startsWith('/media/'))) return path;
  if (path.startsWith('/uploads/seed/')) return path.replace('/uploads/seed/', '/images/store/');
  if (path.toLowerCase() === '/uploads/hero-3.jpg') return '/images/hero/hero-3.jpg';
  if (path.startsWith('/uploads/') || path.startsWith('/media/')) return `${PUBLIC_API}${path}`;
  if (/^https?:\/\//.test(path)) return path;
  return path;
};
