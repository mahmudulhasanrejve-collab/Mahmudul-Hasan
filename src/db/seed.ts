import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  coupons,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  reviews,
  websiteSettings,
} from './schema.ts';

const IMG_SERUM = '/src/assets/images/product_serum_dropper_1796650960135.jpg';
const IMG_CREAM = '/src/assets/images/product_cream_jar_1796650960485.jpg';
const IMG_CLEANSER = '/src/assets/images/product_pump_cleanser_1796650960496.jpg';
const IMG_SUNSCREEN = '/src/assets/images/product_sunscreen_tube_1796650961105.jpg';
const IMG_TONER = '/src/assets/images/product_toner_bottle_1796650961442.jpg';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingCategories = await db.select({ total: count() }).from(categories);
  if ((existingCategories[0]?.total ?? 0) > 0) {
    return;
  }

  const categorySeed = [
    { name: 'Face Care', nameBn: 'ফেস কেয়ার', slug: 'face-care', description: 'Complete facial ritual essentials for balanced daily care.', sortOrder: 1 },
    { name: 'Cleansers', nameBn: 'ক্লিনজার', slug: 'cleansers', description: 'Gentle non-stripping cleansers for calm skin.', sortOrder: 2 },
    { name: 'Face Wash', nameBn: 'ফেস ওয়াশ', slug: 'face-wash', description: 'Refreshing daily washes formulated for humid climates.', sortOrder: 3 },
    { name: 'Serums', nameBn: 'সিরাম', slug: 'serums', description: 'Concentrated botanical drops for luminosity and barrier comfort.', sortOrder: 4 },
    { name: 'Moisturizers', nameBn: 'ময়েশ্চারাইজার', slug: 'moisturizers', description: 'Silky hydration creams for supple skin texture.', sortOrder: 5 },
    { name: 'Sunscreens', nameBn: 'সানস্ক্রিন', slug: 'sunscreens', description: 'Weightless broad-comfort daily UV protection.', sortOrder: 6 },
    { name: 'Toners', nameBn: 'টোনার', slug: 'toners', description: 'Soothing botanical essences to prep and balance skin.', sortOrder: 7 },
    { name: 'Face Masks', nameBn: 'ফেস মাস্ক', slug: 'face-masks', description: 'Restorative weekly masks for quiet evening rituals.', sortOrder: 8 },
    { name: 'Body Care', nameBn: 'বডি কেয়ার', slug: 'body-care', description: 'Nourishing body treatments crafted for soft skin.', sortOrder: 9 },
    { name: 'Lip Care', nameBn: 'লিপ কেয়ার', slug: 'lip-care', description: 'Cushioning botanical balms for everyday comfort.', sortOrder: 10 },
    { name: 'Beauty Essentials', nameBn: 'বিউটি এসেনশিয়ালস', slug: 'beauty-essentials', description: 'Curated tools and daily sanctuary companions.', sortOrder: 11 },
    { name: 'Special Collections', nameBn: 'স্পেশাল কালেকশন', slug: 'special-collections', description: 'Signature ritual sets curated for gifting and self-care.', sortOrder: 12 },
  ];

  const insertedCategories = await db
    .insert(categories)
    .values(categorySeed)
    .onConflictDoNothing()
    .returning();

  const catMap = new Map<string, number>();
  for (const c of insertedCategories) {
    catMap.set(c.slug, c.id);
  }
  if (catMap.size === 0) {
    const allCats = await db.select().from(categories);
    for (const c of allCats) {
      catMap.set(c.slug, c.id);
    }
  }

  const demoDisclaimer =
    'Demo Formulation Profile (Illustrative Storefront Content — Not a Commercial Ingredient Declaration).';

  const productSeed = [
    {
      categorySlug: 'serums',
      name: 'Radiance Face Serum (Demo)',
      nameBn: 'রেডিয়েন্স ফেস সিরাম (ডেমো)',
      slug: 'radiance-face-serum',
      description:
        'Demo product: A weightless golden-botanical serum designed to give skin a luminous, rested appearance in humid weather without heaviness.',
      descriptionBn:
        'ডেমো পণ্য: হালকা ওজনের বোটানিক্যাল সিরাম যা ত্বককে সতেজ ও উজ্জ্বল অনুভূতি দিতে সহায়ক।',
      regularPrice: 2450,
      discountPrice: 2150,
      size: '30 ml',
      ingredients: `${demoDisclaimer} Botanical humectants, lightweight plant emollients, and soothing water-based essence.`,
      benefits: 'Supports soft surface hydration, imparts a natural satin glow, and layers smoothly under moisturizer.',
      instructions: 'Apply 2–3 drops onto clean, toned skin morning and evening before moisturizing.',
      stock: 34,
      sku: 'ZOR-SER-001',
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 142,
      images: [IMG_SERUM, IMG_TONER],
    },
    {
      categorySlug: 'serums',
      name: 'Vitamin C Brightening Serum (Demo)',
      nameBn: 'ভিটামিন সি ব্রাইটেনিং সিরাম (ডেমো)',
      slug: 'vitamin-c-brightening-serum',
      description:
        'Demo product: Silky morning luminosity drops crafted for an even-looking, refreshed complexion.',
      descriptionBn:
        'ডেমো পণ্য: সকালের স্কিনকেয়ার রুটিনের জন্য সিল্কি ব্রাইটেনিং সিরাম।',
      regularPrice: 2650,
      discountPrice: 2290,
      size: '30 ml',
      ingredients: `${demoDisclaimer} Stabilized brightening essence blend in a gentle aqueous botanical base.`,
      benefits: 'Enhances morning radiance, absorbs cleanly, and pairs effortlessly with daily sunscreen.',
      instructions: 'Press 3 drops onto dry face and neck every morning, followed by Daily Sunscreen.',
      stock: 28,
      sku: 'ZOR-SER-002',
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      salesCount: 118,
      images: [IMG_SERUM],
    },
    {
      categorySlug: 'moisturizers',
      name: 'Hydra Moisturizer (Demo)',
      nameBn: 'হাইড্রা ময়েশ্চারাইজার (ডেমো)',
      slug: 'hydra-moisturizer',
      description:
        'Demo product: Whipped cloud-cream hydration that comforts dry patches while remaining breathable all day.',
      descriptionBn:
        'ডেমো পণ্য: হালকা কিন্তু গভীর আর্দ্রতা প্রদানকারী দৈনন্দিন ময়েশ্চারাইজার।',
      regularPrice: 2100,
      discountPrice: 1850,
      size: '50 ml',
      ingredients: `${demoDisclaimer} Cushioning plant-derived lipids and water-binding humectants.`,
      benefits: 'Leaves skin feeling supple, velvety, and balanced without greasy residue.',
      instructions: 'Smooth a pearl-sized amount over face and neck morning and night.',
      stock: 42,
      sku: 'ZOR-MOI-003',
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 164,
      images: [IMG_CREAM],
    },
    {
      categorySlug: 'cleansers',
      name: 'Gentle Face Cleanser (Demo)',
      nameBn: 'জেন্টল ফেস ক্লিনজার (ডেমো)',
      slug: 'gentle-face-cleanser',
      description:
        'Demo product: Low-foam milky gel cleanser that lifts daily impurities while leaving the skin barrier calm.',
      descriptionBn:
        'ডেমো পণ্য: মৃদু ফেনাবিহীন ক্লিনজার যা ত্বকের স্বাভাবিক আর্দ্রতা বজায় রেখে পরিষ্কার করে।',
      regularPrice: 1450,
      discountPrice: null,
      size: '150 ml',
      ingredients: `${demoDisclaimer} Mild amino-inspired cleansing base with soothing botanical water.`,
      benefits: 'Removes daily dust and sunscreen residue cleanly without tightness.',
      instructions: 'Massage gently onto damp skin for 30 seconds and rinse with lukewarm water.',
      stock: 50,
      sku: 'ZOR-CLN-004',
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 129,
      images: [IMG_CLEANSER],
    },
    {
      categorySlug: 'face-care',
      name: 'Daily Face Cream (Demo)',
      nameBn: 'ডেইলি ফেস ক্রিম (ডেমো)',
      slug: 'daily-face-cream',
      description:
        'Demo product: Rich yet refined everyday barrier cream formulated for comforting morning and evening care.',
      descriptionBn:
        'ডেমো পণ্য: সকাল ও রাতের যত্নে ত্বককে কোমল ও মসৃণ রাখার জন্য ডেইলি ফেস ক্রিম।',
      regularPrice: 1950,
      discountPrice: 1690,
      size: '50 ml',
      ingredients: `${demoDisclaimer} Velvety botanical butter blend and light skin-conditioning oils.`,
      benefits: 'Softens dry texture and supports long-lasting surface comfort.',
      instructions: 'Warm between fingertips and press gently onto face after serum.',
      stock: 30,
      sku: 'ZOR-FAC-005',
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 74,
      images: [IMG_CREAM],
    },
    {
      categorySlug: 'serums',
      name: 'Skin Repair Serum (Demo)',
      nameBn: 'স্কিন রিপেয়ার সিরাম (ডেমো)',
      slug: 'skin-repair-serum',
      description:
        'Demo product: Restorative evening concentrate designed to calm sensitized skin after long city days.',
      descriptionBn:
        'ডেমো পণ্য: রাতের স্কিনকেয়ারের জন্য শান্ত ও পুনর্গঠনমূলক সিরাম।',
      regularPrice: 2850,
      discountPrice: null,
      size: '30 ml',
      ingredients: `${demoDisclaimer} Soothing botanical extracts and barrier-cushioning hydration complex.`,
      benefits: 'Calms visible dryness overnight and leaves skin looking rested by morning.',
      instructions: 'Apply 2–4 drops at night as the restorative step before cream.',
      stock: 22,
      sku: 'ZOR-SER-006',
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 83,
      images: [IMG_SERUM],
    },
    {
      categorySlug: 'moisturizers',
      name: 'Glow Day Cream (Demo)',
      nameBn: 'গ্লো ডে ক্রিম (ডেমো)',
      slug: 'glow-day-cream',
      description:
        'Demo product: Dewy daytime moisturizer crafted to give skin a soft-focus satin finish under makeup or bare.',
      descriptionBn:
        'ডেমো পণ্য: দিনের বেলায় ত্বকে প্রাকৃতিক উজ্জ্বলতা এনে দেওয়ার ময়েশ্চারাইজিং ক্রিম।',
      regularPrice: 2250,
      discountPrice: 1990,
      size: '50 ml',
      ingredients: `${demoDisclaimer} Lightweight botanical hydrosol and luminous softening emollients.`,
      benefits: 'Preps skin smoothly for daytime wear with breathable moisture.',
      instructions: 'Apply evenly across face and neck every morning before sun protection.',
      stock: 26,
      sku: 'ZOR-MOI-007',
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 61,
      images: [IMG_CREAM],
    },
    {
      categorySlug: 'face-wash',
      name: 'Purifying Face Wash (Demo)',
      nameBn: 'পিউরিফাইং ফেস ওয়াশ (ডেমো)',
      slug: 'purifying-face-wash',
      description:
        'Demo product: Crisp botanical gel wash tailored for combination skin in warm urban climates.',
      descriptionBn:
        'ডেমো পণ্য: উষ্ণ আবহাওয়ায় ত্বক সতেজ ও পরিষ্কার রাখার জন্য জেল ফেস ওয়াশ।',
      regularPrice: 1250,
      discountPrice: null,
      size: '120 ml',
      ingredients: `${demoDisclaimer} Gentle botanical surfactants and cooling plant hydrosols.`,
      benefits: 'Refreshes pores and balances excess midday shine comfortably.',
      instructions: 'Lather a small amount with water, cleanse softly, and rinse clean.',
      stock: 46,
      sku: 'ZOR-FWS-008',
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 112,
      images: [IMG_CLEANSER],
    },
    {
      categorySlug: 'sunscreens',
      name: 'Daily Sunscreen (Demo)',
      nameBn: 'ডেইলি সানস্ক্রিন (ডেমো)',
      slug: 'daily-sunscreen',
      description:
        'Demo product: Invisible, zero-white-cast fluid shield tailored for humid South Asian mornings.',
      descriptionBn:
        'ডেমো পণ্য: কোনো সাদা দাগ ছাড়া হালকা ওজনের দৈনন্দিন সানস্ক্রিন।',
      regularPrice: 1650,
      discountPrice: 1490,
      size: '50 ml',
      ingredients: `${demoDisclaimer} Sheer fluid emulsion designed for comfortable daily UV ritual demonstration.`,
      benefits: 'Non-sticky satin finish with zero chalky cast across all skin tones.',
      instructions: 'Apply generously as the final morning skincare step 15 minutes before sun exposure.',
      stock: 55,
      sku: 'ZOR-SUN-009',
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 190,
      images: [IMG_SUNSCREEN],
    },
    {
      categorySlug: 'toners',
      name: 'Hydrating Face Toner (Demo)',
      nameBn: 'হাইড্রেটিং ফেস টোনার (ডেমো)',
      slug: 'hydrating-face-toner',
      description:
        'Demo product: Alcohol-free botanical essence toner that floods freshly cleansed skin with dewy comfort.',
      descriptionBn:
        'ডেমো পণ্য: অ্যালকোহল-মুক্ত বোটানিক্যাল টোনার যা ত্বকে তাৎক্ষণিক আর্দ্রতা ফিরিয়ে আনে।',
      regularPrice: 1550,
      discountPrice: null,
      size: '120 ml',
      ingredients: `${demoDisclaimer} Pure plant hydrosol blend with light moisture-binding humectants.`,
      benefits: 'Balances post-cleanse skin feel and boosts absorption of serums.',
      instructions: 'Pour a few drops into palms and press gently onto face after cleansing.',
      stock: 38,
      sku: 'ZOR-TON-010',
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 95,
      images: [IMG_TONER],
    },
    {
      categorySlug: 'face-masks',
      name: 'Botanical Clay Mask (Demo)',
      nameBn: 'বোটানিক্যাল ক্লে মাস্ক (ডেমো)',
      slug: 'botanical-clay-mask',
      description:
        'Demo product: Creamy mineral clay ritual mask that refines skin texture without drying.',
      descriptionBn:
        'ডেমো পণ্য: ত্বককে কোমল ও সতেজ রাখার জন্য ক্রিমি মিনারেল ক্লে মাস্ক।',
      regularPrice: 1850,
      discountPrice: 1590,
      size: '75 ml',
      ingredients: `${demoDisclaimer} Whipped kaolin clay suspension with soothing botanical cream base.`,
      benefits: 'Gently clarifies and leaves skin feeling velvety smooth.',
      instructions: 'Apply an even layer 1–2 times weekly for 10 minutes, then rinse gently.',
      stock: 20,
      sku: 'ZOR-MSK-011',
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 47,
      images: [IMG_CREAM],
    },
    {
      categorySlug: 'special-collections',
      name: 'Signature Glow Ritual Set (Demo)',
      nameBn: 'সিগনেচার গ্লো রিচুয়াল সেট (ডেমো)',
      slug: 'signature-glow-ritual-set',
      description:
        'Demo product: Curated three-step ZORAVELLE sanctuary edit pairing cleanser, radiance serum, and daily moisturizer.',
      descriptionBn:
        'ডেমো পণ্য: ক্লিনজার, রেডিয়েন্স সিরাম ও ময়েশ্চারাইজার সম্বলিত বিশেষ গিফট কালেকশন।',
      regularPrice: 5400,
      discountPrice: 4650,
      size: '3-Piece Set',
      ingredients: `${demoDisclaimer} Includes Gentle Cleanser, Radiance Serum, and Hydra Moisturizer demo items.`,
      benefits: 'Complete morning and evening ritual packaged for gifting or travel.',
      instructions: 'Cleanse, apply serum to damp skin, and seal with moisturizer.',
      stock: 15,
      sku: 'ZOR-SET-012',
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 39,
      images: [IMG_SERUM, IMG_CREAM, IMG_CLEANSER],
    },
  ];

  const insertedProductMap = new Map<string, { id: number; name: string; slug: string; price: number; image: string }>();

  for (const item of productSeed) {
    const categoryId = catMap.get(item.categorySlug) ?? null;
    const [inserted] = await db
      .insert(products)
      .values({
        categoryId,
        name: item.name,
        nameBn: item.nameBn,
        slug: item.slug,
        description: item.description,
        descriptionBn: item.descriptionBn,
        regularPrice: item.regularPrice,
        discountPrice: item.discountPrice,
        size: item.size,
        ingredients: item.ingredients,
        benefits: item.benefits,
        instructions: item.instructions,
        stock: item.stock,
        sku: item.sku,
        isFeatured: item.isFeatured,
        isBestSeller: item.isBestSeller,
        isNewArrival: item.isNewArrival,
        isDemo: true,
        salesCount: item.salesCount,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      insertedProductMap.set(inserted.slug, {
        id: inserted.id,
        name: inserted.name,
        slug: inserted.slug,
        price: inserted.discountPrice ?? inserted.regularPrice,
        image: item.images[0],
      });

      await db.insert(productImages).values(
        item.images.map((url, idx) => ({
          productId: inserted.id,
          url,
          altText: `${item.name} — studio bottle view ${idx + 1}`,
          sortOrder: idx,
        }))
      );
    }
  }

  await db
    .insert(coupons)
    .values([
      {
        code: 'ZORA10',
        discountType: 'percent',
        discountValue: 10,
        minOrderAmount: 1000,
        maxDiscount: 600,
        isActive: true,
        usageCount: 14,
      },
      {
        code: 'WELCOME200',
        discountType: 'fixed',
        discountValue: 200,
        minOrderAmount: 1500,
        maxDiscount: null,
        isActive: true,
        usageCount: 8,
      },
    ])
    .onConflictDoNothing();

  const defaultSettings: Array<{ key: string; value: string }> = [
    { key: 'insideDhakaDeliveryCharge', value: '80' },
    { key: 'outsideDhakaDeliveryCharge', value: '150' },
    { key: 'freeDeliveryThreshold', value: '3500' },
    { key: 'minOrderAmount', value: '500' },
    { key: 'codEnabled', value: 'true' },
    {
      key: 'announcementEn',
      value: 'Complimentary delivery across Bangladesh on orders over ৳3,500 · Use code ZORA10',
    },
    {
      key: 'announcementBn',
      value: '৳৩,৫০০-এর বেশি অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি · কোড ZORA10',
    },
    { key: 'heroHeadline', value: 'Beauty Begins With You.' },
    {
      key: 'heroSubheadline',
      value:
        'Botanical luxury skincare crafted for luminous, calm everyday rituals across Bangladesh.',
    },
    { key: 'promoBannerTitle', value: 'The Monsoon Hydration Ritual' },
    {
      key: 'promoBannerSubtitle',
      value:
        'Layer our Hydrating Face Toner and Hydra Moisturizer for featherlight barrier comfort. Enjoy 10% off with ZORA10.',
    },
    { key: 'promoBannerActive', value: 'true' },
    { key: 'whatsappNumber', value: '+8801700000000' },
    { key: 'instagramHandle', value: '@zoravelle.bd' },
    { key: 'facebookUrl', value: 'https://facebook.com/zoravelle.bd' },
    { key: 'supportEmail', value: 'concierge@zoravelle.com' },
  ];

  for (const setting of defaultSettings) {
    await db
      .insert(websiteSettings)
      .values(setting)
      .onConflictDoNothing();
  }

  const serum = insertedProductMap.get('radiance-face-serum');
  const hydra = insertedProductMap.get('hydra-moisturizer');
  const sunscreen = insertedProductMap.get('daily-sunscreen');

  if (serum && hydra && sunscreen) {
    await db.insert(reviews).values([
      {
        productId: serum.id,
        reviewerName: 'Tasnim Rahman · Gulshan, Dhaka',
        rating: 5,
        comment:
          'Demo review: Absorbs within seconds even in Dhaka humidity and leaves my skin feeling calm and supple.',
        isApproved: true,
      },
      {
        productId: hydra.id,
        reviewerName: 'Farhana Chowdhury · Khulshi, Chattogram',
        rating: 5,
        comment:
          'Demo review: The texture feels like silk on the skin without any heaviness under sunscreen.',
        isApproved: true,
      },
      {
        productId: sunscreen.id,
        reviewerName: 'Nusrat Jahan · Dhanmondi, Dhaka',
        rating: 5,
        comment:
          'Demo review: Zero white cast and works beautifully as an everyday morning finish.',
        isApproved: true,
      },
    ]);

    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, 'ZOR-2026-00001'));

    if (existingOrder.length === 0) {
      const [ord1] = await db
        .insert(orders)
        .values({
          orderNumber: 'ZOR-2026-00001',
          customerName: 'Tasnim Rahman',
          customerPhone: '01711000001',
          customerEmail: 'tasnim.demo@example.com',
          district: 'Dhaka',
          upazila: 'Gulshan',
          deliveryAddress: 'Road 71, House 14, Gulshan 2, Dhaka 1212',
          instructions: 'Call on arrival at reception',
          subtotal: serum.price + hydra.price,
          deliveryCharge: 0,
          discountAmount: 0,
          totalAmount: serum.price + hydra.price,
          couponCode: '',
          paymentMethod: 'cod',
          paymentStatus: 'Paid',
          orderStatus: 'Delivered',
        })
        .returning();

      if (ord1) {
        await db.insert(orderItems).values([
          {
            orderId: ord1.id,
            productId: serum.id,
            productName: serum.name,
            productSlug: serum.slug,
            productImage: serum.image,
            unitPrice: serum.price,
            quantity: 1,
            lineTotal: serum.price,
          },
          {
            orderId: ord1.id,
            productId: hydra.id,
            productName: hydra.name,
            productSlug: hydra.slug,
            productImage: hydra.image,
            unitPrice: hydra.price,
            quantity: 1,
            lineTotal: hydra.price,
          },
        ]);
        await db.insert(payments).values({
          orderId: ord1.id,
          provider: 'cod',
          mode: 'live',
          transactionId: 'COD-DELIVERED-001',
          providerRef: 'ZOR-2026-00001',
          amount: ord1.totalAmount,
          currency: 'BDT',
          status: 'verified',
          rawMeta: 'Collected upon delivery',
        });
      }

      const [ord2] = await db
        .insert(orders)
        .values({
          orderNumber: 'ZOR-2026-00002',
          customerName: 'Meher Afroze',
          customerPhone: '01811000002',
          customerEmail: 'meher.demo@example.com',
          district: 'Chattogram',
          upazila: 'Nasirabad',
          deliveryAddress: '12 East Nasirabad, CDA Avenue, Chattogram',
          instructions: 'Afternoon delivery preferred',
          subtotal: sunscreen.price * 2,
          deliveryCharge: 150,
          discountAmount: 0,
          totalAmount: sunscreen.price * 2 + 150,
          couponCode: '',
          paymentMethod: 'cod',
          paymentStatus: 'Unpaid',
          orderStatus: 'Pending',
        })
        .returning();

      if (ord2) {
        await db.insert(orderItems).values([
          {
            orderId: ord2.id,
            productId: sunscreen.id,
            productName: sunscreen.name,
            productSlug: sunscreen.slug,
            productImage: sunscreen.image,
            unitPrice: sunscreen.price,
            quantity: 2,
            lineTotal: sunscreen.price * 2,
          },
        ]);
        await db.insert(payments).values({
          orderId: ord2.id,
          provider: 'cod',
          mode: 'live',
          transactionId: '',
          providerRef: 'ZOR-2026-00002',
          amount: ord2.totalAmount,
          currency: 'BDT',
          status: 'unpaid',
          rawMeta: 'Awaiting Cash on Delivery',
        });
      }
    }
  }
}
