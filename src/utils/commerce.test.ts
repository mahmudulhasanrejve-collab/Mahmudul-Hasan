import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  formatBDT,
  generateOrderNumber,
  validateBangladeshPhone,
} from './commerce';

test('formatBDT formats integer amounts with Taka sign', () => {
  assert.equal(formatBDT(1850), '৳1,850');
  assert.equal(formatBDT(-50), '৳0');
});

test('validateBangladeshPhone accepts standard and +880 formats and rejects invalid numbers', () => {
  const valid1 = validateBangladeshPhone('01712345678');
  assert.equal(valid1.valid, true);
  assert.equal(valid1.normalized, '01712345678');

  const valid2 = validateBangladeshPhone('+880 1812-345678');
  assert.equal(valid2.valid, true);
  assert.equal(valid2.normalized, '01812345678');

  const invalid1 = validateBangladeshPhone('01212345678');
  assert.equal(invalid1.valid, false);

  const invalid2 = validateBangladeshPhone('12345');
  assert.equal(invalid2.valid, false);
});

test('calculateCartTotals computes inside/outside Dhaka delivery, free threshold, and coupon caps', () => {
  const inside = calculateCartTotals({
    items: [{ unitPrice: 1200, quantity: 1 }],
    district: 'Dhaka',
    insideDhakaCharge: 80,
    outsideDhakaCharge: 150,
    freeDeliveryThreshold: 3000,
    coupon: null,
  });
  assert.equal(inside.subtotal, 1200);
  assert.equal(inside.deliveryCharge, 80);
  assert.equal(inside.totalAmount, 1280);
  assert.equal(inside.freeDeliveryRemaining, 1800);

  const outsideWithCoupon = calculateCartTotals({
    items: [{ unitPrice: 1500, quantity: 2 }],
    district: 'Chattogram',
    insideDhakaCharge: 80,
    outsideDhakaCharge: 150,
    freeDeliveryThreshold: 3000,
    coupon: {
      code: 'ZORA10',
      discountType: 'percent',
      discountValue: 10,
      minOrderAmount: 1000,
      maxDiscount: 250,
      isActive: true,
    },
  });
  assert.equal(outsideWithCoupon.subtotal, 3000);
  assert.equal(outsideWithCoupon.discountAmount, 250);
  assert.equal(outsideWithCoupon.deliveryCharge, 150);
  assert.equal(outsideWithCoupon.totalAmount, 2900);
  assert.equal(outsideWithCoupon.couponApplied, true);

  const freeShipping = calculateCartTotals({
    items: [{ unitPrice: 3500, quantity: 1 }],
    district: 'Sylhet',
    insideDhakaCharge: 80,
    outsideDhakaCharge: 150,
    freeDeliveryThreshold: 3000,
    coupon: null,
  });
  assert.equal(freeShipping.deliveryCharge, 0);
  assert.equal(freeShipping.totalAmount, 3500);
});

test('generateOrderNumber formats padded ZOR sequence', () => {
  assert.equal(generateOrderNumber(1, 2026), 'ZOR-2026-00001');
  assert.equal(generateOrderNumber(42, 2026), 'ZOR-2026-00042');
});
