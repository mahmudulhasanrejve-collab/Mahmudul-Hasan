import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { Product, Review } from '../types/store';
import { formatBDT } from '../utils/commerce';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    recordViewed,
    recentlyViewed,
    authToken,
    user,
    lang,
    t,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeInfoTab, setActiveInfoTab] = useState<'ingredients' | 'benefits' | 'instructions'>(
    'benefits'
  );

  // Review form
  const [reviewerName, setReviewerName] = useState(user?.fullName || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Not found'))))
      .then((data: { product: Product; reviews: Review[]; related: Product[] }) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews);
        setRelated(data.related);
        setActiveImg(0);
        setQuantity(1);
        recordViewed(data.product);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, recordViewed]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#DFE7DC]/40 animate-pulse" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 bg-[#DFE7DC]/40 w-2/3 animate-pulse" />
            <div className="h-6 bg-[#DFE7DC]/40 w-1/3 animate-pulse" />
            <div className="h-32 bg-[#DFE7DC]/40 animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#202C25]">Product Not Found</h1>
        <p className="text-sm text-[#202C25]/70">
          This skincare formulation could not be found in our catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="bg-[#344D3E] text-[#F8F6F0] px-6 py-3 text-sm font-medium"
        >
          Return to Catalog
        </button>
      </main>
    );
  }

  const images = product.images.length
    ? product.images
    : [
        {
          id: 0,
          productId: product.id,
          url: '/src/assets/images/product_serum_dropper_1796650960135.jpg',
          altText: product.name,
          sortOrder: 0,
        },
      ];

  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.regularPrice;
  const isWishlisted = wishlistIds.includes(product.id);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || comment.trim().length < 4) {
      showToast('Please enter your name and review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.slug)}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ reviewerName, rating, comment }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (res.ok && data.review) {
        setReviews((prev) => [data.review!, ...prev]);
        setComment('');
        showToast('Thank you for sharing your review.');
      } else {
        showToast(data.error || 'Could not submit review.');
      }
    } catch {
      showToast('Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-20">
      <div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#202C25]/65 hover:text-[#344D3E] mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </button>

        {/* Contiguous PDP Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="aspect-[4/3] bg-[#FFFFFF] border border-[#202C25]/10 overflow-hidden">
              <img
                src={images[activeImg]?.url}
                alt={images[activeImg]?.altText || product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`aspect-[4/3] border overflow-hidden ${
                      activeImg === idx ? 'border-[#344D3E] ring-1 ring-[#344D3E]' : 'border-[#202C25]/15'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.altText || `${product.name} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Module Right */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2 border-b border-[#202C25]/10 pb-6">
              <p className="text-xs uppercase tracking-[0.16em] text-[#B59A6A]">
                {product.categoryName} · {product.size} · {product.isDemo ? t.demoNotice : product.sku}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl text-[#202C25]">
                {lang === 'bn' ? product.nameBn : product.name}
              </h1>
              <div className="flex items-center gap-3 pt-1">
                <div className="flex items-center gap-1 text-[#B59A6A]">
                  <Star className="w-4 h-4 fill-[#B59A6A]" />
                  <span className="text-sm font-medium text-[#202C25] tabular-nums">{avgRating}</span>
                </div>
                <span className="text-xs text-[#202C25]/55">
                  ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
                <span aria-hidden="true" className="text-[#202C25]/30">·</span>
                <span className="text-xs font-medium text-[#344D3E] tabular-nums">
                  {product.stock > 0 ? `${product.stock} in stock` : t.outOfStock}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="font-display text-3xl text-[#202C25]">
                {formatBDT(product.effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-lg text-[#202C25]/45 line-through">
                  {formatBDT(product.regularPrice)}
                </span>
              )}
            </div>

            <p className="text-base text-[#202C25]/80 leading-relaxed">
              {lang === 'bn' ? product.descriptionBn : product.description}
            </p>

            {/* Quantity + Actions */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center border border-[#202C25]/25 bg-[#FFFFFF]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-3 text-[#202C25] hover:bg-[#DFE7DC]/50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-5 text-sm font-medium tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="p-3 text-[#202C25] hover:bg-[#DFE7DC]/50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => addToCart(product, quantity, true)}
                  className="flex-1 min-w-[180px] bg-[#344D3E] text-[#F8F6F0] py-3.5 px-6 text-sm font-medium hover:bg-[#202C25] transition-colors disabled:opacity-40"
                >
                  {t.addToCart}
                </button>

                <button
                  type="button"
                  aria-label="Toggle wishlist"
                  onClick={() => toggleWishlist(product.id)}
                  className="p-3.5 border border-[#202C25]/25 bg-[#FFFFFF] hover:border-[#344D3E]"
                >
                  <Heart
                    className={`w-5 h-5 ${isWishlisted ? 'fill-[#344D3E] text-[#344D3E]' : 'text-[#202C25]'}`}
                  />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, quantity, false);
                  navigate('/checkout');
                }}
                className="w-full border border-[#344D3E] text-[#344D3E] py-3.5 text-sm font-medium hover:bg-[#344D3E] hover:text-[#F8F6F0] transition-colors disabled:opacity-40"
              >
                {t.buyNow} — {formatBDT(product.effectivePrice * quantity)}
              </button>
            </div>

            {/* Formulation Details Tabs */}
            <div className="pt-6 border-t border-[#202C25]/12">
              <div className="flex gap-6 border-b border-[#202C25]/10 text-sm">
                <button
                  type="button"
                  onClick={() => setActiveInfoTab('benefits')}
                  className={`pb-3 font-medium border-b-2 transition-colors ${
                    activeInfoTab === 'benefits'
                      ? 'border-[#344D3E] text-[#344D3E]'
                      : 'border-transparent text-[#202C25]/60 hover:text-[#202C25]'
                  }`}
                >
                  Benefits
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInfoTab('ingredients')}
                  className={`pb-3 font-medium border-b-2 transition-colors ${
                    activeInfoTab === 'ingredients'
                      ? 'border-[#344D3E] text-[#344D3E]'
                      : 'border-transparent text-[#202C25]/60 hover:text-[#202C25]'
                  }`}
                >
                  Formulation Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInfoTab('instructions')}
                  className={`pb-3 font-medium border-b-2 transition-colors ${
                    activeInfoTab === 'instructions'
                      ? 'border-[#344D3E] text-[#344D3E]'
                      : 'border-transparent text-[#202C25]/60 hover:text-[#202C25]'
                  }`}
                >
                  How to Use
                </button>
              </div>
              <div className="py-5 text-sm text-[#202C25]/80 leading-relaxed">
                {activeInfoTab === 'benefits' && <p>{product.benefits}</p>}
                {activeInfoTab === 'ingredients' && <p>{product.ingredients}</p>}
                {activeInfoTab === 'instructions' && <p>{product.instructions}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="pt-12 border-t border-[#202C25]/12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl text-[#202C25]">Customer Reviews</h2>
          <p className="text-sm text-[#202C25]/70">
            Share your skincare ritual experience with {product.name}.
          </p>
          <form onSubmit={handleReviewSubmit} className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4">
            <div>
              <label htmlFor="rev-name" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Your Name
              </label>
              <input
                id="rev-name"
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="e.g. Nusrat Jahan"
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm focus:outline-none focus:border-[#344D3E]"
              />
            </div>
            <div>
              <label htmlFor="rev-rating" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Rating
              </label>
              <select
                id="rev-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm bg-[#FFFFFF] focus:outline-none focus:border-[#344D3E]"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label htmlFor="rev-comment" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Your Experience
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How did this feel in your daily routine?"
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm focus:outline-none focus:border-[#344D3E]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium hover:bg-[#202C25] transition-colors disabled:opacity-50"
            >
              {submittingReview ? 'Posting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-8 text-sm text-[#202C25]/65">
              No reviews yet. Be the first to share your thoughts.
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#202C25]">{rev.reviewerName}</p>
                  <div className="flex items-center gap-1 text-[#B59A6A]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#B59A6A]" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#202C25]/80 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-12 border-t border-[#202C25]/12 space-y-6">
          <h2 className="font-display text-2xl sm:text-3xl text-[#202C25]">
            Pairs Well With
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.filter((r) => r.id !== product.id).length > 0 && (
        <section className="pt-12 border-t border-[#202C25]/12 space-y-6">
          <h2 className="font-display text-2xl text-[#202C25]">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewed
              .filter((r) => r.id !== product.id)
              .slice(0, 4)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        </section>
      )}
    </main>
  );
}
