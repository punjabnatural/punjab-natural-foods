import * as catalog from '../services/catalog.service.js';
import * as inventory from '../services/inventory.service.js';
import * as orders from '../services/order.service.js';
import * as discounts from '../services/discount.service.js';
import * as customers from '../services/customer.service.js';
import * as reports from '../services/report.service.js';
import * as settings from '../services/settings.service.js';
import * as content from '../services/content.service.js';
import * as notifications from '../services/notification.service.js';
import { parse } from '../utils/validate.js';
import { HttpError, pageParams } from '../utils/helpers.js';
import { config } from '../config.js';
import { storeImage, uploadDir } from '../services/image-storage.service.js';
import {
  categorySchema, productSchema, activeSchema, stockSchema, orderStatusSchema,
  orderTrackingSchema, discountSchema, settingsSchema, bannerSchema, bannerOrderSchema, reviewStatusSchema, idParam,
} from '../utils/schemas.js';

export { uploadDir };

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const id = (request) => parse(idParam, request.params).id;
const me = (request) => request.authUser.id;

/* dashboard & reports */
export const dashboard = () => reports.dashboardStats();
export const sales = (r) => reports.salesReport({ period: r.query.period, from: r.query.from, to: r.query.to });
export const bestSellers = (r) => reports.bestSellers({ from: r.query.from, to: r.query.to });
export const inventoryReport = () => reports.inventoryReport();
export const stats = () => reports.dashboardStats();
export const listOrderNotifications = (r) => notifications.listOrderNotifications(me(r));
export const markOrderNotificationRead = (r) => notifications.markOrderNotificationRead(id(r), me(r));
export const markAllOrderNotificationsRead = (r) => notifications.markAllOrderNotificationsRead(me(r));

/* storefront content */
export const listBanners = () => content.listAdminBanners();
export const createBanner = async (r, reply) => { reply.code(201); return content.createBanner(parse(bannerSchema, r.body)); };
export const updateBanner = (r) => content.updateBanner(id(r), parse(bannerSchema, r.body));
export const toggleBanner = async (r) => { await content.setBannerActive(id(r), parse(activeSchema, r.body).isActive); return { ok: true }; };
export const reorderBanners = (r) => {
  const { placement, ids } = parse(bannerOrderSchema, r.body);
  return content.reorderBanners(placement, ids);
};
export const deleteBanner = async (r, reply) => { await content.deleteBanner(id(r)); reply.code(204); };
export const listReviews = (r) => content.listAdminReviews({
  status: ['pending', 'approved', 'rejected'].includes(r.query.status) ? r.query.status : undefined,
  ...pageParams(r.query, 20),
});
export const updateReviewStatus = (r) => content.updateReviewStatus(id(r), parse(reviewStatusSchema, r.body).status);
export const deleteReview = async (r, reply) => { await content.deleteReview(id(r)); reply.code(204); };
export const listMessages = (r) => content.listContactMessages(pageParams(r.query, 20));
export const listSubscribers = (r) => content.listNewsletterSubscribers(pageParams(r.query, 20));

/* categories */
export const listCategories = () => catalog.listAdminCategories();
export const createCategory = async (r, reply) => { reply.code(201); return catalog.createCategory(parse(categorySchema, r.body)); };
export const updateCategory = (r) => catalog.updateCategory(id(r), parse(categorySchema, r.body));
export const deleteCategory = async (r, reply) => { await catalog.deleteCategory(id(r)); reply.code(204); };

/* products */
export const listProducts = (r) => catalog.listAdminProducts({
  search: r.query.search?.toString().slice(0, 80), category: r.query.category, status: r.query.status, ...pageParams(r.query, 15),
});
export const getProduct = (r) => catalog.getAdminProduct(id(r));
export const createProduct = async (r, reply) => { reply.code(201); return catalog.createProduct(parse(productSchema, r.body), me(r)); };
export const updateProduct = (r) => catalog.updateProduct(id(r), parse(productSchema, r.body), me(r));
export const toggleProduct = async (r) => { await catalog.setProductActive(id(r), parse(activeSchema, r.body).isActive); return { ok: true }; };
export const deleteProduct = async (r, reply) => { await catalog.deleteProduct(id(r)); reply.code(204); };

/** Image upload: type and size are checked before storing the image in PostgreSQL. */
export async function uploadImage(request, reply) {
  const file = await request.file();
  if (!file) throw new HttpError(400, 'No file uploaded');
  if (!IMAGE_TYPES.has(file.mimetype)) throw new HttpError(400, 'Only JPEG, PNG or WebP images are allowed');
  const url = await storeImage(file);
  reply.code(201);
  return { url };
}

/* inventory */
export const listInventory = (r) => inventory.listInventory({ filter: r.query.filter, search: r.query.search?.toString().slice(0, 80), ...pageParams(r.query, 20) });
export const adjustStock = (r) => inventory.adjustStock(id(r), parse(stockSchema, r.body), me(r));
export const stockHistory = (r) => inventory.listHistory({ variantId: r.query.variantId ? Number(r.query.variantId) : undefined, ...pageParams(r.query, 20) });

/* orders */
export const listOrders = (r) => {
  const status = orders.ORDER_STATUSES.includes(r.query.status) ? r.query.status : undefined;
  return orders.listOrders({ status, search: r.query.search?.toString().slice(0, 80), from: r.query.from, to: r.query.to, ...pageParams(r.query, 15) });
};
export const getOrder = (r) => orders.getOrderById(id(r));
export const updateOrderStatus = (r) => orders.updateOrderStatus(id(r), parse(orderStatusSchema, r.body).status, me(r));
export const updateOrderTrackingNumber = (r) => orders.updateOrderTrackingNumber(id(r), parse(orderTrackingSchema, r.body).trackingNumber);

/* discounts */
export const listDiscounts = () => discounts.listCodes();
export const createDiscount = async (r, reply) => { reply.code(201); return discounts.createCode(parse(discountSchema, r.body)); };
export const updateDiscount = (r) => discounts.updateCode(id(r), parse(discountSchema, r.body));
export const toggleDiscount = async (r) => { await discounts.setCodeActive(id(r), parse(activeSchema, r.body).isActive); return { ok: true }; };
export const deleteDiscount = async (r, reply) => { await discounts.deleteCode(id(r)); reply.code(204); };

/* customers */
export const listCustomers = (r) => customers.listCustomers({ search: r.query.search?.toString().slice(0, 80), ...pageParams(r.query, 15) });
export const getCustomer = (r) => customers.getCustomer(id(r));

/* settings */
export const getSettings = () => settings.getPublicSettings();
export const updateSettings = (r) => settings.updateSettings(parse(settingsSchema, r.body));

export { config };
