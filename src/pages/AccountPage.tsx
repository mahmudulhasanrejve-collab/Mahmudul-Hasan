import React, { useCallback, useEffect, useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../data/bangladesh';
import { OrderRecord, SavedAddress, UserProfile } from '../types/store';
import { formatBDT } from '../utils/commerce';

export function AccountPage() {
  const {
    user,
    authToken,
    setSessionAuth,
    signInWithGoogle,
    logout,
    products,
    wishlistIds,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'wishlist' | 'profile'>(
    'orders'
  );
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('Dhaka');
  const [addrUpazila, setAddrUpazila] = useState('Gulshan');
  const [addrLine, setAddrLine] = useState('');

  // Profile & password forms
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/account/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          addresses: SavedAddress[];
          orders: OrderRecord[];
        };
        setAddresses(data.addresses);
        setOrders(data.orders);
      }
    } catch {
      // ignore
    }
  }, [authToken]);

  useEffect(() => {
    if (user && authToken) {
      setProfileName(user.fullName);
      setProfilePhone(user.phone);
      setAddrName(user.fullName);
      setAddrPhone(user.phone);
      loadDashboard();
    }
  }, [authToken, loadDashboard, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setSessionAuth(data.token, data.user);
      showToast(`Welcome back, ${data.user.fullName}.`);
    } catch {
      setAuthError('Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
        }),
      });
      const data = (await res.json()) as { token?: string; user?: UserProfile; error?: string };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Registration failed.');
        return;
      }
      setSessionAuth(data.token, data.user);
      showToast('Account created and signed in.');
    } catch {
      setAuthError('Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const u = await signInWithGoogle();
      showToast(`Signed in as ${u.fullName}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrName,
          phone: addrPhone,
          district: addrDistrict,
          upazila: addrUpazila,
          addressLine: addrLine,
          isDefault: addresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not save address.');
        return;
      }
      setAddrLine('');
      showToast('Address saved.');
      await loadDashboard();
    } catch {
      showToast('Unable to save address.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    if (!authToken) return;
    await fetch(`/api/account/addresses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await loadDashboard();
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ fullName: profileName, phone: profilePhone }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setSessionAuth(authToken, data.user);
      showToast('Profile updated.');
    } else {
      showToast(data.error || 'Could not update profile.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/account/password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated.');
    } else {
      showToast(data.error || 'Password update failed.');
    }
  };

  if (!user || !authToken) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-8 sm:p-10 space-y-6">
          <div className="space-y-2 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B59A6A]">ZORAVELLE Client</p>
            <h1 className="font-display text-3xl text-[#202C25]">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </h1>
            <p className="text-xs text-[#202C25]/65">
              Access saved delivery addresses, order history, and your wishlist.
            </p>
          </div>

          <div className="grid grid-cols-2 border border-[#202C25]/15 p-1 bg-[#F8F6F0]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-medium ${
                authMode === 'login' ? 'bg-[#344D3E] text-[#F8F6F0]' : 'text-[#202C25]/70'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-medium ${
                authMode === 'register' ? 'bg-[#344D3E] text-[#F8F6F0]' : 'text-[#202C25]/70'
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              {authError}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="acc-login-email" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Email Address
                </label>
                <input
                  id="acc-login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-login-pass" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Password
                </label>
                <input
                  id="acc-login-pass"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#344D3E] text-[#F8F6F0] py-3 text-sm font-medium hover:bg-[#202C25]"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="acc-reg-name" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Full Name *
                </label>
                <input
                  id="acc-reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-email" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Email Address *
                </label>
                <input
                  id="acc-reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-phone" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Bangladesh Mobile (Optional)
                </label>
                <input
                  id="acc-reg-phone"
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-reg-pass" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                  Password (min 6 characters) *
                </label>
                <input
                  id="acc-reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#344D3E] text-[#F8F6F0] py-3 text-sm font-medium hover:bg-[#202C25]"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          <div className="relative py-2">
            <div className="border-t border-[#202C25]/12" />
            <span className="absolute left-1/2 -translate-x-1/2 -top-0.5 bg-[#FFFFFF] px-3 text-[11px] uppercase tracking-wider text-[#202C25]/50">
              Or
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full border border-[#202C25]/25 py-2.5 text-sm font-medium text-[#202C25] hover:bg-[#F8F6F0] transition-colors"
          >
            Continue with Google
          </button>
        </div>
      </main>
    );
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const upazilas =
    BANGLADESH_DISTRICTS.find((d) => d.name === addrDistrict)?.upazilas || ['Sadar'];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#202C25]/12 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A]">Customer Sanctuary</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#202C25] mt-1">
            Welcome, {user.fullName}
          </h1>
          <p className="text-sm text-[#202C25]/65 mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="border border-[#344D3E] text-[#344D3E] px-4 py-2 text-xs font-medium hover:bg-[#344D3E] hover:text-[#F8F6F0]"
            >
              Open Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 border border-[#202C25]/25 px-4 py-2 text-xs font-medium hover:bg-[#FFFFFF]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#202C25]/10 pb-3">
        {(
          [
            ['orders', `Order History (${orders.length})`],
            ['addresses', `Saved Addresses (${addresses.length})`],
            ['wishlist', `Wishlist (${wishlistProducts.length})`],
            ['profile', 'Profile & Password'],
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

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-10 text-center space-y-3">
              <p className="text-sm text-[#202C25]/70">You have not placed an order while signed in yet.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium"
              >
                Explore Skincare
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-display text-lg text-[#202C25]">{ord.orderNumber}</p>
                  <p className="text-xs text-[#202C25]/65">
                    {new Date(ord.createdAt).toLocaleDateString()} · {ord.orderStatus} · Payment:{' '}
                    {ord.paymentStatus} ({ord.paymentMethod.toUpperCase()})
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold tabular-nums">{formatBDT(ord.totalAmount)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/track?orderNumber=${encodeURIComponent(ord.orderNumber)}&phone=${encodeURIComponent(
                          ord.customerPhone
                        )}`
                      )
                    }
                    className="border border-[#344D3E] text-[#344D3E] px-4 py-2 text-xs font-medium hover:bg-[#344D3E] hover:text-[#F8F6F0]"
                  >
                    Track
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {addresses.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-8 text-sm text-[#202C25]/65">
                No saved addresses yet. Add a delivery address for faster checkout.
              </div>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-[#FFFFFF] border border-[#202C25]/10 p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-[#202C25]">
                      {addr.label} · {addr.fullName}
                    </p>
                    <p className="text-[#202C25]/70">{addr.phone}</p>
                    <p className="text-[#202C25]/70">
                      {addr.addressLine}, {addr.upazila}, {addr.district}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete address ${addr.label}`}
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="p-2 text-[#202C25]/50 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSaveAddress}
            className="lg:col-span-5 bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4"
          >
            <h2 className="font-display text-xl text-[#202C25] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#344D3E]" />
              <span>Add Delivery Address</span>
            </h2>
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (Home, Office)"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              placeholder="Recipient Full Name"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <input
              type="tel"
              required
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={addrDistrict}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  setAddrDistrict(nextDist);
                  const found = BANGLADESH_DISTRICTS.find((d) => d.name === nextDist);
                  setAddrUpazila(found?.upazilas[0] || '');
                }}
                className="border border-[#202C25]/20 px-3 py-2 text-sm bg-[#FFFFFF]"
              >
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={addrUpazila}
                onChange={(e) => setAddrUpazila(e.target.value)}
                className="border border-[#202C25]/20 px-3 py-2 text-sm bg-[#FFFFFF]"
              >
                {upazilas.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={addrLine}
              onChange={(e) => setAddrLine(e.target.value)}
              placeholder="House, Road, Flat"
              className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-[#344D3E] text-[#F8F6F0] py-2.5 text-sm font-medium hover:bg-[#202C25]"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-10 text-center space-y-3">
              <p className="text-sm text-[#202C25]/70">Your wishlist is empty.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <form
            onSubmit={handleProfileSave}
            className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4"
          >
            <h2 className="font-display text-xl text-[#202C25]">Profile Information</h2>
            <div>
              <label htmlFor="prof-name" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                Bangladesh Mobile
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium hover:bg-[#202C25]"
            >
              Update Profile
            </button>
          </form>

          <form
            onSubmit={handlePasswordChange}
            className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 space-y-4"
          >
            <h2 className="font-display text-xl text-[#202C25]">Password Management</h2>
            <div>
              <label htmlFor="prof-cur-pw" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                Current Password (leave blank if Google-only)
              </label>
              <input
                id="prof-cur-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-new-pw" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1">
                New Password
              </label>
              <input
                id="prof-new-pw"
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[#202C25]/20 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium hover:bg-[#202C25]"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
