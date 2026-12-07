import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { formatBDT } from '../utils/commerce';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, wishlistIds, toggleWishlist, lang, t } = useStore();
  const [imgError, setImgError] = useState(false);

  const primaryImage = product.images[0]?.url;
  const isWishlisted = wishlistIds.includes(product.id);
  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.regularPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.regularPrice - product.discountPrice!) / product.regularPrice) * 100)
    : 0;

  const kickerParts = [lang === 'bn' ? product.categoryNameBn || product.categoryName : product.categoryName];
  if (hasDiscount) {
    kickerParts.push(`Save ${discountPct}%`);
  } else if (product.isBestSeller) {
    kickerParts.push('Best Seller');
  } else if (product.isNewArrival) {
    kickerParts.push('New Arrival');
  }

  return (
    <article className="group bg-[#FFFFFF] border border-[#202C25]/10 flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] bg-[#DFE7DC]/35 overflow-hidden">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="block w-full h-full"
        >
          {primaryImage && !imgError ? (
            <img
              src={primaryImage}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F8F6F0] to-[#DFE7DC]">
              <span className="font-display text-lg text-[#344D3E] tracking-wide">
                ZORAVELLE
              </span>
              <span className="text-xs text-[#202C25]/60 mt-1">{product.size}</span>
            </div>
          )}
        </a>

        <button
          type="button"
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={() => toggleWishlist(product.id)}
          className="absolute top-3 right-3 p-2 bg-[#F8F6F0]/90 text-[#202C25] hover:text-[#344D3E] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#344D3E] text-[#344D3E]' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#202C25]/60">
            {kickerParts.join(' · ')}
          </p>
          <h3 className="text-base font-medium text-[#202C25] leading-snug">
            <a
              href={`/product/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/product/${product.slug}`);
              }}
              className="hover:text-[#344D3E] transition-colors"
            >
              {lang === 'bn' ? product.nameBn : product.name}
            </a>
          </h3>
          <p className="text-xs text-[#202C25]/55">
            {product.size} · {product.stock > 0 ? t.inStock : t.outOfStock}
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#202C25]/8">
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-base font-semibold text-[#202C25]">
              {formatBDT(product.effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#202C25]/45 line-through">
                {formatBDT(product.regularPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1, true)}
            className="w-full py-2.5 px-4 text-xs font-medium uppercase tracking-[0.12em] bg-[#344D3E] text-[#F8F6F0] hover:bg-[#202C25] transition-colors disabled:bg-[#202C25]/25 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {product.stock > 0 ? t.addToCart : t.outOfStock}
          </button>
        </div>
      </div>
    </article>
  );
}
