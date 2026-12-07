export interface Category {
  id: number;
  name: string;
  nameBn: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

export interface ProductImage {
  id: number;
  productId: number;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  categoryId: number | null;
  name: string;
  nameBn: string;
  slug: string;
  description: string;
  descriptionBn: string;
  regularPrice: number;
  discountPrice: number | null;
  effectivePrice: number;
  size: string;
  ingredients: string;
  benefits: string;
  instructions: string;
  stock: number;
  sku: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemo: boolean;
  salesCount: number;
  categoryName: string;
  categoryNameBn?: string;
  categorySlug: string;
  images: ProductImage[];
  averageRating?: number;
  reviewCount?: number;
}

export interface Review {
  id: number;
  productId: number;
  reviewerName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  nameBn: string;
  size: string;
  unitPrice: number;
  regularPrice: number;
  image: string;
  stock: number;
  quantity: number;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  productId: number | null;
  productName: string;
  productSlug: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface PaymentRecord {
  id: number;
  orderId: number;
  provider: string;
  mode: string;
  transactionId: string | null;
  providerRef: string | null;
  amount: number;
  currency: string;
  status: string;
  rawMeta: string | null;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  district: string;
  upazila: string;
  deliveryAddress: string;
  instructions: string | null;
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  couponCode: string | null;
  paymentMethod: 'cod' | 'bkash' | 'nagad';
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  items?: OrderItemRecord[];
  payment?: PaymentRecord | null;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
}

export interface SavedAddress {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  district: string;
  upazila: string;
  addressLine: string;
  isDefault: boolean;
}

export interface PaymentCapabilities {
  bkashMode: 'live' | 'test';
  nagadMode: 'live' | 'test';
  bkashConfigured: boolean;
  nagadConfigured: boolean;
}

export interface StorefrontConfig {
  categories: Category[];
  settings: Record<string, string>;
  paymentCapabilities: PaymentCapabilities;
}
