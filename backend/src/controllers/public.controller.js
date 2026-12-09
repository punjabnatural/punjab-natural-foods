import * as catalog from '../services/catalog.service.js';
import * as orders from '../services/order.service.js';
import * as discounts from '../services/discount.service.js';
import * as customers from '../services/customer.service.js';
import * as content from '../services/content.service.js';
import { getPublicSettings } from '../services/settings.service.js';
import { parse } from '../utils/validate.js';
import { HttpError, pageParams } from '../utils/helpers.js';
import {
  checkoutSchema, idempotencyKeySchema, trackSchema, promoValidateSchema, newsletterSchema,
  reviewSchema, contactMessageSchema,
} from '../utils/schemas.js';

export const home = async () => ({ ...(await catalog.getHomeData()), settings: await getPublicSettings() });

export const categories = () => catalog.listPublicCategories();
export const banners = () => content.listPublicBanners();
export const campaigns = () => content.listPublicCampaigns();

export async function reviews(request) {
  const productSlug = request.query.product?.toString().trim().slice(0, 160) || undefined;
  const limit = Math.min(50, Math.max(1, Number.parseInt(request.query.limit, 10) || 50));
  return content.listPublicReviews({ productSlug, limit });
}

export async function submitReview(request, reply) {
  const input = parse(reviewSchema, request.body);
  const result = await content.createPublicReview(input);
  reply.code(201);
  return result;
}

export async function contact(request, reply) {
  const input = parse(contactMessageSchema, request.body);
  const result = await content.createContactMessage(input);
  reply.code(201);
  return { ok: true, id: result.id };
}

export async function products(request) {
  const q = request.query;
  return catalog.listPublicProducts({
    search: q.search?.toString().trim().slice(0, 80) || undefined,
    category: q.category?.toString() || undefined,
    sort: q.sort?.toString(),
    featured: q.featured === 'true',
    inStock: q.inStock === 'true',
    ...pageParams(q, 12, 48),
  });
}

export async function productDetail(request) {
  const product = await catalog.getPublicProduct(request.params.slug);
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
}

export const sitemapSlugs = () => catalog.getSlugs();

export const settings = () => getPublicSettings();

export async function receipt(request, reply) {
  const orderNumber = String(request.query.orderNumber || '').trim();
  const phone = String(request.headers['x-receipt-phone'] || '').trim();
  reply.header('Cache-Control', 'no-store, private');
  if (!orderNumber || orderNumber.length > 30 || phone.length > 20 || !phone) {
    throw new HttpError(404, 'Receipt not found');
  }
  return orders.getOrderReceipt(orderNumber, phone);
}

export const validatePromo = async (request) => {
  const { code, subtotal } = parse(promoValidateSchema, request.body);
  return discounts.validateCode(code, subtotal);
};

export async function checkout(request, reply) {
  const input = parse(checkoutSchema, request.body);
  const rawIdempotencyKey = request.headers['idempotency-key'];
  const idempotencyKey = rawIdempotencyKey === undefined
    ? undefined
    : parse(idempotencyKeySchema, rawIdempotencyKey);
  const order = await orders.placeOrder(input, idempotencyKey);
  reply.code(201);
  return {
    orderNumber: order.order_number, status: order.status, createdAt: order.created_at,
    customerName: order.customer_name, phone: order.phone, address: order.address, city: order.city,
    paymentMethod: order.payment_method, subtotal: order.subtotal, discountCode: order.discount_code,
    discountAmount: order.discount_amount, shippingFee: order.shipping_fee, total: order.total, items: order.items,
  };
}

export async function track(request) {
  const { orderNumber, phone } = parse(trackSchema, request.body);
  return orders.trackOrder(orderNumber, phone);
}

export async function newsletter(request, reply) {
  const { email } = parse(newsletterSchema, request.body);
  await customers.subscribe(email);
  reply.code(201);
  return { ok: true };
}
