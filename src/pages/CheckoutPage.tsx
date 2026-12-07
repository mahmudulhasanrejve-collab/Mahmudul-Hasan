import React, { useEffect, useMemo, useState } from 'react';
import { Check, Lock, ShieldCheck, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../data/bangladesh';
import { SavedAddress } from '../types/store';
import {
  calculateCartTotals,
  CouponInput,
  formatBDT,
  PaymentMethod,
  validateBangladeshPhone,
} from '../utils/commerce';

export function CheckoutPage() {
  const {
    cart,
    config,
    user,
    authToken,
    clearCart,
    navigate,
    refreshCatalog,
    showToast,
  } = useStore();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [district, setDistrict] = useState('Dhaka');
  const [upazila, setUpazila] = useState('Gulshan');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponInput | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authToken && user && user.id > 0) {
      fetch('/api/account/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { addresses?: SavedAddress[] } | null) => {
          if (data?.addresses) {
            setSavedAddresses(data.addresses);
            const def = data.addresses.find((a) => a.isDefault) || data.addresses[0];
            if (def && !deliveryAddress) {
              setFullName(def.fullName);
              setPhone(def.phone);
              setDistrict(def.district);
              setUpazila(def.upazila);
              setDeliveryAddress(def.addressLine);
            }
          }
        })
        .catch(() => {});
    }
  }, [authToken, user]);

  const upazilasForDistrict = useMemo(() => {
    const found = BANGLADESH_DISTRICTS.find((d) => d.name === district);
    return found ? found.upazilas : ['Sadar'];
  }, [district]);

  useEffect(() => {
    if (!upazilasForDistrict.includes(upazila)) {
      setUpazila(upazilasForDistrict[0] || '');
    }
  }, [upazila, upazilasForDistrict]);

  const insideCharge = Number(config?.settings?.insideDhakaDeliveryCharge ?? 80);
  const outsideCharge = Number(config?.settings?.outsideDhakaDeliveryCharge ?? 150);
  const freeThreshold = Number(config?.settings?.freeDeliveryThreshold ?? 3500);
  const minOrderAmount = Number(config?.settings?.minOrderAmount ?? 500);
  const codEnabled = config?.settings?.codEnabled !== 'false';
  const bkashMode = config?.paymentCapabilities?.bkashMode || 'test';
  const nagadMode = config?.paymentCapabilities?.nagadMode || 'test';

  const totals = useMemo(
    () =>
      calculateCartTotals({
        items: cart.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
        district,
        insideDhakaCharge: insideCharge,
        outsideDhakaCharge: outsideCharge,
        freeDeliveryThreshold: freeThreshold,
        coupon: appliedCoupon,
      }),
    [appliedCoupon, cart, district, freeThreshold, insideCharge, outsideCharge]
  );

  const handleApplyCoupon = async () => {
    setCouponMessage(null);
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: totals.subtotal }),
      });
      const data = (await res.json()) as { coupon?: CouponInput; error?: string };
      if (!res.ok || !data.coupon) {
        setAppliedCoupon(null);
        setCouponMessage(data.error || 'Invalid coupon.');
      } else {
        setAppliedCoupon(data.coupon);
        setCouponMessage(`Coupon ${data.coupon.code} applied.`);
      }
    } catch {
      setCouponMessage('Unable to verify coupon.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cart.length === 0) {
      setErrorMsg('Your bag is empty.');
      return;
    }

    const phoneCheck = validateBangladeshPhone(phone);
    if (!phoneCheck.valid) {
      setErrorMsg(phoneCheck.error || 'Invalid Bangladesh mobile number.');
      return;
    }

    if (totals.subtotal < minOrderAmount) {
      setErrorMsg(`Minimum order amount is ${formatBDT(minOrderAmount)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          customerName: fullName,
          customerPhone: phoneCheck.normalized,
          customerEmail: email,
          district,
          upazila,
          deliveryAddress,
          instructions,
          paymentMethod,
          couponCode: appliedCoupon?.code || '',
          items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });

      const data = (await res.json()) as {
        order?: { orderNumber: string; paymentMethod: PaymentMethod };
        error?: string;
      };

      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Could not place order.');
        return;
      }

      clearCart();
      await refreshCatalog();
      showToast(`Order ${data.order.orderNumber} created.`);
      navigate(`/order-confirmation/${data.order.orderNumber}`);
    } catch {
      setErrorMsg('Network error while placing your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl text-[#202C25]">Your Ritual Bag Is Empty</h1>
        <p className="text-sm text-[#202C25]/70">
          Add your preferred skincare formulations before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="bg-[#344D3E] text-[#F8F6F0] px-7 py-3 text-sm font-medium"
        >
          Browse Skincare Catalog
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="border-b border-[#202C25]/12 pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A] mb-2">
          Bangladesh Express Delivery
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-[#202C25]">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Delivery & Payment Form */}
        <div className="lg:col-span-7 space-y-8">
          {savedAddresses.length > 0 && (
            <div className="bg-[#DFE7DC]/45 border border-[#202C25]/10 p-5 space-y-3">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#344D3E]">
                Saved Addresses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.fullName);
                      setPhone(addr.phone);
                      setDistrict(addr.district);
                      setUpazila(addr.upazila);
                      setDeliveryAddress(addr.addressLine);
                    }}
                    className="text-left bg-[#FFFFFF] border border-[#202C25]/15 p-3 hover:border-[#344D3E] text-xs space-y-1"
                  >
                    <p className="font-semibold text-[#202C25]">{addr.label} · {addr.fullName}</p>
                    <p className="text-[#202C25]/70">{addr.addressLine}, {addr.upazila}, {addr.district}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#202C25]">1. Customer & Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tasnim Rahman"
                  className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                  Bangladesh Mobile Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-email" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Email Address (Optional, for order receipt)
              </label>
              <input
                id="chk-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-district" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                  District *
                </label>
                <select
                  id="chk-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm bg-[#FFFFFF] focus:outline-none focus:border-[#344D3E]"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="chk-upazila" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                  Upazila / Area *
                </label>
                <select
                  id="chk-upazila"
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm bg-[#FFFFFF] focus:outline-none focus:border-[#344D3E]"
                >
                  {upazilasForDistrict.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Complete Delivery Address *
              </label>
              <textarea
                id="chk-address"
                rows={2}
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House, Road, Block / Sector, Flat number"
                className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
              />
            </div>

            <div>
              <label htmlFor="chk-notes" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Call before delivery or leave with security"
                className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl text-[#202C25]">2. Payment Method</h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#344D3E]">
                <Lock className="w-3.5 h-3.5" />
                <span>Server-Verified Checkout</span>
              </span>
            </div>

            <div className="space-y-3">
              {codEnabled && (
                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#344D3E] bg-[#DFE7DC]/35'
                      : 'border-[#202C25]/15 hover:border-[#202C25]/35'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#344D3E]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#202C25]">
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-xs text-[#202C25]/65 mt-0.5">
                      Pay in BDT cash upon receiving your parcel anywhere in Bangladesh. Order is saved as Unpaid until delivery.
                    </p>
                  </div>
                </label>
              )}

              <label
                className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'bkash'
                    ? 'border-[#344D3E] bg-[#DFE7DC]/35'
                    : 'border-[#202C25]/15 hover:border-[#202C25]/35'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bkash"
                  checked={paymentMethod === 'bkash'}
                  onChange={() => setPaymentMethod('bkash')}
                  className="mt-1 accent-[#344D3E]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#202C25]">bKash Merchant Checkout</p>
                    <span className="text-[11px] uppercase tracking-wider text-[#344D3E] font-medium">
                      {bkashMode === 'live' ? 'Official Live Gateway' : 'Sandbox Test Mode'}
                    </span>
                  </div>
                  <p className="text-xs text-[#202C25]/65 mt-0.5">
                    Initiated securely on our server. ZORAVELLE never asks for your bKash PIN or OTP.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'nagad'
                    ? 'border-[#344D3E] bg-[#DFE7DC]/35'
                    : 'border-[#202C25]/15 hover:border-[#202C25]/35'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="nagad"
                  checked={paymentMethod === 'nagad'}
                  onChange={() => setPaymentMethod('nagad')}
                  className="mt-1 accent-[#344D3E]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#202C25]">Nagad Merchant Checkout</p>
                    <span className="text-[11px] uppercase tracking-wider text-[#344D3E] font-medium">
                      {nagadMode === 'live' ? 'Official Live Gateway' : 'Sandbox Test Mode'}
                    </span>
                  </div>
                  <p className="text-xs text-[#202C25]/65 mt-0.5">
                    Server-initiated Nagad verification. Never enter your Nagad PIN or OTP on third-party forms.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-[#202C25]">Order Summary</h2>

          <div className="divide-y divide-[#202C25]/10 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="py-3 flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-cover bg-[#F8F6F0] border border-[#202C25]/10 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#202C25] truncate">{item.name}</p>
                  <p className="text-xs text-[#202C25]/60 tabular-nums">
                    Qty {item.quantity} × {formatBDT(item.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums text-[#202C25]">
                  {formatBDT(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Code */}
          <div className="pt-2 border-t border-[#202C25]/10 space-y-2">
            <label htmlFor="chk-coupon" className="block text-xs uppercase tracking-wider text-[#202C25]/70">
              Promo Coupon (try ZORA10 or WELCOME200)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#202C25]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="chk-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="ZORA10"
                  className="w-full border border-[#202C25]/20 pl-9 pr-3 py-2 text-sm uppercase focus:outline-none focus:border-[#344D3E]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 border border-[#344D3E] text-xs font-medium text-[#344D3E] hover:bg-[#344D3E] hover:text-[#F8F6F0] transition-colors whitespace-nowrap"
              >
                Apply
              </button>
            </div>
            {couponMessage && (
              <p
                className={`text-xs flex items-center gap-1.5 ${
                  appliedCoupon ? 'text-[#344D3E]' : 'text-red-700'
                }`}
              >
                {appliedCoupon && <Check className="w-3.5 h-3.5" />}
                <span>{couponMessage}</span>
              </p>
            )}
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2.5 pt-4 border-t border-[#202C25]/10 text-sm">
            <div className="flex justify-between">
              <span className="text-[#202C25]/70">Subtotal</span>
              <span className="tabular-nums font-medium">{formatBDT(totals.subtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-[#344D3E]">
                <span>Coupon Discount ({appliedCoupon?.code})</span>
                <span className="tabular-nums font-medium">-{formatBDT(totals.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#202C25]/70">
                Delivery ({district === 'Dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
              </span>
              <span className="tabular-nums font-medium">
                {totals.deliveryCharge === 0 ? 'Complimentary' : formatBDT(totals.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#202C25]/15 text-base font-semibold text-[#202C25]">
              <span>Total Payable</span>
              <span className="tabular-nums text-lg">{formatBDT(totals.totalAmount)}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#344D3E] text-[#F8F6F0] py-3.5 text-sm font-medium hover:bg-[#202C25] transition-colors disabled:opacity-50"
          >
            {submitting
              ? 'Processing Order...'
              : paymentMethod === 'cod'
              ? `Place COD Order · ${formatBDT(totals.totalAmount)}`
              : `Continue to ${paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} · ${formatBDT(totals.totalAmount)}`}
          </button>

          <p className="text-[11px] text-[#202C25]/60 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#344D3E]" />
            <span>Prices and inventory verified securely on our server.</span>
          </p>
        </aside>
      </form>
    </main>
  );
}
