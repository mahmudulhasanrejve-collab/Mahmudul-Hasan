import React, { useMemo, useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/commerce';

export function Navbar() {
  const {
    route,
    navigate,
    lang,
    setLang,
    t,
    config,
    products,
    cartCount,
    setCartOpen,
    user,
  } = useStore();

  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const announcementText =
    lang === 'bn'
      ? config?.settings?.announcementBn ||
        '৳৩,৫০০-এর বেশি অর্ডারে সারা বাংলাদেশে ফ্রি ডেলিভারি · কোড ZORA10'
      : config?.settings?.announcementEn ||
        'Complimentary delivery across Bangladesh on orders over ৳3,500 · Use code ZORA10';

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const navItems = [
    { label: t.navShop, path: '/shop' },
    { label: t.navCollections, path: '/shop?category=special-collections' },
    { label: t.navTrack, path: '/track' },
    { label: t.navStory, path: '/about' },
    { label: t.navAdmin, path: '/admin' },
  ];

  const handleLinkClick = (path: string) => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    navigate(path);
  };

  return (
    <div className="sticky top-0 z-40 bg-[#F8F6F0]/95 backdrop-blur-md border-b border-[#202C25]/10 no-print">
      {announcementVisible && (
        <div className="bg-[#344D3E] text-[#F8F6F0] px-4 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate font-normal tracking-wide">{announcementText}</p>
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`whitespace-nowrap shrink-0 transition-opacity ${
                    lang === 'en' ? 'underline underline-offset-4 font-semibold' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  EN
                </button>
                <span aria-hidden="true" className="opacity-40">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`whitespace-nowrap shrink-0 transition-opacity ${
                    lang === 'bn' ? 'underline underline-offset-4 font-semibold' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setAnnouncementVisible(false)}
                className="p-0.5 hover:opacity-75 transition-opacity"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 md:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-1.5 -ml-1.5 text-[#202C25] hover:text-[#344D3E]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/');
            }}
            className="font-display text-lg sm:text-2xl tracking-[0.16em] sm:tracking-[0.22em] font-semibold text-[#202C25] whitespace-nowrap shrink-0"
          >
            ZORAVELLE
          </a>
        </div>

        {/* Zone 2: Concise Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#202C25]/80">
          {navItems.map((item) => {
            const active = route === item.path.split('?')[0];
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b ${
                  active
                    ? 'text-[#344D3E] border-[#344D3E]'
                    : 'border-transparent hover:text-[#344D3E] hover:border-[#344D3E]/40'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Action Zone */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-2 text-[#202C25] hover:text-[#344D3E] transition-colors"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            aria-label={user ? `Account: ${user.fullName}` : 'Customer account'}
            onClick={() => handleLinkClick('/account')}
            className="p-2 text-[#202C25] hover:text-[#344D3E] transition-colors"
          >
            <User className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#344D3E] text-[#F8F6F0] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-sm hover:bg-[#202C25] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              {t.bag} ({cartCount})
            </span>
          </button>
        </div>
      </header>

      {/* Search Bar Drawer */}
      {searchOpen && (
        <div className="border-t border-[#202C25]/10 bg-[#FFFFFF] px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-3xl mx-auto relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLinkClick(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
              }}
              className="flex items-center gap-3 border-b border-[#202C25]/25 pb-2"
            >
              <Search className="w-4 h-4 text-[#202C25]/50 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search serums, cleansers, sunscreens..."
                className="w-full bg-transparent text-sm text-[#202C25] placeholder:text-[#202C25]/45 focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="text-xs font-medium uppercase tracking-wider text-[#344D3E] hover:underline whitespace-nowrap shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[#202C25]/60 hover:text-[#202C25]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="mt-3 divide-y divide-[#202C25]/10">
                {suggestions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleLinkClick(`/product/${p.slug}`)}
                    className="w-full flex items-center justify-between py-2.5 px-2 text-left hover:bg-[#F8F6F0] transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#202C25]">{p.name}</p>
                      <p className="text-xs text-[#202C25]/60">
                        {p.categoryName} · {p.size}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[#344D3E]">
                      {formatBDT(p.effectivePrice)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#202C25]/10 bg-[#F8F6F0] px-6 py-5 space-y-3">
          {navItems.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.path);
              }}
              className="block py-2 text-base font-medium text-[#202C25] border-b border-[#202C25]/10"
            >
              {item.label}
            </a>
          ))}
          <a
            href="/account"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/account');
            }}
            className="block py-2 text-base font-medium text-[#344D3E]"
          >
            {user ? `Account (${user.fullName})` : 'Customer Account / Sign In'}
          </a>
        </div>
      )}
    </div>
  );
}
