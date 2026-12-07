import crypto from 'crypto';
import path from 'path';
import dotenv from 'dotenv';
import express from 'express';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  addresses,
  categories,
  contactMessages,
  coupons,
  newsletterSubscribers,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  reviews,
  users,
  websiteSettings,
  wishlists,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  type AuthRequest,
  getAdminSetupState,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signSessionToken,
  verifyAdminPasscode,
  verifyPassword,
} from './src/server/auth.ts';
import {
  getPaymentCapabilities,
  initiateBkashGateway,
  initiateNagadGateway,
  verifyBkashGateway,
  verifyNagadGateway,
} from './src/server/payments.ts';
import {
  calculateCartTotals,
  generateOrderNumber,
  isValidOrderStatus,
  isValidPaymentStatus,
  validateBangladeshPhone,
} from './src/utils/commerce.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await db.select().from(websiteSettings);
  const map: Record<string, string> = {};
  for (const row of rows) {
    if (row.key !== 'adminBootstrapHash') {
      map[row.key] = row.value;
    }
  }
  return map;
}

function toNumberSetting(map: Record<string, string>, key: string, fallback: number): number {
  const parsed = Number(map[key]);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public Storefront Bootstrap (categories, settings, payment capabilities)
app.get('/api/storefront/config', async (_req, res) => {
  try {
    await ensureSeeded();
    const [cats, settings] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
      getSettingsMap(),
    ]);
    res.json({
      categories: cats,
      settings,
      paymentCapabilities: getPaymentCapabilities(),
    });
  } catch (error) {
    console.error('Failed to load storefront config:', error);
    res.status(500).json({ error: 'Unable to load storefront configuration.' });
  }
});

// Public Products Catalog
app.get('/api/products', async (req, res) => {
  try {
    await ensureSeeded();
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const inStockOnly = req.query.inStock === 'true';

    const [allCategories, allProducts, allImages, allReviews] = await Promise.all([
      db.select().from(categories),
      db.select().from(products),
      db.select().from(productImages).orderBy(asc(productImages.sortOrder), asc(productImages.id)),
      db.select().from(reviews).where(eq(reviews.isApproved, true)),
    ]);

    const catById = new Map(allCategories.map((c) => [c.id, c]));
    const imagesByProduct = new Map<number, typeof allImages>();
    for (const img of allImages) {
      const arr = imagesByProduct.get(img.productId) || [];
      arr.push(img);
      imagesByProduct.set(img.productId, arr);
    }

    const ratingsByProduct = new Map<number, { total: number; count: number }>();
    for (const rev of allReviews) {
      const cur = ratingsByProduct.get(rev.productId) || { total: 0, count: 0 };
      cur.total += rev.rating;
      cur.count += 1;
      ratingsByProduct.set(rev.productId, cur);
    }

    let enriched = allProducts.map((p) => {
      const cat = p.categoryId ? catById.get(p.categoryId) : undefined;
      const effectivePrice = p.discountPrice ?? p.regularPrice;
      const ratingStats = ratingsByProduct.get(p.id) || { total: 0, count: 0 };
      return {
        ...p,
        effectivePrice,
        categoryName: cat?.name || 'Skincare',
        categoryNameBn: cat?.nameBn || 'স্কিনকেয়ার',
        categorySlug: cat?.slug || 'skincare',
        images: imagesByProduct.get(p.id) || [],
        averageRating:
          ratingStats.count > 0 ? Number((ratingStats.total / ratingStats.count).toFixed(1)) : 5.0,
        reviewCount: ratingStats.count,
      };
    });

    if (categorySlug && categorySlug !== 'all') {
      enriched = enriched.filter((p) => p.categorySlug === categorySlug);
    }

    if (search) {
      const q = search.toLowerCase();
      enriched = enriched.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    if (minPrice !== null && Number.isFinite(minPrice)) {
      enriched = enriched.filter((p) => p.effectivePrice >= minPrice);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      enriched = enriched.filter((p) => p.effectivePrice <= maxPrice);
    }
    if (inStockOnly) {
      enriched = enriched.filter((p) => p.stock > 0);
    }

    if (sort === 'price-asc') {
      enriched.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sort === 'price-desc') {
      enriched.sort((a, b) => b.effectivePrice - a.effectivePrice);
    } else if (sort === 'popular') {
      enriched.sort((a, b) => b.salesCount - a.salesCount);
    } else if (sort === 'newest') {
      enriched.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || b.id - a.id);
    } else {
      enriched.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.salesCount - a.salesCount);
    }

    res.json({ products: enriched });
  } catch (error) {
    console.error('Failed to fetch products:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// Public Product Detail by slug
app.get('/api/products/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '').trim();
    const found = await db.select().from(products).where(eq(products.slug, slug));
    if (found.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = found[0];
    const [imgs, catRows, revs, relatedRows] = await Promise.all([
      db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(asc(productImages.sortOrder)),
      product.categoryId
        ? db.select().from(categories).where(eq(categories.id, product.categoryId))
        : Promise.resolve([]),
      db
        .select()
        .from(reviews)
        .where(and(eq(reviews.productId, product.id), eq(reviews.isApproved, true)))
        .orderBy(desc(reviews.createdAt)),
      db.select().from(products).limit(8),
    ]);

    const relatedIds = relatedRows.filter((r) => r.id !== product.id).slice(0, 4);
    const relImgs =
      relatedIds.length > 0
        ? await db
            .select()
            .from(productImages)
            .where(
              inArray(
                productImages.productId,
                relatedIds.map((r) => r.id)
              )
            )
        : [];

    const related = relatedIds.map((r) => ({
      ...r,
      effectivePrice: r.discountPrice ?? r.regularPrice,
      images: relImgs.filter((i) => i.productId === r.id),
    }));

    res.json({
      product: {
        ...product,
        effectivePrice: product.discountPrice ?? product.regularPrice,
        categoryName: catRows[0]?.name || 'Skincare',
        categorySlug: catRows[0]?.slug || 'skincare',
        images: imgs,
      },
      reviews: revs,
      related,
    });
  } catch (error) {
    console.error('Failed to load product detail:', error);
    res.status(500).json({ error: 'Failed to load product details.' });
  }
});

// Submit product review
app.post('/api/products/:slug/reviews', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const { reviewerName, rating, comment } = req.body as {
      reviewerName?: string;
      rating?: number;
      comment?: string;
    };

    const found = await db.select().from(products).where(eq(products.slug, slug));
    if (found.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const cleanName = (reviewerName || req.authUser?.fullName || '').trim();
    const cleanComment = (comment || '').trim();
    const numericRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    if (!cleanName || cleanComment.length < 4) {
      return res.status(400).json({ error: 'Please provide your name and a brief review.' });
    }

    const [created] = await db
      .insert(reviews)
      .values({
        productId: found[0].id,
        userId: req.authUser && req.authUser.id > 0 ? req.authUser.id : null,
        reviewerName: cleanName.slice(0, 80),
        rating: numericRating,
        comment: cleanComment.slice(0, 600),
        isApproved: true,
      })
      .returning();

    res.status(201).json({ review: created });
  } catch (error) {
    console.error('Failed to submit review:', error);
    res.status(500).json({ error: 'Could not save review.' });
  }
});

// Validate coupon server-side
app.post('/api/coupons/validate', async (req, res) => {
  try {
    await ensureSeeded();
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanCode) {
      return res.status(400).json({ error: 'Please enter a coupon code.' });
    }
    const found = await db.select().from(coupons).where(eq(coupons.code, cleanCode));
    if (found.length === 0) {
      return res.status(404).json({ error: 'Coupon code not found.' });
    }
    const c = found[0];
    if (!c.isActive) {
      return res.status(400).json({ error: 'This coupon code is inactive.' });
    }
    if (c.expiresAt && new Date(c.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'This coupon code has expired.' });
    }
    const orderSub = Math.max(0, Number(subtotal) || 0);
    if (orderSub < c.minOrderAmount) {
      return res.status(400).json({
        error: `Minimum order of ৳${c.minOrderAmount.toLocaleString('en-US')} required for ${c.code}.`,
      });
    }
    res.json({
      coupon: {
        code: c.code,
        discountType: c.discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        maxDiscount: c.maxDiscount,
        isActive: c.isActive,
      },
    });
  } catch (error) {
    console.error('Coupon validation error:', error);
    res.status(500).json({ error: 'Unable to validate coupon.' });
  }
});

// Newsletter Subscription
app.post('/api/newsletter', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    await db.insert(newsletterSubscribers).values({ email }).onConflictDoNothing();
    res.status(201).json({ message: 'Subscribed to ZORAVELLE private journal.' });
  } catch (error) {
    console.error('Newsletter subscription failed:', error);
    res.status(500).json({ error: 'Subscription failed.' });
  }
});

// Contact Message
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    const [saved] = await db
      .insert(contactMessages)
      .values({
        name: name.trim().slice(0, 100),
        email: email.trim().slice(0, 120),
        phone: (phone || '').trim().slice(0, 30),
        subject: (subject || 'General Inquiry').trim().slice(0, 140),
        message: message.trim().slice(0, 1500),
      })
      .returning();
    res.status(201).json({ id: saved.id, message: 'Message received by ZORAVELLE Concierge.' });
  } catch (error) {
    console.error('Contact form failed:', error);
    res.status(500).json({ error: 'Unable to submit inquiry.' });
  }
});

// Create Order (COD, bKash, or Nagad) with strict server-side price & stock validation
app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const {
      customerName,
      customerPhone,
      customerEmail,
      district,
      upazila,
      deliveryAddress,
      instructions,
      paymentMethod,
      couponCode,
      items,
    } = req.body as {
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      district?: string;
      upazila?: string;
      deliveryAddress?: string;
      instructions?: string;
      paymentMethod?: 'cod' | 'bkash' | 'nagad';
      couponCode?: string;
      items?: Array<{ productId: number; quantity: number }>;
    };

    if (!customerName?.trim() || !district?.trim() || !upazila?.trim() || !deliveryAddress?.trim()) {
      return res.status(400).json({ error: 'Please complete all required delivery details.' });
    }

    const phoneValidation = validateBangladeshPhone(customerPhone || '');
    if (!phoneValidation.valid) {
      return res.status(400).json({ error: phoneValidation.error });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your shopping bag is empty.' });
    }

    const method = paymentMethod === 'bkash' || paymentMethod === 'nagad' ? paymentMethod : 'cod';
    const settings = await getSettingsMap();
    const codEnabled = settings.codEnabled !== 'false';
    if (method === 'cod' && !codEnabled) {
      return res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
    }

    const productIds = items.map((i) => Number(i.productId)).filter((id) => Number.isInteger(id) && id > 0);
    if (productIds.length === 0) {
      return res.status(400).json({ error: 'Invalid cart items.' });
    }

    const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));
    const dbImages = await db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder));

    const prodMap = new Map(dbProducts.map((p) => [p.id, p]));
    const imgMap = new Map<number, string>();
    for (const img of dbImages) {
      if (!imgMap.has(img.productId)) imgMap.set(img.productId, img.url);
    }

    const validatedLines: Array<{
      productId: number;
      productName: string;
      productSlug: string;
      productImage: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    for (const reqItem of items) {
      const p = prodMap.get(Number(reqItem.productId));
      const qty = Math.floor(Number(reqItem.quantity));
      if (!p || !Number.isFinite(qty) || qty < 1) {
        return res.status(400).json({ error: 'One or more products in your bag are invalid.' });
      }
      if (p.stock < qty) {
        return res.status(409).json({
          error: `Only ${p.stock} unit(s) of ${p.name} remain in stock.`,
        });
      }
      const unitPrice = p.discountPrice ?? p.regularPrice;
      validatedLines.push({
        productId: p.id,
        productName: p.name,
        productSlug: p.slug,
        productImage: imgMap.get(p.id) || '/src/assets/images/product_serum_dropper_1796650960135.jpg',
        unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
      });
    }

    let couponInput = null;
    let appliedCouponId: number | null = null;
    if (couponCode?.trim()) {
      const cRows = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, couponCode.trim().toUpperCase()));
      if (cRows.length > 0 && cRows[0].isActive) {
        const c = cRows[0];
        if (!c.expiresAt || new Date(c.expiresAt) >= new Date()) {
          couponInput = {
            code: c.code,
            discountType: (c.discountType === 'fixed' ? 'fixed' : 'percent') as 'percent' | 'fixed',
            discountValue: c.discountValue,
            minOrderAmount: c.minOrderAmount,
            maxDiscount: c.maxDiscount,
            isActive: c.isActive,
          };
          appliedCouponId = c.id;
        }
      }
    }

    const insideCharge = toNumberSetting(settings, 'insideDhakaDeliveryCharge', 80);
    const outsideCharge = toNumberSetting(settings, 'outsideDhakaDeliveryCharge', 150);
    const freeThreshold = toNumberSetting(settings, 'freeDeliveryThreshold', 3500);
    const minOrderAmount = toNumberSetting(settings, 'minOrderAmount', 500);

    const totals = calculateCartTotals({
      items: validatedLines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity })),
      district: district.trim(),
      insideDhakaCharge: insideCharge,
      outsideDhakaCharge: outsideCharge,
      freeDeliveryThreshold: freeThreshold,
      coupon: couponInput,
    });

    if (totals.subtotal < minOrderAmount) {
      return res.status(400).json({
        error: `Minimum order amount is ৳${minOrderAmount.toLocaleString('en-US')}.`,
      });
    }

    const createdOrder = await db.transaction(async (tx) => {
      const seqResult = await tx.select({ maxId: sql<number>`COALESCE(MAX(${orders.id}), 0)` }).from(orders);
      const nextNum = Number(seqResult[0]?.maxId ?? 0) + 1;
      const orderNumber = generateOrderNumber(nextNum, new Date().getFullYear());

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.authUser && req.authUser.id > 0 ? req.authUser.id : null,
          customerName: customerName.trim().slice(0, 120),
          customerPhone: phoneValidation.normalized,
          customerEmail: (customerEmail || '').trim().slice(0, 120),
          district: district.trim(),
          upazila: upazila.trim(),
          deliveryAddress: deliveryAddress.trim().slice(0, 300),
          instructions: (instructions || '').trim().slice(0, 300),
          subtotal: totals.subtotal,
          deliveryCharge: totals.deliveryCharge,
          discountAmount: totals.discountAmount,
          totalAmount: totals.totalAmount,
          couponCode: totals.couponApplied && couponInput ? couponInput.code : '',
          paymentMethod: method,
          paymentStatus: method === 'cod' ? 'Unpaid' : 'Pending',
          orderStatus: 'Pending',
        })
        .returning();

      await tx.insert(orderItems).values(
        validatedLines.map((line) => ({
          orderId: order.id,
          ...line,
        }))
      );

      for (const line of validatedLines) {
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${line.quantity}`,
            salesCount: sql`${products.salesCount} + ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(products.id, line.productId));
      }

      if (totals.couponApplied && appliedCouponId) {
        await tx
          .update(coupons)
          .set({ usageCount: sql`${coupons.usageCount} + 1` })
          .where(eq(coupons.id, appliedCouponId));
      }

      await tx.insert(payments).values({
        orderId: order.id,
        provider: method,
        mode: method === 'cod' ? 'live' : getPaymentCapabilities()[method === 'bkash' ? 'bkashMode' : 'nagadMode'],
        transactionId: '',
        providerRef: order.orderNumber,
        amount: order.totalAmount,
        currency: 'BDT',
        status: method === 'cod' ? 'unpaid' : 'initiated',
        rawMeta: method === 'cod' ? 'Cash on Delivery selected' : 'Awaiting gateway verification',
      });

      return order;
    });

    res.status(201).json({
      order: createdOrder,
      items: validatedLines,
      paymentCapabilities: getPaymentCapabilities(),
    });
  } catch (error) {
    console.error('Order creation failed:', error);
    res.status(500).json({ error: 'Unable to create order. Please try again.' });
  }
});

// bKash Payment Initiation (server-side)
app.post('/api/payments/bkash/initiate', async (req, res) => {
  try {
    const orderNumber = String(req.body?.orderNumber || '').trim();
    const orderRows = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (orderRows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = orderRows[0];
    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({ error: 'Order is already paid.' });
    }

    const baseUrl = process.env.APP_URL || 'http://localhost:3000';
    const result = await initiateBkashGateway({
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      callbackUrl: `${baseUrl}/order-confirmation/${order.orderNumber}`,
    });

    await db
      .update(payments)
      .set({
        mode: result.mode,
        providerRef: result.paymentId,
        status: 'initiated',
        updatedAt: new Date(),
      })
      .where(eq(payments.orderId, order.id));

    res.json({
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      ...result,
    });
  } catch (error) {
    console.error('bKash initiate failed:', error);
    res.status(500).json({ error: 'Unable to initiate bKash payment.' });
  }
});

// bKash Payment Verification / Failure / Cancellation
app.post('/api/payments/bkash/verify', async (req, res) => {
  try {
    const { orderNumber, paymentId, outcome } = req.body as {
      orderNumber?: string;
      paymentId?: string;
      outcome?: 'verify' | 'fail' | 'cancel';
    };
    const orderRows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, String(orderNumber || '').trim()));
    if (orderRows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = orderRows[0];

    if (outcome === 'fail' || outcome === 'cancel') {
      const nextPayStatus = outcome === 'cancel' ? 'Cancelled' : 'Failed';
      const nextGatewayStatus = outcome === 'cancel' ? 'cancelled' : 'failed';
      await db
        .update(orders)
        .set({ paymentStatus: nextPayStatus, updatedAt: new Date() })
        .where(eq(orders.id, order.id));
      await db
        .update(payments)
        .set({
          status: nextGatewayStatus,
          rawMeta: `Customer ${nextGatewayStatus} bKash payment`,
          updatedAt: new Date(),
        })
        .where(eq(payments.orderId, order.id));

      return res.json({
        verified: false,
        paymentStatus: nextPayStatus,
        orderNumber: order.orderNumber,
      });
    }

    const verification = await verifyBkashGateway(paymentId || order.orderNumber);
    if (verification.verified) {
      await db
        .update(orders)
        .set({
          paymentStatus: 'Paid',
          orderStatus: order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));
      await db
        .update(payments)
        .set({
          status: 'verified',
          transactionId: verification.transactionId,
          rawMeta: verification.rawMeta,
          updatedAt: new Date(),
        })
        .where(eq(payments.orderId, order.id));

      return res.json({
        verified: true,
        paymentStatus: 'Paid',
        transactionId: verification.transactionId,
        orderNumber: order.orderNumber,
      });
    }

    await db
      .update(orders)
      .set({ paymentStatus: 'Failed', updatedAt: new Date() })
      .where(eq(orders.id, order.id));
    await db
      .update(payments)
      .set({ status: 'failed', rawMeta: verification.rawMeta, updatedAt: new Date() })
      .where(eq(payments.orderId, order.id));

    return res.status(400).json({
      verified: false,
      paymentStatus: 'Failed',
      error: 'bKash payment verification failed.',
    });
  } catch (error) {
    console.error('bKash verification error:', error);
    res.status(500).json({ error: 'bKash verification error.' });
  }
});

// Nagad Payment Initiation
app.post('/api/payments/nagad/initiate', async (req, res) => {
  try {
    const orderNumber = String(req.body?.orderNumber || '').trim();
    const orderRows = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (orderRows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = orderRows[0];
    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({ error: 'Order is already paid.' });
    }

    const result = await initiateNagadGateway({
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
    });

    await db
      .update(payments)
      .set({
        mode: result.mode,
        providerRef: result.paymentRefId,
        status: 'initiated',
        updatedAt: new Date(),
      })
      .where(eq(payments.orderId, order.id));

    res.json({
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      ...result,
    });
  } catch (error) {
    console.error('Nagad initiate failed:', error);
    res.status(500).json({ error: 'Unable to initiate Nagad payment.' });
  }
});

// Nagad Payment Verification / Failure / Cancellation
app.post('/api/payments/nagad/verify', async (req, res) => {
  try {
    const { orderNumber, paymentRefId, outcome } = req.body as {
      orderNumber?: string;
      paymentRefId?: string;
      outcome?: 'verify' | 'fail' | 'cancel';
    };
    const orderRows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, String(orderNumber || '').trim()));
    if (orderRows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = orderRows[0];

    if (outcome === 'fail' || outcome === 'cancel') {
      const nextPayStatus = outcome === 'cancel' ? 'Cancelled' : 'Failed';
      const nextGatewayStatus = outcome === 'cancel' ? 'cancelled' : 'failed';
      await db
        .update(orders)
        .set({ paymentStatus: nextPayStatus, updatedAt: new Date() })
        .where(eq(orders.id, order.id));
      await db
        .update(payments)
        .set({
          status: nextGatewayStatus,
          rawMeta: `Customer ${nextGatewayStatus} Nagad payment`,
          updatedAt: new Date(),
        })
        .where(eq(payments.orderId, order.id));

      return res.json({
        verified: false,
        paymentStatus: nextPayStatus,
        orderNumber: order.orderNumber,
      });
    }

    const verification = await verifyNagadGateway(paymentRefId || order.orderNumber);
    if (verification.verified) {
      await db
        .update(orders)
        .set({
          paymentStatus: 'Paid',
          orderStatus: order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));
      await db
        .update(payments)
        .set({
          status: 'verified',
          transactionId: verification.transactionId,
          rawMeta: verification.rawMeta,
          updatedAt: new Date(),
        })
        .where(eq(payments.orderId, order.id));

      return res.json({
        verified: true,
        paymentStatus: 'Paid',
        transactionId: verification.transactionId,
        orderNumber: order.orderNumber,
      });
    }

    await db
      .update(orders)
      .set({ paymentStatus: 'Failed', updatedAt: new Date() })
      .where(eq(orders.id, order.id));
    await db
      .update(payments)
      .set({ status: 'failed', rawMeta: verification.rawMeta, updatedAt: new Date() })
      .where(eq(payments.orderId, order.id));

    return res.status(400).json({
      verified: false,
      paymentStatus: 'Failed',
      error: 'Nagad payment verification failed.',
    });
  } catch (error) {
    console.error('Nagad verification error:', error);
    res.status(500).json({ error: 'Nagad verification error.' });
  }
});

// Public Order Tracking (Order Number + Phone Number)
app.get('/api/orders/track', async (req, res) => {
  try {
    await ensureSeeded();
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phoneInput = String(req.query.phone || '').trim();
    if (!orderNumber || !phoneInput) {
      return res.status(400).json({ error: 'Order number and phone number are required.' });
    }
    const phoneCheck = validateBangladeshPhone(phoneInput);
    const normalizedPhone = phoneCheck.valid ? phoneCheck.normalized : phoneInput;

    const found = await db
      .select()
      .from(orders)
      .where(and(eq(orders.orderNumber, orderNumber), eq(orders.customerPhone, normalizedPhone)));

    if (found.length === 0) {
      return res.status(404).json({
        error: 'No matching order found for that order number and phone number.',
      });
    }

    const order = found[0];
    const [items, paymentRows] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db.select().from(payments).where(eq(payments.orderId, order.id)),
    ]);

    res.json({
      order,
      items,
      payment: paymentRows[0] || null,
    });
  } catch (error) {
    console.error('Order tracking failed:', error);
    res.status(500).json({ error: 'Unable to track order.' });
  }
});

// Order confirmation summary by orderNumber (non-sensitive confirmation receipt)
app.get('/api/orders/confirmation/:orderNumber', async (req, res) => {
  try {
    await ensureSeeded();
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const found = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (found.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = found[0];
    const [items, paymentRows] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db.select().from(payments).where(eq(payments.orderId, order.id)),
    ]);
    res.json({ order, items, payment: paymentRows[0] || null });
  } catch (error) {
    console.error('Order confirmation lookup failed:', error);
    res.status(500).json({ error: 'Unable to load order confirmation.' });
  }
});

// ================= CUSTOMER AUTHENTICATION & ACCOUNT =================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body as Record<string, string>;
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (fullName || '').trim();
    if (!cleanName || !cleanEmail || !password || password.length < 6) {
      return res.status(400).json({
        error: 'Full name, valid email, and a password of at least 6 characters are required.',
      });
    }

    let normalizedPhone = '';
    if (phone?.trim()) {
      const check = validateBangladeshPhone(phone);
      if (!check.valid) return res.status(400).json({ error: check.error });
      normalizedPhone = check.normalized;
    }

    const existing = await db.select().from(users).where(eq(users.email, cleanEmail));
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const uid = `cust_${crypto.randomBytes(10).toString('hex')}`;
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        fullName: cleanName.slice(0, 100),
        phone: normalizedPhone,
        passwordHash: hashPassword(password),
        role: 'customer',
      })
      .returning();

    const token = signSessionToken({
      userId: created.id,
      uid: created.uid,
      email: created.email,
      role: 'customer',
    });

    res.status(201).json({
      token,
      user: {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        phone: created.phone ?? '',
        role: created.role,
      },
    });
  } catch (error) {
    console.error('Registration failed:', error);
    res.status(500).json({ error: 'Unable to create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body as Record<string, string>;
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const found = await db.select().from(users).where(eq(users.email, cleanEmail));
    if (found.length === 0 || !found[0].passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const u = found[0];
    if (!verifyPassword(password, u.passwordHash!)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signSessionToken({
      userId: u.id,
      uid: u.uid,
      email: u.email,
      role: u.role === 'admin' ? 'admin' : 'customer',
    });

    res.json({
      token,
      user: {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone ?? '',
        role: u.role,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Sign-in failed.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

app.put('/api/account/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) {
      return res.status(400).json({ error: 'Profile updates require a customer account.' });
    }
    const { fullName, phone } = req.body as { fullName?: string; phone?: string };
    let normalizedPhone = req.authUser.phone;
    if (phone !== undefined) {
      if (phone.trim() === '') {
        normalizedPhone = '';
      } else {
        const check = validateBangladeshPhone(phone);
        if (!check.valid) return res.status(400).json({ error: check.error });
        normalizedPhone = check.normalized;
      }
    }
    const [updated] = await db
      .update(users)
      .set({
        fullName: fullName?.trim() ? fullName.trim().slice(0, 100) : req.authUser.fullName,
        phone: normalizedPhone,
      })
      .where(eq(users.id, req.authUser.id))
      .returning();

    res.json({
      user: {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone ?? '',
        role: updated.role,
      },
    });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

app.put('/api/account/password', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) {
      return res.status(400).json({ error: 'Password management is for registered accounts.' });
    }
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const found = await db.select().from(users).where(eq(users.id, req.authUser.id));
    if (found.length === 0) return res.status(404).json({ error: 'Account not found.' });
    if (found[0].passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, found[0].passwordHash)) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
    }
    await db
      .update(users)
      .set({ passwordHash: hashPassword(newPassword) })
      .where(eq(users.id, req.authUser.id));
    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Password update failed:', error);
    res.status(500).json({ error: 'Unable to update password.' });
  }
});

app.get('/api/account/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) {
      return res.json({ addresses: [], orders: [], wishlistIds: [] });
    }
    const userId = req.authUser.id;
    const [savedAddresses, userOrders, userWishlists] = await Promise.all([
      db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.isDefault)),
      db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)),
      db.select().from(wishlists).where(eq(wishlists.userId, userId)),
    ]);

    const orderIds = userOrders.map((o) => o.id);
    const items =
      orderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : [];

    const ordersWithItems = userOrders.map((o) => ({
      ...o,
      items: items.filter((i) => i.orderId === o.id),
    }));

    res.json({
      addresses: savedAddresses,
      orders: ordersWithItems,
      wishlistIds: userWishlists.map((w) => w.productId),
    });
  } catch (error) {
    console.error('Account dashboard fetch failed:', error);
    res.status(500).json({ error: 'Unable to load account dashboard.' });
  }
});

app.post('/api/account/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) {
      return res.status(400).json({ error: 'Customer account required.' });
    }
    const { label, fullName, phone, district, upazila, addressLine, isDefault } = req.body as {
      label?: string;
      fullName?: string;
      phone?: string;
      district?: string;
      upazila?: string;
      addressLine?: string;
      isDefault?: boolean;
    };
    const phoneCheck = validateBangladeshPhone(phone || '');
    if (!phoneCheck.valid) return res.status(400).json({ error: phoneCheck.error });
    if (!fullName?.trim() || !district?.trim() || !upazila?.trim() || !addressLine?.trim()) {
      return res.status(400).json({ error: 'All address fields are required.' });
    }
    if (isDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, req.authUser.id));
    }
    const [created] = await db
      .insert(addresses)
      .values({
        userId: req.authUser.id,
        label: (label || 'Home').trim().slice(0, 40),
        fullName: fullName.trim().slice(0, 100),
        phone: phoneCheck.normalized,
        district: district.trim(),
        upazila: upazila.trim(),
        addressLine: addressLine.trim().slice(0, 300),
        isDefault: Boolean(isDefault),
      })
      .returning();
    res.status(201).json({ address: created });
  } catch (error) {
    console.error('Save address failed:', error);
    res.status(500).json({ error: 'Unable to save address.' });
  }
});

app.delete('/api/account/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) return res.status(400).json({ error: 'Invalid user.' });
    const id = Number(req.params.id);
    await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, req.authUser.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete address failed:', error);
    res.status(500).json({ error: 'Unable to delete address.' });
  }
});

app.post('/api/account/wishlist/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser || req.authUser.id <= 0) return res.status(400).json({ error: 'Invalid user.' });
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product.' });
    }
    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, req.authUser.id), eq(wishlists.productId, productId)));
    if (existing.length > 0) {
      await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
      return res.json({ saved: false });
    }
    await db.insert(wishlists).values({ userId: req.authUser.id, productId });
    res.json({ saved: true });
  } catch (error) {
    console.error('Wishlist toggle failed:', error);
    res.status(500).json({ error: 'Unable to update wishlist.' });
  }
});

// ================= ADMIN AUTHENTICATION & DASHBOARD =================

app.get('/api/admin/auth-status', async (_req, res) => {
  try {
    const setup = await getAdminSetupState();
    res.json(setup);
  } catch (error) {
    console.error('Admin auth status failed:', error);
    res.status(500).json({ error: 'Unable to verify admin setup status.' });
  }
});

app.post('/api/admin/bootstrap', async (req, res) => {
  try {
    const state = await getAdminSetupState();
    if (!state.needsSetup) {
      return res.status(403).json({
        error: 'Administrator password is already configured.',
      });
    }
    const password = String(req.body?.password || '');
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Choose an administrator password of at least 8 characters.',
      });
    }
    const hashed = hashPassword(password);
    await db
      .insert(websiteSettings)
      .values({ key: 'adminBootstrapHash', value: hashed })
      .onConflictDoNothing();

    const token = signSessionToken({
      userId: 0,
      uid: 'admin-passcode',
      email: 'admin@zoravelle.com',
      role: 'admin',
    });

    res.status(201).json({
      token,
      user: {
        id: 0,
        email: 'admin@zoravelle.com',
        fullName: 'ZORAVELLE Administrator',
        phone: '',
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('Admin bootstrap failed:', error);
    res.status(500).json({ error: 'Failed to claim administrator access.' });
  }
});

app.post('/api/admin/login', async (req, res) => {
  try {
    const passcode = String(req.body?.password || '');
    const valid = await verifyAdminPasscode(passcode);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }
    const token = signSessionToken({
      userId: 0,
      uid: 'admin-passcode',
      email: 'admin@zoravelle.com',
      role: 'admin',
    });
    res.json({
      token,
      user: {
        id: 0,
        email: 'admin@zoravelle.com',
        fullName: 'ZORAVELLE Administrator',
        phone: '',
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('Admin login failed:', error);
    res.status(500).json({ error: 'Admin sign-in failed.' });
  }
});

// Admin Overview & Analytics
app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const [allOrders, allCustomers, allProducts, allReviews, allSubscribers, allCoupons, settings] =
      await Promise.all([
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(users).orderBy(desc(users.createdAt)),
        db.select().from(products),
        db.select().from(reviews).orderBy(desc(reviews.createdAt)),
        db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)),
        db.select().from(coupons).orderBy(desc(coupons.createdAt)),
        getSettingsMap(),
      ]);

    const nonCancelled = allOrders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = allOrders.length;
    const pendingOrders = allOrders.filter((o) => o.orderStatus === 'Pending').length;
    const completedOrders = allOrders.filter((o) => o.orderStatus === 'Delivered').length;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthPrefix = now.toISOString().slice(0, 7);

    const dailySales = nonCancelled
      .filter((o) => new Date(o.createdAt).toISOString().slice(0, 10) === todayStr)
      .reduce((s, o) => s + o.totalAmount, 0);
    const monthlySales = nonCancelled
      .filter((o) => new Date(o.createdAt).toISOString().slice(0, 7) === monthPrefix)
      .reduce((s, o) => s + o.totalAmount, 0);

    const bestSellingProducts = [...allProducts]
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: p.name,
        salesCount: p.salesCount,
        stock: p.stock,
        price: p.discountPrice ?? p.regularPrice,
      }));

    // Daily revenue breakdown for last 7 days
    const chartMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      chartMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const o of nonCancelled) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (chartMap.has(key)) {
        chartMap.set(key, (chartMap.get(key) || 0) + o.totalAmount);
      }
    }
    const revenueSeries = Array.from(chartMap.entries()).map(([date, amount]) => ({
      date: date.slice(5),
      amount,
    }));

    res.json({
      metrics: {
        totalRevenue,
        totalOrders,
        totalCustomers: allCustomers.length,
        totalProducts: allProducts.length,
        pendingOrders,
        completedOrders,
        dailySales,
        monthlySales,
      },
      revenueSeries,
      bestSellingProducts,
      coupons: allCoupons,
      reviews: allReviews,
      subscribers: allSubscribers,
      customers: allCustomers.map((c) => ({
        id: c.id,
        email: c.email,
        fullName: c.fullName,
        phone: c.phone,
        role: c.role,
        createdAt: c.createdAt,
        orderCount: allOrders.filter((o) => o.userId === c.id).length,
      })),
      settings,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

// Admin Orders List
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const orderIds = allOrders.map((o) => o.id);
    const [items, payRows] = await Promise.all([
      orderIds.length > 0
        ? db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : Promise.resolve([]),
      orderIds.length > 0
        ? db.select().from(payments).where(inArray(payments.orderId, orderIds))
        : Promise.resolve([]),
    ]);

    let result = allOrders.map((o) => ({
      ...o,
      items: items.filter((i) => i.orderId === o.id),
      payment: payRows.find((p) => p.orderId === o.id) || null,
    }));

    if (statusFilter && statusFilter !== 'all') {
      result = result.filter((o) => o.orderStatus === statusFilter);
    }
    if (search) {
      result = result.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          o.customerPhone.includes(search)
      );
    }
    res.json({ orders: result });
  } catch (error) {
    console.error('Admin orders failed:', error);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

// Admin Update Order Status & Payment Status
app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { orderStatus, paymentStatus } = req.body as {
      orderStatus?: string;
      paymentStatus?: string;
    };
    const updateData: { orderStatus?: string; paymentStatus?: string; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    if (orderStatus) {
      if (!isValidOrderStatus(orderStatus)) {
        return res.status(400).json({ error: 'Invalid order status.' });
      }
      updateData.orderStatus = orderStatus;
    }
    if (paymentStatus) {
      if (!isValidPaymentStatus(paymentStatus)) {
        return res.status(400).json({ error: 'Invalid payment status.' });
      }
      updateData.paymentStatus = paymentStatus;
    }
    const [updated] = await db.update(orders).set(updateData).where(eq(orders.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order: updated });
  } catch (error) {
    console.error('Order update failed:', error);
    res.status(500).json({ error: 'Unable to update order.' });
  }
});

// Admin Products CRUD
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const {
      categoryId,
      name,
      nameBn,
      slug,
      description,
      descriptionBn,
      regularPrice,
      discountPrice,
      size,
      ingredients,
      benefits,
      instructions,
      stock,
      sku,
      isFeatured,
      isBestSeller,
      isNewArrival,
      imageUrls,
    } = req.body as Record<string, unknown>;

    const cleanName = String(name || '').trim();
    const cleanSlug =
      String(slug || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-') ||
      cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    if (!cleanName || !cleanSlug || Number(regularPrice) <= 0) {
      return res.status(400).json({ error: 'Product name, slug, and positive price are required.' });
    }

    const [created] = await db
      .insert(products)
      .values({
        categoryId: categoryId ? Number(categoryId) : null,
        name: cleanName,
        nameBn: String(nameBn || cleanName).trim(),
        slug: cleanSlug,
        description: String(description || 'Luxury skincare formulation.').trim(),
        descriptionBn: String(descriptionBn || description || 'বিলাসবহুল স্কিনকেয়ার পণ্য।').trim(),
        regularPrice: Math.round(Number(regularPrice)),
        discountPrice:
          discountPrice !== null && discountPrice !== undefined && Number(discountPrice) > 0
            ? Math.round(Number(discountPrice))
            : null,
        size: String(size || '30 ml').trim(),
        ingredients: String(ingredients || 'Botanical essence profile.').trim(),
        benefits: String(benefits || 'Supports soft daily hydration.').trim(),
        instructions: String(instructions || 'Apply gently to clean skin.').trim(),
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        sku: String(sku || `ZOR-${Date.now().toString().slice(-5)}`).trim(),
        isFeatured: Boolean(isFeatured),
        isBestSeller: Boolean(isBestSeller),
        isNewArrival: Boolean(isNewArrival),
        isDemo: false,
      })
      .returning();

    const urls = Array.isArray(imageUrls) && imageUrls.length > 0
      ? imageUrls.map((u) => String(u).trim()).filter(Boolean)
      : ['/src/assets/images/product_serum_dropper_1796650960135.jpg'];

    await db.insert(productImages).values(
      urls.map((url, idx) => ({
        productId: created.id,
        url,
        altText: `${created.name} view ${idx + 1}`,
        sortOrder: idx,
      }))
    );

    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Create product failed:', error);
    res.status(500).json({ error: 'Failed to create product. Ensure slug is unique.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      categoryId,
      name,
      nameBn,
      description,
      descriptionBn,
      regularPrice,
      discountPrice,
      size,
      ingredients,
      benefits,
      instructions,
      stock,
      sku,
      isFeatured,
      isBestSeller,
      isNewArrival,
      imageUrls,
    } = req.body as Record<string, unknown>;

    const [updated] = await db
      .update(products)
      .set({
        categoryId: categoryId ? Number(categoryId) : null,
        name: String(name || '').trim(),
        nameBn: String(nameBn || name || '').trim(),
        description: String(description || '').trim(),
        descriptionBn: String(descriptionBn || '').trim(),
        regularPrice: Math.round(Number(regularPrice)),
        discountPrice:
          discountPrice !== null && discountPrice !== undefined && Number(discountPrice) > 0
            ? Math.round(Number(discountPrice))
            : null,
        size: String(size || '').trim(),
        ingredients: String(ingredients || '').trim(),
        benefits: String(benefits || '').trim(),
        instructions: String(instructions || '').trim(),
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        sku: String(sku || '').trim(),
        isFeatured: Boolean(isFeatured),
        isBestSeller: Boolean(isBestSeller),
        isNewArrival: Boolean(isNewArrival),
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Product not found.' });

    if (Array.isArray(imageUrls) && imageUrls.length > 0) {
      await db.delete(productImages).where(eq(productImages.productId, id));
      await db.insert(productImages).values(
        imageUrls
          .map((u) => String(u).trim())
          .filter(Boolean)
          .map((url, idx) => ({
            productId: id,
            url,
            altText: `${updated.name} view ${idx + 1}`,
            sortOrder: idx,
          }))
      );
    }

    res.json({ product: updated });
  } catch (error) {
    console.error('Update product failed:', error);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(products).where(eq(products.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete product failed:', error);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// Admin Categories CRUD
app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  try {
    const { name, nameBn, slug, description, sortOrder } = req.body as Record<string, string>;
    const cleanName = (name || '').trim();
    const cleanSlug =
      (slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
      cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!cleanName || !cleanSlug) {
      return res.status(400).json({ error: 'Category name and slug are required.' });
    }
    const [created] = await db
      .insert(categories)
      .values({
        name: cleanName,
        nameBn: (nameBn || cleanName).trim(),
        slug: cleanSlug,
        description: (description || '').trim(),
        sortOrder: Number(sortOrder) || 99,
      })
      .returning();
    res.status(201).json({ category: created });
  } catch (error) {
    console.error('Create category failed:', error);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, nameBn, description, sortOrder } = req.body as Record<string, string>;
    const [updated] = await db
      .update(categories)
      .set({
        name: (name || '').trim(),
        nameBn: (nameBn || name || '').trim(),
        description: (description || '').trim(),
        sortOrder: Number(sortOrder) || 0,
      })
      .where(eq(categories.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Category not found.' });
    res.json({ category: updated });
  } catch (error) {
    console.error('Update category failed:', error);
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(categories).where(eq(categories.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete category failed:', error);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

// Admin Coupons CRUD
app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, maxDiscount } = req.body as Record<
      string,
      unknown
    >;
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode || Number(discountValue) <= 0) {
      return res.status(400).json({ error: 'Coupon code and discount value are required.' });
    }
    const [created] = await db
      .insert(coupons)
      .values({
        code: cleanCode,
        discountType: discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: Math.round(Number(discountValue)),
        minOrderAmount: Math.max(0, Math.round(Number(minOrderAmount) || 0)),
        maxDiscount: maxDiscount ? Math.round(Number(maxDiscount)) : null,
        isActive: true,
      })
      .returning();
    res.status(201).json({ coupon: created });
  } catch (error) {
    console.error('Create coupon failed:', error);
    res.status(500).json({ error: 'Failed to create coupon.' });
  }
});

app.patch('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const isActive = Boolean(req.body?.isActive);
    const [updated] = await db
      .update(coupons)
      .set({ isActive })
      .where(eq(coupons.id, id))
      .returning();
    res.json({ coupon: updated });
  } catch (error) {
    console.error('Update coupon failed:', error);
    res.status(500).json({ error: 'Failed to update coupon.' });
  }
});

app.delete('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(coupons).where(eq(coupons.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete coupon failed:', error);
    res.status(500).json({ error: 'Failed to delete coupon.' });
  }
});

// Admin Review Moderation
app.patch('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const isApproved = Boolean(req.body?.isApproved);
    const [updated] = await db
      .update(reviews)
      .set({ isApproved })
      .where(eq(reviews.id, id))
      .returning();
    res.json({ review: updated });
  } catch (error) {
    console.error('Review moderation failed:', error);
    res.status(500).json({ error: 'Failed to update review.' });
  }
});

app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(reviews).where(eq(reviews.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Review delete failed:', error);
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

// Admin Settings Update (delivery charges, banners, site settings)
app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const updates = req.body as Record<string, string>;
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'adminBootstrapHash') continue;
      await db
        .insert(websiteSettings)
        .values({ key, value: String(value ?? ''), updatedAt: new Date() })
        .onConflictDoUpdate({
          target: websiteSettings.key,
          set: { value: String(value ?? ''), updatedAt: new Date() },
        });
    }
    const settings = await getSettingsMap();
    res.json({ settings });
  } catch (error) {
    console.error('Settings update failed:', error);
    res.status(500).json({ error: 'Failed to save settings.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZORAVELLE server running on http://localhost:${PORT}`);
  });
}

startServer();
