/**
 * API client.
 *  - Server components call the Fastify API directly (API_URL, internal network).
 *  - Browser code calls it through NEXT_PUBLIC_API_URL for public endpoints.
 *  - Admin calls always go through the Next.js proxy (/api/admin-proxy) so the JWT stays in an httpOnly cookie.
 */
const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const SERVER_API = process.env.API_URL || PUBLIC_API;

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: { Accept: 'application/json', ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Please check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong', data.details);
  return data;
}

const base = () => (typeof window === 'undefined' ? SERVER_API : PUBLIC_API);
const body = (data) => (data === undefined ? undefined : JSON.stringify(data));

/* ---------------- public ---------------- */
export const api = {
  /** `revalidate` seconds for server-side fetches; the API itself is Redis-cached. */
  home: () => request(`${base()}/api/home`, { next: { revalidate: 30 } }),
  banners: () => request(`${base()}/api/banners`, { next: { revalidate: 60 } }),
  campaigns: () => request(`${base()}/api/campaigns`, { next: { revalidate: 60 } }),
  categories: () => request(`${base()}/api/categories`, { next: { revalidate: 60 } }),
  products: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null));
    return request(`${base()}/api/products?${qs}`, { next: { revalidate: 30 } });
  },
  product: (slug) => request(`${base()}/api/products/${encodeURIComponent(slug)}`, { next: { revalidate: 30 } }),
  productFresh: (slug) => request(`${base()}/api/products/${encodeURIComponent(slug)}`, { cache: 'no-store' }),
  sitemapData: () => request(`${base()}/api/sitemap-data`, { next: { revalidate: 300 } }),
  settings: () => request(`${base()}/api/settings`, { next: { revalidate: 60 } }),
  reviews: (productSlug) => {
    const qs = new URLSearchParams(productSlug ? { product: productSlug } : {});
    return request(`${base()}/api/reviews?${qs}`, { next: { revalidate: 60 } });
  },
  submitReview: (payload) => request(`${base()}/api/reviews`, { method: 'POST', body: body(payload) }),
  contact: (payload) => request(`${base()}/api/contact`, { method: 'POST', body: body(payload) }),
  validatePromo: (code, subtotal) => request(`${base()}/api/promo/validate`, { method: 'POST', body: body({ code, subtotal }) }),
  placeOrder: (payload) => request(`${base()}/api/orders`, { method: 'POST', body: body(payload) }),
  orderReceipt: (orderNumber, phone) => {
    const params = new URLSearchParams({ orderNumber });
    return request(`${base()}/api/orders/receipt?${params}`, {
      cache: 'no-store',
      headers: { 'X-Receipt-Phone': phone },
    });
  },
  trackOrder: (orderNumber, phone) => request(`${base()}/api/orders/track`, { method: 'POST', body: body({ orderNumber, phone }) }),
  subscribe: (email) => request(`${base()}/api/newsletter`, { method: 'POST', body: body({ email }) }),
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
<<<<<<< ours
=======
  if (/^https?:\/\//.test(path) || (!path.startsWith('/uploads/') && !path.startsWith('/media/'))) return path;
>>>>>>> theirs
  if (path.startsWith('/uploads/seed/')) return path.replace('/uploads/seed/', '/images/store/');
  if (path.toLowerCase() === '/uploads/hero-3.jpg') return '/images/hero/hero-3.jpg';
  if (path.startsWith('/uploads/') || path.startsWith('/media/')) return `${PUBLIC_API}${path}`;
  if (/^https?:\/\//.test(path)) return path;
  return path;
};
