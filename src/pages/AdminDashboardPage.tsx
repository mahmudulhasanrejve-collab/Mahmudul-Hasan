import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  LogOut,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderRecord, Product, UserProfile } from '../types/store';
import { formatBDT, ORDER_STATUSES, PAYMENT_STATUSES } from '../utils/commerce';

const PRESET_IMAGES = [
  { label: 'Serum Dropper', url: '/src/assets/images/product_serum_dropper_1796650960135.jpg' },
  { label: 'Cream Jar', url: '/src/assets/images/product_cream_jar_1796650960485.jpg' },
  { label: 'Pump Cleanser', url: '/src/assets/images/product_pump_cleanser_1796650960496.jpg' },
  { label: 'Sunscreen Tube', url: '/src/assets/images/product_sunscreen_tube_1796650961105.jpg' },
  { label: 'Toner Bottle', url: '/src/assets/images/product_toner_bottle_1796650961442.jpg' },
];

interface AdminOverviewData {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingOrders: number;
    completedOrders: number;
    dailySales: number;
    monthlySales: number;
  };
  revenueSeries: Array<{ date: string; amount: number }>;
  bestSellingProducts: Array<{
    id: number;
    name: string;
    salesCount: number;
    stock: number;
    price: number;
  }>;
  coupons: Array<{
    id: number;
    code: string;
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
    maxDiscount: number | null;
    isActive: boolean;
    usageCount: number;
  }>;
  reviews: Array<{
    id: number;
    productId: number;
    reviewerName: string;
    rating: number;
    comment: string;
    isApproved: boolean;
  }>;
  subscribers: Array<{ id: number; email: string; createdAt: string }>;
  customers: Array<{
    id: number;
    email: string;
    fullName: string;
    phone: string | null;
    role: string;
    createdAt: string;
    orderCount: number;
  }>;
  settings: Record<string, string>;
}

export function AdminDashboardPage() {
  const {
    user,
    authToken,
    setSessionAuth,
    signInWithGoogle,
    logout,
    products,
    config,
    refreshCatalog,
    showToast,
  } = useStore();

  const [setupState, setSetupState] = useState<{
    envConfigured: boolean;
    bootstrapClaimed: boolean;
    needsSetup: boolean;
  } | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'products' | 'categories' | 'orders' | 'customers' | 'marketing'
  >('overview');

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pNameBn, setPNameBn] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pCatId, setPCatId] = useState<string>('');
  const [pPrice, setPPrice] = useState('1850');
  const [pDiscount, setPDiscount] = useState('');
  const [pSize, setPSize] = useState('30 ml');
  const [pStock, setPStock] = useState('25');
  const [pSku, setPSku] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pIngredients, setPIngredients] = useState('');
  const [pBenefits, setPBenefits] = useState('');
  const [pInstructions, setPInstructions] = useState('');
  const [pImageUrl, setPImageUrl] = useState(PRESET_IMAGES[0].url);
  const [pFeatured, setPFeatured] = useState(true);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pNewArrival, setPNewArrival] = useState(true);

  // Category state
  const [catName, setCatName] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);

  // Coupon form
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'fixed'>('percent');
  const [cValue, setCValue] = useState('10');
  const [cMin, setCMin] = useState('1000');

  // Settings form
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  const isAdmin = Boolean(user && authToken && user.role === 'admin');

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data) => setSetupState(data))
      .catch(() => {});
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!authToken || !isAdmin) return;
    try {
      const [ovRes, ordRes] = await Promise.all([
        fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(
          `/api/admin/orders?status=${encodeURIComponent(orderStatusFilter)}&search=${encodeURIComponent(
            orderSearch
          )}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        ),
      ]);
      if (ovRes.ok) {
        const ovData = (await ovRes.json()) as AdminOverviewData;
        setOverview(ovData);
        setSettingsForm(ovData.settings);
      }
      if (ordRes.ok) {
        const ordData = (await ordRes.json()) as { orders: OrderRecord[] };
        setOrders(ordData.orders);
      }
    } catch {
      showToast('Failed to load admin data.');
    }
  }, [authToken, isAdmin, orderSearch, orderStatusFilter, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleAdminBootstrapOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = setupState?.needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setSessionAuth(data.token, data.user);
      setAdminPassword('');
      showToast('Administrator session active.');
    } catch {
      setAuthError('Unable to reach server.');
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setAuthError(null);
    try {
      const u = await signInWithGoogle();
      if (u.role !== 'admin') {
        setAuthError('This Google account does not have Administrator privileges.');
      } else {
        showToast('Signed in as Administrator.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const openNewProductForm = () => {
    setEditingProduct(null);
    setPName('');
    setPNameBn('');
    setPSlug('');
    setPCatId(String(config?.categories[0]?.id || ''));
    setPPrice('1850');
    setPDiscount('');
    setPSize('30 ml');
    setPStock('25');
    setPSku(`ZOR-${Date.now().toString().slice(-4)}`);
    setPDesc('');
    setPIngredients('Demo botanical essence profile.');
    setPBenefits('Supports daily hydration and luminous skin texture.');
    setPInstructions('Apply gently to clean skin morning and night.');
    setPImageUrl(PRESET_IMAGES[0].url);
    setPFeatured(true);
    setPBestSeller(false);
    setPNewArrival(true);
    setShowProductForm(true);
  };

  const openEditProductForm = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPNameBn(p.nameBn);
    setPSlug(p.slug);
    setPCatId(String(p.categoryId || ''));
    setPPrice(String(p.regularPrice));
    setPDiscount(p.discountPrice ? String(p.discountPrice) : '');
    setPSize(p.size);
    setPStock(String(p.stock));
    setPSku(p.sku);
    setPDesc(p.description);
    setPIngredients(p.ingredients);
    setPBenefits(p.benefits);
    setPInstructions(p.instructions);
    setPImageUrl(p.images[0]?.url || PRESET_IMAGES[0].url);
    setPFeatured(p.isFeatured);
    setPBestSeller(p.isBestSeller);
    setPNewArrival(p.isNewArrival);
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const payload = {
      categoryId: pCatId ? Number(pCatId) : null,
      name: pName,
      nameBn: pNameBn || pName,
      slug: pSlug,
      description: pDesc,
      descriptionBn: pDesc,
      regularPrice: Number(pPrice),
      discountPrice: pDiscount ? Number(pDiscount) : null,
      size: pSize,
      ingredients: pIngredients,
      benefits: pBenefits,
      instructions: pInstructions,
      stock: Number(pStock),
      sku: pSku,
      isFeatured: pFeatured,
      isBestSeller: pBestSeller,
      isNewArrival: pNewArrival,
      imageUrls: [pImageUrl],
    };

    const url = editingProduct
      ? `/api/admin/products/${editingProduct.id}`
      : '/api/admin/products';
    const method = editingProduct ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setShowProductForm(false);
      await refreshCatalog();
      await loadAdminData();
      showToast(editingProduct ? 'Product updated.' : 'Product added.');
    } else {
      const err = await res.json();
      showToast(err.error || 'Could not save product.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await refreshCatalog();
      await loadAdminData();
      showToast('Product deleted.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const url = editingCatId
      ? `/api/admin/categories/${editingCatId}`
      : '/api/admin/categories';
    const method = editingCatId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: catName,
        nameBn: catNameBn || catName,
        slug: catSlug,
        description: catDesc,
      }),
    });
    if (res.ok) {
      setCatName('');
      setCatNameBn('');
      setCatSlug('');
      setCatDesc('');
      setEditingCatId(null);
      await refreshCatalog();
      showToast(editingCatId ? 'Category updated.' : 'Category created.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!authToken) return;
    await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshCatalog();
    showToast('Category removed.');
  };

  const handleUpdateOrder = async (
    orderId: number,
    orderStatus?: string,
    paymentStatus?: string
  ) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ orderStatus, paymentStatus }),
    });
    if (res.ok) {
      await loadAdminData();
      showToast('Order updated.');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        code: cCode,
        discountType: cType,
        discountValue: Number(cValue),
        minOrderAmount: Number(cMin),
      }),
    });
    if (res.ok) {
      setCCode('');
      await loadAdminData();
      showToast('Coupon created.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      await refreshCatalog();
      await loadAdminData();
      showToast('Storefront settings saved.');
    }
  };

  if (!isAdmin) {
    return (
      <main className="max-w-md mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-8 space-y-6">
          <div className="text-center space-y-2">
            <Lock className="w-6 h-6 text-[#344D3E] mx-auto" />
            <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">
              Restricted Access
            </p>
            <h1 className="font-display text-3xl text-[#202C25]">
              {setupState?.needsSetup ? 'Claim Admin Access' : 'Admin Console Sign In'}
            </h1>
            <p className="text-xs text-[#202C25]/65">
              {setupState?.needsSetup
                ? 'First-run setup: choose an administrator password (min 8 characters) to lock this console.'
                : 'Authenticate with your administrator passcode or authorized Google account.'}
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminBootstrapOrLogin} className="space-y-4">
            <div>
              <label htmlFor="adm-pass" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                {setupState?.needsSetup ? 'Create Admin Password' : 'Admin Passcode'}
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={setupState?.needsSetup ? 8 : 4}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#344D3E] text-[#F8F6F0] py-3 text-sm font-medium hover:bg-[#202C25]"
            >
              {setupState?.needsSetup ? 'Set Admin Password & Enter' : 'Enter Admin Console'}
            </button>
          </form>

          <div className="border-t border-[#202C25]/10 pt-4">
            <button
              type="button"
              onClick={handleGoogleAdminSignIn}
              className="w-full border border-[#202C25]/25 py-2.5 text-sm font-medium text-[#202C25] hover:bg-[#F8F6F0]"
            >
              Sign in with Authorized Google Account
            </button>
          </div>
        </div>
      </main>
    );
  }

  const maxChartAmount = Math.max(
    1,
    ...(overview?.revenueSeries.map((d) => d.amount) || [1])
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#202C25]/12 pb-6 no-print">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A]">
            ZORAVELLE Operations
          </p>
          <h1 className="font-display text-3xl text-[#202C25]">Admin Console</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#202C25]/65">{user?.email}</span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 border border-[#202C25]/25 px-3.5 py-2 text-xs font-medium hover:bg-[#FFFFFF]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {(
          [
            ['overview', 'Overview & Analytics'],
            ['products', `Products (${products.length})`],
            ['categories', `Categories (${config?.categories.length || 0})`],
            ['orders', `Orders (${orders.length})`],
            ['customers', `Customers (${overview?.customers.length || 0})`],
            ['marketing', 'Coupons, Settings & Gateways'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap ${
              activeTab === key
                ? 'bg-[#344D3E] text-[#F8F6F0]'
                : 'bg-[#FFFFFF] border border-[#202C25]/15 text-[#202C25]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Printable Invoice Overlay */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-[#202C25]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] max-w-2xl w-full p-8 space-y-6 print-only-invoice">
            <div className="flex justify-between items-start border-b border-[#202C25]/15 pb-4">
              <div>
                <p className="font-display text-2xl tracking-[0.2em]">ZORAVELLE</p>
                <p className="text-xs text-[#202C25]/65 mt-1">Dhaka Atelier · Bangladesh</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-semibold text-sm">{invoiceOrder.orderNumber}</p>
                <p>{new Date(invoiceOrder.createdAt).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="uppercase text-[#202C25]/55 mb-1">Bill To</p>
                <p className="font-semibold text-sm">{invoiceOrder.customerName}</p>
                <p>{invoiceOrder.customerPhone}</p>
                <p>
                  {invoiceOrder.deliveryAddress}, {invoiceOrder.upazila}, {invoiceOrder.district}
                </p>
              </div>
              <div className="text-right">
                <p className="uppercase text-[#202C25]/55 mb-1">Payment</p>
                <p className="uppercase font-medium">{invoiceOrder.paymentMethod}</p>
                <p>Status: {invoiceOrder.paymentStatus}</p>
                <p>Order: {invoiceOrder.orderStatus}</p>
              </div>
            </div>

            <table className="w-full text-xs border-t border-b border-[#202C25]/15">
              <thead>
                <tr className="text-left border-b border-[#202C25]/10">
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Unit</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202C25]/10">
                {(invoiceOrder.items || []).map((it) => (
                  <tr key={it.id}>
                    <td className="py-2">{it.productName}</td>
                    <td className="py-2 text-right tabular-nums">{it.quantity}</td>
                    <td className="py-2 text-right tabular-nums">{formatBDT(it.unitPrice)}</td>
                    <td className="py-2 text-right tabular-nums">{formatBDT(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-xs space-y-1 text-right">
              <p>Subtotal: {formatBDT(invoiceOrder.subtotal)}</p>
              <p>Delivery: {formatBDT(invoiceOrder.deliveryCharge)}</p>
              {invoiceOrder.discountAmount > 0 && (
                <p>Discount: -{formatBDT(invoiceOrder.discountAmount)}</p>
              )}
              <p className="text-base font-semibold pt-1">
                Total: {formatBDT(invoiceOrder.totalAmount)}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 bg-[#344D3E] text-[#F8F6F0] px-5 py-2 text-xs font-medium"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="border border-[#202C25]/25 px-5 py-2 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-8 no-print">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total Revenue', formatBDT(overview.metrics.totalRevenue)],
              ['Total Orders', String(overview.metrics.totalOrders)],
              ['Monthly Sales', formatBDT(overview.metrics.monthlySales)],
              ['Daily Sales', formatBDT(overview.metrics.dailySales)],
              ['Pending Orders', String(overview.metrics.pendingOrders)],
              ['Completed Orders', String(overview.metrics.completedOrders)],
              ['Total Customers', String(overview.metrics.totalCustomers)],
              ['Total Products', String(overview.metrics.totalProducts)],
            ].map(([label, val]) => (
              <div
                key={label}
                className="bg-[#FFFFFF] border border-[#202C25]/10 p-5 space-y-1"
              >
                <p className="text-xs uppercase tracking-wider text-[#202C25]/55">{label}</p>
                <p className="font-display text-2xl text-[#202C25] tabular-nums">{val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4">
              <h2 className="font-display text-xl text-[#202C25]">7-Day Revenue Analytics (BDT)</h2>
              <div className="h-52 flex items-end gap-3 pt-6">
                {overview.revenueSeries.map((pt) => {
                  const pct = Math.max(6, Math.round((pt.amount / maxChartAmount) * 100));
                  return (
                    <div key={pt.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[10px] tabular-nums text-[#202C25]/65">
                        {pt.amount > 0 ? formatBDT(pt.amount) : '৳0'}
                      </span>
                      <div
                        className="w-full bg-[#344D3E] transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[11px] font-mono text-[#202C25]/60">{pt.date}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4">
              <h2 className="font-display text-xl text-[#202C25]">Best-Selling Formulations</h2>
              <div className="divide-y divide-[#202C25]/10 text-sm">
                {overview.bestSellingProducts.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#202C25] truncate">{p.name}</p>
                      <p className="text-xs text-[#202C25]/55 tabular-nums">
                        {p.salesCount} sold · {p.stock} in stock
                      </p>
                    </div>
                    <span className="tabular-nums font-medium text-[#344D3E] shrink-0">
                      {formatBDT(p.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-6 no-print">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-2xl text-[#202C25]">Product Catalog Management</h2>
            <button
              type="button"
              onClick={openNewProductForm}
              className="inline-flex items-center gap-2 bg-[#344D3E] text-[#F8F6F0] px-5 py-2.5 text-xs font-medium hover:bg-[#202C25]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>

          {showProductForm && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-[#FFFFFF] border border-[#202C25]/15 p-6 space-y-4"
            >
              <h3 className="font-display text-xl text-[#202C25]">
                {editingProduct ? `Edit: ${editingProduct.name}` : 'New Product'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Product Name *"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={pNameBn}
                  onChange={(e) => setPNameBn(e.target.value)}
                  placeholder="Bengali Name"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  disabled={Boolean(editingProduct)}
                  value={pSlug}
                  onChange={(e) => setPSlug(e.target.value)}
                  placeholder="url-slug *"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm disabled:bg-[#F8F6F0]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <select
                  value={pCatId}
                  onChange={(e) => setPCatId(e.target.value)}
                  className="border border-[#202C25]/20 px-3 py-2 text-sm bg-[#FFFFFF]"
                >
                  {(config?.categories || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="Regular Price (BDT)"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={pDiscount}
                  onChange={(e) => setPDiscount(e.target.value)}
                  placeholder="Discount Price"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  placeholder="Stock Qty"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={pSize}
                  onChange={(e) => setPSize(e.target.value)}
                  placeholder="Size (30 ml)"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#202C25]/65 mb-1">
                    Studio Asset Image
                  </label>
                  <select
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    className="w-full border border-[#202C25]/20 px-3 py-2 text-sm bg-[#FFFFFF]"
                  >
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#202C25]/65 mb-1">
                    Or Custom Image URL
                  </label>
                  <input
                    type="text"
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <textarea
                rows={2}
                required
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Product Description"
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  value={pIngredients}
                  onChange={(e) => setPIngredients(e.target.value)}
                  placeholder="Ingredients / Profile"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={pBenefits}
                  onChange={(e) => setPBenefits(e.target.value)}
                  placeholder="Benefits"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={pInstructions}
                  onChange={(e) => setPInstructions(e.target.value)}
                  placeholder="Instructions"
                  className="border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="accent-[#344D3E]"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pBestSeller}
                    onChange={(e) => setPBestSeller(e.target.checked)}
                    className="accent-[#344D3E]"
                  />
                  <span>Best Seller</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pNewArrival}
                    onChange={(e) => setPNewArrival(e.target.checked)}
                    className="accent-[#344D3E]"
                  />
                  <span>New Arrival</span>
                </label>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-xs font-medium"
                >
                  Save Product
                </button>
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="border border-[#202C25]/25 px-6 py-2.5 text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-[#FFFFFF] border border-[#202C25]/10 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[#202C25]/10 text-xs uppercase text-[#202C25]/60">
                <tr>
                  <th className="text-left p-4">Product</th>
                  <th className="text-left p-4">Category</th>
                  <th className="text-right p-4">Price</th>
                  <th className="text-right p-4">Stock</th>
                  <th className="text-right p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202C25]/10">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8F6F0]/60">
                    <td className="p-4 font-medium text-[#202C25]">{p.name}</td>
                    <td className="p-4 text-[#202C25]/70">{p.categoryName}</td>
                    <td className="p-4 text-right tabular-nums">
                      {formatBDT(p.effectivePrice)}
                    </td>
                    <td className="p-4 text-right tabular-nums">{p.stock}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        type="button"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => openEditProductForm(p)}
                        className="p-1.5 text-[#344D3E] hover:bg-[#DFE7DC]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#202C25]/10 divide-y divide-[#202C25]/10">
            {(config?.categories || []).map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-sm text-[#202C25]">
                    {c.name} · {c.nameBn}
                  </p>
                  <p className="text-xs text-[#202C25]/60">/{c.slug}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`Edit ${c.name}`}
                    onClick={() => {
                      setEditingCatId(c.id);
                      setCatName(c.name);
                      setCatNameBn(c.nameBn);
                      setCatSlug(c.slug);
                      setCatDesc(c.description || '');
                    }}
                    className="p-1.5 text-[#344D3E]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.name}`}
                    onClick={() => handleDeleteCategory(c.id)}
                    className="p-1.5 text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4 self-start"
          >
            <h2 className="font-display text-xl text-[#202C25]">
              {editingCatId ? 'Edit Category' : 'Add Category'}
            </h2>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name (English)"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              placeholder="Category Name (বাংলা)"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            {!editingCatId && (
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="Slug (e.g. eye-care)"
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            )}
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Description"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-[#344D3E] text-[#F8F6F0] px-5 py-2 text-xs font-medium"
              >
                {editingCatId ? 'Update Category' : 'Create Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatNameBn('');
                    setCatSlug('');
                    setCatDesc('');
                  }}
                  className="border border-[#202C25]/20 px-4 py-2 text-xs"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-5 no-print">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order #, customer name, or BD phone..."
              className="border border-[#202C25]/20 bg-[#FFFFFF] px-3.5 py-2 text-sm sm:w-80"
            />
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="border border-[#202C25]/20 bg-[#FFFFFF] px-3.5 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFFFFF] border border-[#202C25]/10 p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-display text-lg text-[#202C25]">
                      {ord.orderNumber} · {ord.customerName} ({ord.customerPhone})
                    </p>
                    <p className="text-xs text-[#202C25]/65">
                      {ord.deliveryAddress}, {ord.upazila}, {ord.district} ·{' '}
                      <span className="uppercase">{ord.paymentMethod}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold tabular-nums text-sm mr-2">
                      {formatBDT(ord.totalAmount)}
                    </span>

                    <select
                      aria-label={`Order status for ${ord.orderNumber}`}
                      value={ord.orderStatus}
                      onChange={(e) => handleUpdateOrder(ord.id, e.target.value, undefined)}
                      className="border border-[#202C25]/20 px-2.5 py-1.5 text-xs bg-[#F8F6F0]"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Payment status for ${ord.orderNumber}`}
                      value={ord.paymentStatus}
                      onChange={(e) => handleUpdateOrder(ord.id, undefined, e.target.value)}
                      className="border border-[#202C25]/20 px-2.5 py-1.5 text-xs bg-[#F8F6F0]"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>

                    {ord.orderStatus === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrder(ord.id, 'Confirmed', undefined)}
                        className="inline-flex items-center gap-1 bg-[#344D3E] text-[#F8F6F0] px-3 py-1.5 text-xs font-medium"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(ord)}
                      className="inline-flex items-center gap-1 border border-[#202C25]/25 px-3 py-1.5 text-xs font-medium hover:bg-[#F8F6F0]"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Invoice</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMERS */}
      {activeTab === 'customers' && overview && (
        <div className="bg-[#FFFFFF] border border-[#202C25]/10 overflow-x-auto no-print">
          <table className="w-full text-sm">
            <thead className="border-b border-[#202C25]/10 text-xs uppercase text-[#202C25]/60">
              <tr>
                <th className="text-left p-4">Name</th>
                <th className="text-left p-4">Email</th>
                <th className="text-left p-4">Phone</th>
                <th className="text-left p-4">Role</th>
                <th className="text-right p-4">Orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202C25]/10">
              {overview.customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-medium">{c.fullName}</td>
                  <td className="p-4 text-[#202C25]/75">{c.email}</td>
                  <td className="p-4 text-[#202C25]/75">{c.phone || '—'}</td>
                  <td className="p-4 uppercase text-xs">{c.role}</td>
                  <td className="p-4 text-right tabular-nums">{c.orderCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: MARKETING, SETTINGS & GATEWAYS */}
      {activeTab === 'marketing' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
          {/* Left: Delivery, Banners & Storefront Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4"
          >
            <h2 className="font-display text-2xl text-[#202C25]">
              Bangladesh Delivery & Site Settings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                  Inside Dhaka Delivery (BDT)
                </label>
                <input
                  type="number"
                  value={settingsForm.insideDhakaDeliveryCharge || '80'}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, insideDhakaDeliveryCharge: e.target.value }))
                  }
                  className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                  Outside Dhaka Delivery (BDT)
                </label>
                <input
                  type="number"
                  value={settingsForm.outsideDhakaDeliveryCharge || '150'}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, outsideDhakaDeliveryCharge: e.target.value }))
                  }
                  className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                  Free Delivery Threshold (BDT)
                </label>
                <input
                  type="number"
                  value={settingsForm.freeDeliveryThreshold || '3500'}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, freeDeliveryThreshold: e.target.value }))
                  }
                  className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                  Minimum Order Amount (BDT)
                </label>
                <input
                  type="number"
                  value={settingsForm.minOrderAmount || '500'}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, minOrderAmount: e.target.value }))
                  }
                  className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm pt-1">
              <input
                type="checkbox"
                checked={settingsForm.codEnabled !== 'false'}
                onChange={(e) =>
                  setSettingsForm((s) => ({
                    ...s,
                    codEnabled: e.target.checked ? 'true' : 'false',
                  }))
                }
                className="accent-[#344D3E]"
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>

            <div>
              <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                Announcement Bar (EN)
              </label>
              <input
                type="text"
                value={settingsForm.announcementEn || ''}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, announcementEn: e.target.value }))
                }
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase text-[#202C25]/65 mb-1">
                Promotional Banner Headline
              </label>
              <input
                type="text"
                value={settingsForm.promoBannerTitle || ''}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, promoBannerTitle: e.target.value }))
                }
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium"
            >
              Save Storefront Settings
            </button>
          </form>

          {/* Right: Coupons, Reviews & Gateway Config Guide */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4">
              <h3 className="font-display text-xl text-[#202C25]">Coupons</h3>
              <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="border border-[#202C25]/20 px-2.5 py-2 text-xs uppercase"
                />
                <select
                  value={cType}
                  onChange={(e) => setCType(e.target.value as 'percent' | 'fixed')}
                  className="border border-[#202C25]/20 px-2.5 py-2 text-xs bg-[#FFFFFF]"
                >
                  <option value="percent">% Off</option>
                  <option value="fixed">৳ Fixed</option>
                </select>
                <input
                  type="number"
                  required
                  value={cValue}
                  onChange={(e) => setCValue(e.target.value)}
                  placeholder="Value"
                  className="border border-[#202C25]/20 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  value={cMin}
                  onChange={(e) => setCMin(e.target.value)}
                  placeholder="Min Order ৳"
                  className="border border-[#202C25]/20 px-2.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="col-span-2 bg-[#344D3E] text-[#F8F6F0] py-2 text-xs font-medium"
                >
                  Add Coupon
                </button>
              </form>

              <div className="divide-y divide-[#202C25]/10 text-xs">
                {overview.coupons.map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong>{c.code}</strong> ·{' '}
                      {c.discountType === 'percent' ? `${c.discountValue}%` : formatBDT(c.discountValue)}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/coupons/${c.id}`, {
                          method: 'PATCH',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${authToken}`,
                          },
                          body: JSON.stringify({ isActive: !c.isActive }),
                        });
                        await loadAdminData();
                      }}
                      className="text-[#344D3E] underline"
                    >
                      {c.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#DFE7DC]/55 border border-[#202C25]/15 p-6 space-y-2 text-xs">
              <h3 className="font-display text-lg text-[#202C25]">
                bKash & Nagad Merchant Configuration
              </h3>
              <p className="text-[#202C25]/75">
                Current Mode — bKash:{' '}
                <strong className="uppercase">
                  {config?.paymentCapabilities.bkashMode || 'test'}
                </strong>{' '}
                · Nagad:{' '}
                <strong className="uppercase">
                  {config?.paymentCapabilities.nagadMode || 'test'}
                </strong>
              </p>
              <p className="text-[#202C25]/75 leading-relaxed">
                To enable live merchant payments, configure server secrets{' '}
                <code className="font-mono">BKASH_APP_KEY</code>,{' '}
                <code className="font-mono">BKASH_APP_SECRET</code>,{' '}
                <code className="font-mono">BKASH_USERNAME</code>,{' '}
                <code className="font-mono">BKASH_PASSWORD</code>,{' '}
                <code className="font-mono">BKASH_BASE_URL</code> and{' '}
                <code className="font-mono">NAGAD_MERCHANT_ID</code>,{' '}
                <code className="font-mono">NAGAD_PRIVATE_KEY</code>,{' '}
                <code className="font-mono">NAGAD_BASE_URL</code> in your server environment.
              </p>
              <p className="text-[#202C25]/65 pt-1">
                Newsletter subscribers: <strong className="tabular-nums">{overview.subscribers.length}</strong> · Reviews: <strong className="tabular-nums">{overview.reviews.length}</strong>
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
