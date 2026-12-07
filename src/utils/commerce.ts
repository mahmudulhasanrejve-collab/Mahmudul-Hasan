export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'Unpaid',
  'Paid',
  'Pending',
  'Failed',
  'Cancelled',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type PaymentMethod = 'cod' | 'bkash' | 'nagad';

export interface CartCalcItem {
  unitPrice: number;
  quantity: number;
}

export interface CouponInput {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
  isActive: boolean;
}

export interface CartTotalsInput {
  items: CartCalcItem[];
  district: string;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  freeDeliveryThreshold: number;
  coupon?: CouponInput | null;
}

export interface CartTotalsResult {
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  freeDeliveryRemaining: number;
  couponApplied: boolean;
  couponError?: string;
}

export function formatBDT(amount: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `৳${safe.toLocaleString('en-US')}`;
}

export function validateBangladeshPhone(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  let normalized = cleaned;
  if (normalized.startsWith('+880')) {
    normalized = '0' + normalized.slice(4);
  } else if (normalized.startsWith('880')) {
    normalized = '0' + normalized.slice(3);
  }
  const bdRegex = /^01[3-9]\d{8}$/;
  if (!bdRegex.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX).',
    };
  }
  return { valid: true, normalized };
}

export function calculateDeliveryCharge(
  subtotal: number,
  district: string,
  insideDhakaCharge: number,
  outsideDhakaCharge: number,
  freeDeliveryThreshold: number
): number {
  if (subtotal <= 0) return 0;
  if (freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold) {
    return 0;
  }
  const normalizedDistrict = district.trim().toLowerCase();
  if (!normalizedDistrict || normalizedDistrict === 'dhaka') {
    return Math.max(0, Math.round(insideDhakaCharge));
  }
  return Math.max(0, Math.round(outsideDhakaCharge));
}

export function calculateCartTotals(input: CartTotalsInput): CartTotalsResult {
  const subtotal = input.items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, Math.round(item.unitPrice));
    return sum + price * qty;
  }, 0);

  let discountAmount = 0;
  let couponApplied = false;
  let couponError: string | undefined;

  if (input.coupon) {
    if (!input.coupon.isActive) {
      couponError = 'This coupon code is no longer active.';
    } else if (subtotal < input.coupon.minOrderAmount) {
      couponError = `Minimum order of ${formatBDT(input.coupon.minOrderAmount)} required for this coupon.`;
    } else {
      if (input.coupon.discountType === 'percent') {
        discountAmount = Math.round((subtotal * input.coupon.discountValue) / 100);
        if (input.coupon.maxDiscount && input.coupon.maxDiscount > 0) {
          discountAmount = Math.min(discountAmount, input.coupon.maxDiscount);
        }
      } else {
        discountAmount = Math.round(input.coupon.discountValue);
      }
      discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
      couponApplied = discountAmount > 0;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = calculateDeliveryCharge(
    discountedSubtotal,
    input.district,
    input.insideDhakaCharge,
    input.outsideDhakaCharge,
    input.freeDeliveryThreshold
  );

  const totalAmount = Math.max(0, discountedSubtotal + deliveryCharge);
  const freeDeliveryRemaining =
    input.freeDeliveryThreshold > 0 && discountedSubtotal < input.freeDeliveryThreshold
      ? input.freeDeliveryThreshold - discountedSubtotal
      : 0;

  return {
    subtotal,
    deliveryCharge,
    discountAmount,
    totalAmount,
    freeDeliveryRemaining,
    couponApplied,
    couponError,
  };
}

export function generateOrderNumber(sequenceNumber: number, year = 2026): string {
  const safeSeq = Math.max(1, Math.floor(sequenceNumber));
  return `ZOR-${year}-${String(safeSeq).padStart(5, '0')}`;
}

export function isValidOrderStatus(status: string): status is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(status);
}

export function isValidPaymentStatus(status: string): status is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(status);
}
