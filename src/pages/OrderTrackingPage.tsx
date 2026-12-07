import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Package, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderRecord } from '../types/store';
import { formatBDT } from '../utils/commerce';

const TIMELINE_STEPS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export function OrderTrackingPage() {
  const { t } = useStore();
  const params = new URLSearchParams(window.location.search);
  const [orderNumber, setOrderNumber] = useState(params.get('orderNumber') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runLookup = useCallback(async (ord: string, ph: string) => {
    if (!ord.trim() || !ph.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(ord.trim())}&phone=${encodeURIComponent(
          ph.trim()
        )}`
      );
      const data = (await res.json()) as {
        order?: OrderRecord;
        items?: OrderRecord['items'];
        payment?: OrderRecord['payment'];
        error?: string;
      };
      if (!res.ok || !data.order) {
        setOrder(null);
        setErrorMsg(data.error || 'Order not found.');
      } else {
        setOrder({ ...data.order, items: data.items, payment: data.payment });
      }
    } catch {
      setErrorMsg('Unable to reach order tracking server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qOrd = params.get('orderNumber');
    const qPhone = params.get('phone');
    if (qOrd && qPhone) {
      runLookup(qOrd, qPhone);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(orderNumber, phone);
  };

  const activeStepIdx = order
    ? TIMELINE_STEPS.indexOf(order.orderStatus as (typeof TIMELINE_STEPS)[number])
    : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A]">
          Bangladesh Parcel Concierge
        </p>
        <h1 className="font-display text-3xl sm:text-5xl text-[#202C25]">{t.trackOrderTitle}</h1>
        <p className="text-sm text-[#202C25]/70 max-w-lg mx-auto">{t.trackOrderSub}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="trk-order" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
            Order Number
          </label>
          <input
            id="trk-order"
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="ZOR-2026-00001"
            className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-[#344D3E]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="trk-phone" className="block text-xs uppercase tracking-wider text-[#202C25]/70 mb-1.5">
            Mobile Number
          </label>
          <input
            id="trk-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01711000001"
            className="w-full border border-[#202C25]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#344D3E]"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#344D3E] text-[#F8F6F0] py-2.5 px-5 text-sm font-medium hover:bg-[#202C25] transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track Order'}</span>
          </button>
        </div>
      </form>

      <p className="text-center text-xs text-[#202C25]/55">
        Demo lookup example: <span className="font-mono">ZOR-2026-00001</span> with phone{' '}
        <span className="font-mono">01711000001</span>
      </p>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 p-4 text-sm text-red-800 text-center">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#202C25]/10 pb-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#B59A6A]">Order Status</p>
              <h2 className="font-display text-2xl text-[#202C25] mt-1">
                {order.orderNumber} — {order.orderStatus}
              </h2>
            </div>
            <div className="text-sm sm:text-right">
              <p className="text-[#202C25]/70">
                Payment: <span className="uppercase font-medium text-[#202C25]">{order.paymentMethod}</span> ·{' '}
                <span className="font-semibold text-[#344D3E]">{order.paymentStatus}</span>
              </p>
              <p className="font-semibold tabular-nums text-base mt-0.5">
                Total: {formatBDT(order.totalAmount)}
              </p>
            </div>
          </div>

          {order.orderStatus === 'Cancelled' ? (
            <div className="bg-red-50 border border-red-200 p-4 text-sm text-red-800">
              This order has been cancelled.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {TIMELINE_STEPS.map((step, idx) => {
                const reached = activeStepIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`p-3 border text-center space-y-1.5 ${
                      reached
                        ? 'border-[#344D3E] bg-[#DFE7DC]/45 text-[#202C25]'
                        : 'border-[#202C25]/12 text-[#202C25]/45'
                    }`}
                  >
                    <div className="flex justify-center">
                      {reached ? (
                        <CheckCircle2 className="w-4 h-4 text-[#344D3E]" />
                      ) : (
                        <Package className="w-4 h-4 opacity-40" />
                      )}
                    </div>
                    <p className="text-xs font-medium">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#202C25]/10 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#202C25]/55 mb-2">
                Delivery Destination
              </p>
              <p className="font-medium text-[#202C25]">{order.customerName}</p>
              <p className="text-[#202C25]/75">{order.customerPhone}</p>
              <p className="text-[#202C25]/75">
                {order.deliveryAddress}, {order.upazila}, {order.district}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#202C25]/55 mb-2">
                Items Purchased
              </p>
              <div className="space-y-2">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span className="text-[#202C25]">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="tabular-nums font-medium">{formatBDT(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
