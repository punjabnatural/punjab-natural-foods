import test from 'node:test';
import assert from 'node:assert/strict';
import { orderTrackingSchema, productSchema, settingsSchema } from '../src/utils/schemas.js';

test('shipping settings accept an origin city', () => {
  assert.equal(settingsSchema.parse({ companyCity: 'Lahore' }).companyCity, 'Lahore');
});

test('product shipping weight is optional and accepts kilograms', () => {
  const product = productSchema.parse({
    categoryId: 1,
    name: 'Test Honey',
    weightKg: 0.75,
    variants: [{ label: '250g Jar', weightGrams: 250, sku: 'TEST-HONEY-250', price: 1000 }],
  });
  assert.equal(product.weightKg, 0.75);
});

test('order tracking number is trimmed and can be cleared', () => {
  assert.equal(orderTrackingSchema.parse({ trackingNumber: '  PX123456  ' }).trackingNumber, 'PX123456');
  assert.equal(orderTrackingSchema.parse({ trackingNumber: '' }).trackingNumber, null);
  assert.throws(() => orderTrackingSchema.parse({ trackingNumber: 'x'.repeat(101) }));
  assert.throws(() => orderTrackingSchema.parse({ trackingNumber: 'tracking-رقم' }));
});
