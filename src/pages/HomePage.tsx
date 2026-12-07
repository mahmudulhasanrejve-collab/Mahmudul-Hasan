import React, { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

const HERO_IMG = '/src/assets/images/hero_zoravelle_sanctuary_1796650959593.jpg';
const IMG_SERUM = '/src/assets/images/product_serum_dropper_1796650960135.jpg';
const IMG_CREAM = '/src/assets/images/product_cream_jar_1796650960485.jpg';
const IMG_CLEANSER = '/src/assets/images/product_pump_cleanser_1796650960496.jpg';
const IMG_SUNSCREEN = '/src/assets/images/product_sunscreen_tube_1796650961105.jpg';
const IMG_TONER = '/src/assets/images/product_toner_bottle_1796650961442.jpg';

export function HomePage() {
  const { products, config, navigate, lang, t, loadingCatalog } = useStore();
  const [activeTab, setActiveTab] = useState<'featured' | 'bestseller' | 'new'>('featured');

  const heroHeadline = config?.settings?.heroHeadline || t.heroHeadline;
  const heroSub = lang === 'bn' ? t.heroSubcopy : config?.settings?.heroSubheadline || t.heroSubcopy;
  const promoTitle = config?.settings?.promoBannerTitle || 'The Monsoon Hydration Ritual';
  const promoSub =
    config?.settings?.promoBannerSubtitle ||
    'Layer our Hydrating Face Toner and Hydra Moisturizer for featherlight barrier comfort. Enjoy 10% off with ZORA10.';

  const curatedProducts = products.filter((p) => {
    if (activeTab === 'featured') return p.isFeatured;
    if (activeTab === 'bestseller') return p.isBestSeller;
    return p.isNewArrival;
  }).slice(0, 6);

  const displayCategories = (config?.categories || []).slice(0, 8);

  const testimonials = [
    {
      name: 'Tasnim Rahman',
      role: 'Architect · Gulshan, Dhaka',
      quote:
        'After switching to the Radiance Face Serum (Demo) and Daily Sunscreen (Demo), my morning routine takes two minutes and feels weightless even in Dhaka humidity.',
    },
    {
      name: 'Farhana Chowdhury',
      role: 'Creative Director · Khulshi, Chattogram',
      quote:
        'Ordering with Cash on Delivery was effortless, the frosted glass presentation feels genuinely international, and my skin stays hydrated from morning to evening.',
    },
    {
      name: 'Nusrat Jahan',
      role: 'Educator · Dhanmondi, Dhaka',
      quote:
        'The Gentle Face Cleanser leaves zero tightness after rinsing. It has become my quiet ten-minute ritual at the end of every workday.',
    },
  ];

  const galleryFrames = [
    { src: IMG_SERUM, caption: 'Morning Luminosity Drops' },
    { src: IMG_CREAM, caption: 'Barrier Moisture Silk' },
    { src: IMG_CLEANSER, caption: 'Calm Botanical Cleanse' },
    { src: IMG_TONER, caption: 'Dewy Essence Prep' },
    { src: IMG_SUNSCREEN, caption: 'Zero-Cast Daily Shield' },
  ];

  return (
    <main>
      {/* 1. Full-Width Luxury Hero */}
      <section className="relative bg-[#202C25] text-[#F8F6F0] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="ZORAVELLE luxury botanical skincare bottles on warm travertine stone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#202C25]/92 via-[#202C25]/70 to-[#202C25]/35 sm:via-[#202C25]/55 sm:to-[#202C25]/15" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <div className="max-w-xl space-y-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B59A6A]">
              {t.heroKicker}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight text-balance">
              {heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[#DFE7DC]/90 leading-relaxed max-w-lg">
              {heroSub}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2.5 bg-[#F8F6F0] text-[#202C25] px-7 py-3.5 text-sm font-medium hover:bg-[#B59A6A] transition-colors whitespace-nowrap"
              >
                <span>{t.shopNow}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop?category=special-collections')}
                className="inline-flex items-center gap-2 border border-[#F8F6F0]/55 text-[#F8F6F0] px-7 py-3.5 text-sm font-medium hover:bg-[#F8F6F0]/10 transition-colors whitespace-nowrap"
              >
                {t.exploreCollection}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Curated Products (Featured / Best Sellers / New Arrivals) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#202C25]/12">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A] mb-2">
              Curated Formulations · Demo Showcase
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#202C25]">
              The Signature Edit
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#DFE7DC]/55 border border-[#202C25]/10 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('featured')}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'featured'
                  ? 'bg-[#344D3E] text-[#F8F6F0]'
                  : 'text-[#202C25]/75 hover:text-[#202C25]'
              }`}
            >
              {t.featuredTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bestseller')}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'bestseller'
                  ? 'bg-[#344D3E] text-[#F8F6F0]'
                  : 'text-[#202C25]/75 hover:text-[#202C25]'
              }`}
            >
              {t.bestSellerTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'new'
                  ? 'bg-[#344D3E] text-[#F8F6F0]'
                  : 'text-[#202C25]/75 hover:text-[#202C25]'
              }`}
            >
              {t.newArrivalTab}
            </button>
          </div>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mt-10">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 bg-[#DFE7DC]/35 animate-pulse border border-[#202C25]/10" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mt-10">
            {curatedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 border border-[#344D3E] text-[#344D3E] px-7 py-3 text-sm font-medium hover:bg-[#344D3E] hover:text-[#F8F6F0] transition-colors"
          >
            <span>View Complete Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3. Shop by Category + Exclusive Promotional Banner */}
      <section className="bg-[#DFE7DC]/45 border-y border-[#202C25]/10 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#344D3E] mb-2">
                  Skincare Rituals
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#202C25]">
                  {t.shopByCategory}
                </h2>
              </div>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
                className="text-sm font-medium text-[#344D3E] hover:underline whitespace-nowrap"
              >
                All 12 Categories
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {displayCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/shop?category=${cat.slug}`)}
                  className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 text-left hover:border-[#344D3E] transition-colors group"
                >
                  <p className="font-display text-lg text-[#202C25] group-hover:text-[#344D3E] transition-colors">
                    {lang === 'bn' ? cat.nameBn : cat.name}
                  </p>
                  <p className="text-xs text-[#202C25]/60 mt-1.5 line-clamp-2">
                    {cat.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {config?.settings?.promoBannerActive !== 'false' && (
            <div className="bg-[#344D3E] text-[#F8F6F0] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">
                  Seasonal Offer · Dhaka & Nationwide
                </p>
                <h3 className="font-display text-2xl sm:text-3xl text-balance">
                  {promoTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#DFE7DC]/85 max-w-2xl leading-relaxed">
                  {promoSub}
                </p>
              </div>
              <div className="lg:col-span-4 lg:text-right">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="bg-[#F8F6F0] text-[#202C25] px-7 py-3.5 text-sm font-medium hover:bg-[#B59A6A] transition-colors whitespace-nowrap"
                >
                  Shop the Ritual
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Brand Story + Testimonials + Editorial Beauty Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6">
            <img
              src={IMG_CLEANSER}
              alt="ZORAVELLE frosted sage glass skincare vessel on limestone"
              referrerPolicy="no-referrer"
              className="w-full h-80 lg:h-full object-cover border border-[#202C25]/10"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">
              Maison ZORAVELLE
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#202C25] text-balance">
              {t.brandStoryHeading}
            </h2>
            <p className="text-base text-[#202C25]/80 leading-relaxed">
              {t.brandStoryBody}
            </p>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#202C25]/12">
              <div>
                <p className="font-display text-2xl text-[#344D3E] tabular-nums">64</p>
                <p className="text-xs text-[#202C25]/65 mt-1">Districts Served</p>
              </div>
              <div>
                <p className="font-display text-2xl text-[#344D3E] tabular-nums">12</p>
                <p className="text-xs text-[#202C25]/65 mt-1">Ritual Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl text-[#344D3E] tabular-nums">COD + Digital</p>
                <p className="text-xs text-[#202C25]/65 mt-1">bKash & Nagad</p>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="text-sm font-medium text-[#344D3E] underline underline-offset-4 hover:text-[#202C25]"
              >
                Read Our Story
              </button>
            </div>
          </div>
        </div>

        {/* Testimonials */}
        <div>
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A] mb-2">
              Client Reflections
            </p>
            <h2 className="font-display text-3xl text-[#202C25]">{t.testimonialsHeading}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <div
                key={item.name}
                className="bg-[#FFFFFF] border border-[#202C25]/10 p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-[#B59A6A]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-[#B59A6A]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#202C25]/85 leading-relaxed">
                    "{item.quote}"
                  </p>
                </div>
                <div className="pt-4 border-t border-[#202C25]/10">
                  <p className="text-sm font-medium text-[#202C25]">{item.name}</p>
                  <p className="text-xs text-[#202C25]/55 mt-0.5">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instagram-inspired Editorial Beauty Gallery */}
        <div>
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A] mb-2">
                {config?.settings?.instagramHandle || '@zoravelle.bd'}
              </p>
              <h2 className="font-display text-3xl text-[#202C25]">{t.galleryHeading}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-medium text-[#344D3E] hover:underline whitespace-nowrap"
            >
              Shop Featured Looks
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {galleryFrames.map((frame) => (
              <button
                key={frame.caption}
                type="button"
                onClick={() => navigate('/shop')}
                className="group text-left bg-[#FFFFFF] border border-[#202C25]/10 overflow-hidden"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={frame.src}
                    alt={frame.caption}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="px-3 py-2.5 text-xs text-[#202C25]/75 truncate">
                  {frame.caption}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
