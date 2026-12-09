import { z } from 'zod';

const trimmed = (min, max) => z.string().trim().min(min).max(max);
const optionalText = (max) => z.string().trim().max(max).optional().or(z.literal('').transform(() => undefined));

export const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10, 'must be at least 10 characters').max(200)
    .regex(/[A-Za-z]/, 'must contain a letter').regex(/\d/, 'must contain a number'),
});

export const checkoutSchema = z.object({
  fullName: trimmed(2, 120),
  phone: z.string().trim().regex(/^\+?[\d\s\-()]{7,20}$/, 'enter a valid phone number'),
  email: z.string().trim().email().max(200).optional().or(z.literal('').transform(() => undefined)),
  address: trimmed(8, 500),
  city: trimmed(2, 100),
  instructions: optionalText(500),
  discountCode: optionalText(40),
  items: z.array(z.object({
    variantId: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().min(1).max(50),
  })).min(1, 'your cart is empty').max(50),
});

export const idempotencyKeySchema = z.string().trim().min(1).max(128)
  .regex(/^[A-Za-z0-9._:-]+$/, 'contains unsupported characters');

export const trackSchema = z.object({
  orderNumber: trimmed(3, 30),
  phone: z.string().trim().min(7).max(20),
});

export const promoValidateSchema = z.object({
  code: trimmed(1, 40),
  subtotal: z.coerce.number().min(0),
});

export const newsletterSchema = z.object({ email: z.string().trim().email().max(200) });
export const reviewSchema = z.object({
  name: trimmed(2, 120),
  email: z.string().trim().email().max(200),
  productSlug: z.string().trim().min(1).max(160).optional(),
  productBought: optionalText(160),
  rating: z.coerce.number().int().min(1).max(5),
  body: trimmed(5, 2000),
});
export const contactMessageSchema = z.object({
  name: trimmed(2, 120),
  email: z.string().trim().email().max(200),
  message: trimmed(10, 3000),
});

export const bannerSchema = z.object({
  placement: z.enum(['hero', 'campaign']),
  eyebrow: optionalText(120),
  headline: trimmed(2, 180),
  subtext: optionalText(600),
  buttonText: trimmed(1, 80),
  buttonLink: trimmed(1, 300).refine((value) => value.startsWith('/') && !value.startsWith('//'), 'must be an internal path'),
  imageUrl: trimmed(1, 500),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
});

export const bannerOrderSchema = z.object({
  placement: z.enum(['hero', 'campaign']),
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100).refine((ids) => new Set(ids).size === ids.length, 'ids must be unique'),
});

export const reviewStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
});

export const categorySchema = z.object({
  name: trimmed(2, 80),
  description: optionalText(500),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

const variantSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  label: trimmed(1, 60),
  weightGrams: z.coerce.number().int().positive(),
  sku: trimmed(2, 60).transform((s) => s.toUpperCase()),
  price: z.coerce.number().min(0),
  discountPrice: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.number().min(0).optional()),
  isActive: z.boolean().optional(),
  quantity: z.coerce.number().int().min(0).optional(),
}).refine((v) => v.discountPrice === undefined || v.discountPrice <= v.price, {
  message: 'discount price cannot be higher than the price', path: ['discountPrice'],
});

const productSlug = z.string().trim().max(160).optional()
  .or(z.literal('').transform(() => undefined))
  .refine((value) => value === undefined || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), 'use lowercase letters, numbers and hyphens');

export const productSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: trimmed(2, 160),
  weightKg: z.preprocess((value) => (value === '' || value === null ? undefined : value), z.coerce.number().positive().max(1000).optional()),
  slug: productSlug,
  shortDescription: optionalText(300),
  description: optionalText(5000),
  images: z.array(z.string().trim().max(500)).max(10).optional(),
  specifications: z.record(z.string().max(80), z.string().max(300)).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  saleEndsAt: z.preprocess((v) => (v === '' || v === null ? null : v), z.string().datetime({ offset: true }).nullable().optional()),
  variants: z.array(variantSchema).min(1, 'add at least one variant').max(12),
}).refine((p) => new Set(p.variants.map((v) => v.sku)).size === p.variants.length, {
  message: 'variant SKUs must be unique', path: ['variants'],
});

export const activeSchema = z.object({ isActive: z.boolean() });

export const stockSchema = z.object({
  mode: z.enum(['increase', 'decrease', 'set']),
  quantity: z.coerce.number().int().min(0).max(1_000_000),
  note: optionalText(200),
  lowStockThreshold: z.coerce.number().int().min(0).max(100000).optional(),
}).refine((s) => s.mode === 'set' || s.quantity > 0, { message: 'must be greater than 0', path: ['quantity'] });

export const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
});

export const orderTrackingSchema = z.object({
  trackingNumber: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? null : value),
    z.string().trim().max(100).regex(/^[\x20-\x7E]*$/, 'use printable ASCII characters').nullable()
  ),
});

const date = z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional());

export const discountSchema = z.object({
  code: trimmed(3, 40).regex(/^[A-Za-z0-9_-]+$/, 'letters, numbers, - and _ only'),
  type: z.enum(['percentage', 'fixed']),
  value: z.coerce.number().positive(),
  minOrder: z.coerce.number().min(0).optional(),
  startsAt: date,
  expiresAt: date,
  usageLimit: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.number().int().positive().optional()),
  isActive: z.boolean().optional(),
}).refine((d) => d.type !== 'percentage' || d.value <= 100, { message: 'percentage cannot exceed 100', path: ['value'] })
  .refine((d) => !d.startsAt || !d.expiresAt || new Date(d.startsAt) < new Date(d.expiresAt), { message: 'must be after the start date', path: ['expiresAt'] });

export const settingsSchema = z.object({
  storeName: trimmed(1, 80).optional(),
  currency: trimmed(1, 8).optional(),
  shippingFee: z.coerce.number().min(0).optional(),
  freeShippingThreshold: z.coerce.number().min(0).optional(),
  contactPhone: trimmed(3, 40).optional(),
  contactEmail: z.string().trim().email().optional(),
  announcementText: trimmed(1, 200).optional(),
  storeVisitors: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  peopleReached: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  happyCustomers: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  fiveStarRating: z.coerce.number().min(0).max(5).optional(),
  whatsappNumber: optionalText(40),
  aboutText: optionalText(3000),
  companyPhone: z.string().trim().max(40).optional(),
  companyEmail: z.string().trim().email().or(z.literal('')).optional(),
  companyAddress: z.string().trim().max(500).optional(),
  companyCity: z.string().trim().max(100).optional(),
  companyWebsite: z.string().trim().refine((value) => !value || /^https?:\/\//i.test(value), 'must be an HTTP or HTTPS URL').optional(),
});

export const idParam = z.object({ id: z.coerce.number().int().positive() });
