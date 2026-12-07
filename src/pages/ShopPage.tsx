import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/commerce';

export function ShopPage() {
  const { products, config, loadingCatalog, lang } = useStore();

  const initialParams = new URLSearchParams(window.location.search);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialParams.get('category') || 'all'
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialParams.get('search') || '');
  const [sortBy, setSortBy] = useState<string>('featured');
  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(9);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSelectedCategory(params.get('category') || 'all');
    if (params.get('search')) {
      setSearchQuery(params.get('search') || '');
    }
  }, [window.location.search]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categorySlug === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    list = list.filter((p) => p.effectivePrice <= maxPrice);

    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.effectivePrice - a.effectivePrice);
    } else if (sortBy === 'popular') {
      list.sort((a, b) => b.salesCount - a.salesCount);
    } else if (sortBy === 'newest') {
      list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || b.id - a.id);
    } else {
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.salesCount - a.salesCount);
    }

    return list;
  }, [inStockOnly, maxPrice, products, searchQuery, selectedCategory, sortBy]);

  const categories = config?.categories || [];
  const visibleProducts = filteredProducts.slice(0, visibleCount);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="border-b border-[#202C25]/12 pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A] mb-2">
            ZORAVELLE Apothecary · Demo Collection
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#202C25]">
            Skincare Catalog
          </h1>
          <p className="text-sm text-[#202C25]/65 mt-2">
            Showing <span className="tabular-nums font-medium">{filteredProducts.length}</span> curated formulations
          </p>
        </div>

        {/* Search + Sort Bar */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#202C25]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Filter products by keyword"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(9);
              }}
              placeholder="Search products..."
              className="w-full bg-[#FFFFFF] border border-[#202C25]/15 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
            />
          </div>
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#FFFFFF] border border-[#202C25]/15 px-3 py-2.5 text-sm text-[#202C25] focus:outline-none focus:border-[#344D3E]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Sort: Popularity</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category & Price Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-8">
          <div>
            <h2 className="text-xs uppercase tracking-[0.16em] text-[#202C25]/60 font-semibold mb-3">
              Categories
            </h2>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setVisibleCount(9);
                }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#344D3E] text-[#F8F6F0] font-medium'
                    : 'text-[#202C25]/80 hover:bg-[#DFE7DC]/50'
                }`}
              >
                All Formulations
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setVisibleCount(9);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                    selectedCategory === cat.slug
                      ? 'bg-[#344D3E] text-[#F8F6F0] font-medium'
                      : 'text-[#202C25]/80 hover:bg-[#DFE7DC]/50'
                  }`}
                >
                  {lang === 'bn' ? cat.nameBn : cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-[#202C25]/12 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="price-range" className="uppercase tracking-[0.16em] text-[#202C25]/60 font-semibold">
                Max Price
              </label>
              <span className="font-medium tabular-nums text-[#344D3E]">
                {formatBDT(maxPrice)}
              </span>
            </div>
            <input
              id="price-range"
              type="range"
              min={500}
              max={6000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#344D3E]"
            />

            <label className="flex items-center gap-2.5 text-sm text-[#202C25] pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#344D3E] w-4 h-4"
              />
              <span>In stock only</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setMaxPrice(6000);
                setInStockOnly(false);
                setSortBy('featured');
              }}
              className="text-xs text-[#344D3E] underline underline-offset-4 hover:text-[#202C25]"
            >
              Reset all filters
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-96 bg-[#DFE7DC]/35 animate-pulse border border-[#202C25]/10" />
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-12 text-center space-y-4">
              <p className="font-display text-2xl text-[#202C25]">No formulations matched your filters.</p>
              <p className="text-sm text-[#202C25]/65">
                Try clearing your search query or adjusting the category and price range.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setMaxPrice(6000);
                  setInStockOnly(false);
                }}
                className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 6)}
                    className="border border-[#344D3E] text-[#344D3E] px-8 py-3 text-sm font-medium hover:bg-[#344D3E] hover:text-[#F8F6F0] transition-colors"
                  >
                    Load More ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
