import * as catalog from '../services/catalog.service.js';
import * as orders from '../services/order.service.js';
import * as discounts from '../services/discount.service.js';
import * as customers from '../services/customer.service.js';
import { getPublicSettings } from '../services/settings.service.js';
import { parse } from '../utils/validate.js';
import { HttpError, pageParams } from '../utils/helpers.js';
import { checkoutSchema, trackSchema, promoValidateSchema, newsletterSchema } from '../utils/schemas.js';

export const home = async () => ({ ...(await catalog.getHomeData()), settings: await getPublicSettings() });

export const categories = () => catalog.listPublicCategories();

export async function products(request) {
  const q = request.query;
  return catalog.listPublicProducts({
    search: q.search?.toString().trim().slice(0, 80) || undefined,
    category: q.category?.toString() || undefined,
    sort: q.sort?.toString(),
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

export const validatePromo = async (request) => {
  const { code, subtotal } = parse(promoValidateSchema, request.body);
  return discounts.validateCode(code, subtotal);
};

export async function checkout(request, reply) {
  const input = parse(checkoutSchema, request.body);
  const order = await orders.placeOrder(input);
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
