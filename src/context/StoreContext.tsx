import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  CartItem,
  Category,
  Product,
  StorefrontConfig,
  UserProfile,
} from '../types/store';

interface StoreContextValue {
  route: string;
  navigate: (path: string) => void;
  lang: Language;
  setLang: (l: Language) => void;
  t: Record<keyof (typeof TRANSLATIONS)['en'], string>;
  config: StorefrontConfig | null;
  products: Product[];
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  recentlyViewed: Product[];
  recordViewed: (product: Product) => void;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  user: UserProfile | null;
  authToken: string | null;
  setSessionAuth: (token: string, user: UserProfile) => void;
  signInWithGoogle: () => Promise<UserProfile>;
  logout: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'zoravelle_cart_v1';
const RECENT_STORAGE_KEY = 'zoravelle_recent_v1';
const WISHLIST_LOCAL_KEY = 'zoravelle_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [lang, setLang] = useState<Language>('en');
  const [config, setConfig] = useState<StorefrontConfig | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [recentSlugs, setRecentSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  // Auth token kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_LOCAL_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [cfgRes, prodRes] = await Promise.all([
        fetch('/api/storefront/config'),
        fetch('/api/products'),
      ]);
      if (cfgRes.ok) {
        const cfgData = (await cfgRes.json()) as StorefrontConfig;
        setConfig(cfgData);
      }
      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as { products: Product[] };
        setProducts(prodData.products);
      }
    } catch (err) {
      console.error('Failed to load storefront catalog:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const setSessionAuth = useCallback((token: string, nextUser: UserProfile) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await cred.user.getIdToken();
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) {
      throw new Error('Unable to verify Google account with ZORAVELLE server.');
    }
    const data = (await res.json()) as { user: UserProfile };
    setAuthToken(idToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore if signed in via custom session
    }
    setAuthToken(null);
    setUser(null);
    showToast('Signed out.');
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, qty = 1, openDrawer = true) => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        const primaryImg =
          product.images[0]?.url || '/src/assets/images/product_serum_dropper_1796650960135.jpg';
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + qty);
          return prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: nextQty, stock: product.stock } : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            nameBn: product.nameBn,
            size: product.size,
            unitPrice: product.effectivePrice,
            regularPrice: product.regularPrice,
            image: primaryImg,
            stock: product.stock,
            quantity: Math.min(product.stock, Math.max(1, qty)),
          },
        ];
      });
      if (openDrawer) {
        setCartOpen(true);
      } else {
        showToast(`${product.name} added to your bag.`);
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: number, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(i.stock, qty) } : i
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const recordViewed = useCallback((product: Product) => {
    setRecentSlugs((prev) => {
      const next = [product.slug, ...prev.filter((s) => s !== product.slug)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      if (authToken && user && user.id > 0) {
        try {
          await fetch('/api/account/wishlist/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ productId }),
          });
        } catch {
          // ignore network error
        }
      }
      showToast(exists ? 'Removed from wishlist.' : 'Saved to your wishlist.');
    },
    [authToken, showToast, user, wishlistIds]
  );

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const recentlyViewed = recentSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));

  const value: StoreContextValue = {
    route,
    navigate,
    lang,
    setLang,
    t: TRANSLATIONS[lang],
    config,
    products,
    loadingCatalog,
    refreshCatalog,
    cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartCount,
    cartSubtotal,
    recentlyViewed,
    recordViewed,
    wishlistIds,
    toggleWishlist,
    user,
    authToken,
    setSessionAuth,
    signInWithGoogle,
    logout,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
