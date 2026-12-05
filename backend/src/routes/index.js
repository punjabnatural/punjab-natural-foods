import * as pub from '../controllers/public.controller.js';
import * as admin from '../controllers/admin.controller.js';
import * as auth from '../controllers/auth.controller.js';
import * as media from '../controllers/media.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';

// Tight limits on endpoints that are abuse targets.
const limit = (max, timeWindow = '1 minute') => ({ config: { rateLimit: { max, timeWindow } } });

export async function publicRoutes(app) {
  app.get('/home', pub.home);
  app.get('/banners', pub.banners);
  app.get('/campaigns', pub.campaigns);
  app.get('/categories', pub.categories);
  app.get('/reviews', pub.reviews);
  app.post('/reviews', limit(10), pub.submitReview);
  app.post('/contact', limit(5), pub.contact);
  app.get('/products', pub.products);
  app.get('/products/:slug', pub.productDetail);
  app.get('/sitemap-data', pub.sitemapSlugs);
  app.get('/settings', pub.settings);
  app.get('/orders/receipt', limit(20), pub.receipt);
  app.post('/promo/validate', limit(20), pub.validatePromo);
  app.post('/orders', limit(10), pub.checkout);
  app.post('/orders/track', limit(15), pub.track);
  app.post('/newsletter', limit(5), pub.newsletter);
}

export async function authRoutes(app) {
  app.post('/login', limit(8, '5 minutes'), auth.login);
  app.get('/me', { preHandler: authenticate }, auth.me);
  app.post('/change-password', { preHandler: authenticate, ...limit(5, '5 minutes') }, auth.updatePassword);
}

export async function adminRoutes(app) {
  app.addHook('preHandler', authenticate);
  const staff = requireRole('admin', 'manager');
  const adminOnly = requireRole('admin');
  app.addHook('preHandler', staff);

  app.get('/dashboard', admin.dashboard);
  app.get('/stats', admin.stats);
  app.get('/notifications', { preHandler: adminOnly }, admin.listOrderNotifications);
  app.patch('/notifications/read-all', { preHandler: adminOnly }, admin.markAllOrderNotificationsRead);
  app.patch('/notifications/:id/read', { preHandler: adminOnly }, admin.markOrderNotificationRead);

  app.get('/banners', admin.listBanners);
  app.post('/banners', admin.createBanner);
  app.put('/banners/order', admin.reorderBanners);
  app.put('/banners/:id', admin.updateBanner);
  app.patch('/banners/:id/active', admin.toggleBanner);
  app.delete('/banners/:id', { preHandler: adminOnly }, admin.deleteBanner);

  app.get('/reviews', admin.listReviews);
  app.patch('/reviews/:id/status', admin.updateReviewStatus);
  app.delete('/reviews/:id', { preHandler: adminOnly }, admin.deleteReview);
  app.get('/messages', admin.listMessages);
  app.get('/subscribers', admin.listSubscribers);

  app.get('/categories', admin.listCategories);
  app.post('/categories', admin.createCategory);
  app.put('/categories/:id', admin.updateCategory);
  app.delete('/categories/:id', { preHandler: adminOnly }, admin.deleteCategory);

  app.get('/products', admin.listProducts);
  app.get('/products/:id', admin.getProduct);
  app.post('/products', admin.createProduct);
  app.put('/products/:id', admin.updateProduct);
  app.patch('/products/:id/active', admin.toggleProduct);
  app.delete('/products/:id', { preHandler: adminOnly }, admin.deleteProduct);
  app.post('/uploads', admin.uploadImage);

  app.get('/inventory', admin.listInventory);
  app.post('/inventory/:id/adjust', admin.adjustStock);
  app.get('/inventory-history', admin.stockHistory);

  app.get('/orders', admin.listOrders);
  app.get('/orders/:id', admin.getOrder);
  app.patch('/orders/:id', admin.updateOrderTrackingNumber);
  app.patch('/orders/:id/status', admin.updateOrderStatus);

  app.get('/discounts', admin.listDiscounts);
  app.post('/discounts', admin.createDiscount);
  app.put('/discounts/:id', admin.updateDiscount);
  app.patch('/discounts/:id/active', admin.toggleDiscount);
  app.delete('/discounts/:id', { preHandler: adminOnly }, admin.deleteDiscount);

  app.get('/customers', admin.listCustomers);
  app.get('/customers/:id', admin.getCustomer);

  app.get('/reports/sales', admin.sales);
  app.get('/reports/best-sellers', admin.bestSellers);
  app.get('/reports/inventory', admin.inventoryReport);

  app.get('/settings', admin.getSettings);
  app.put('/settings', { preHandler: adminOnly }, admin.updateSettings);
}

export async function mediaRoutes(app) {
  app.get('/:id', media.getImage);
}
