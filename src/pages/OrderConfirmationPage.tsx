import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderRecord } from '../types/store';
import { formatBDT } from '../utils/commerce';

export function OrderConfirmationPage({ orderNumber }: { orderNumber: string }) {
  const { navigate, showToast } = useStore();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [gatewaySession, setGatewaySession] = useState<{
    mode: 'live' | 'test';
    paymentId?: string;
    paymentRefId?: string;
    redirectUrl?: string;
    gatewayMessage: string;
  } | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/confirmation/${encodeURIComponent(orderNumber)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          order: OrderRecord;
          items: OrderRecord['items'];
          payment: OrderRecord['payment'];
        };
        setOrder({ ...data.order, items: data.items, payment: data.payment });
      } else {
        setOrder(null);
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const initiateDigitalPayment = async () => {
    if (!order) return;
    setProcessingPayment(true);
    try {
      const endpoint =
        order.paymentMethod === 'bkash'
          ? '/api/payments/bkash/initiate'
          : '/api/payments/nagad/initiate';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: order.orderNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Unable to start payment session.');
        return;
      }
      if (data.mode === 'live' && data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      setGatewaySession(data);
    } catch {
      showToast('Failed to reach payment server.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleTestModeOutcome = async (outcome: 'verify' | 'fail' | 'cancel') => {
    if (!order || !gatewaySession) return;
    setProcessingPayment(true);
    try {
      const endpoint =
        order.paymentMethod === 'bkash'
          ? '/api/payments/bkash/verify'
          : '/api/payments/nagad/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          paymentId: gatewaySession.paymentId,
          paymentRefId: gatewaySession.paymentRefId,
          outcome,
        }),
      });
      const data = await res.json();
      if (data.verified) {
        showToast(`Payment verified! Transaction ID: ${data.transactionId}`);
      } else {
        showToast(`Payment status updated: ${data.paymentStatus}`);
      }
      setGatewaySession(null);
      await loadOrder();
    } catch {
      showToast('Payment verification request failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20">
        <div className="h-64 bg-[#DFE7DC]/40 animate-pulse" />
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#202C25]">Order Not Found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="bg-[#344D3E] text-[#F8F6F0] px-6 py-3 text-sm font-medium"
        >
          Return to Shop
        </button>
      </main>
    );
  }

  const needsPaymentAction =
    (order.paymentMethod === 'bkash' || order.paymentMethod === 'nagad') &&
    order.paymentStatus !== 'Paid';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="bg-[#FFFFFF] border border-[#202C25]/10 p-8 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          {order.paymentStatus === 'Failed' || order.paymentStatus === 'Cancelled' ? (
            <AlertCircle className="w-8 h-8 text-amber-700 shrink-0 mt-1" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-[#344D3E] shrink-0 mt-1" />
          )}
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.18em] text-[#B59A6A]">
              Order Confirmation
            </p>
            <h1 className="font-display text-3xl text-[#202C25]">
              {order.orderNumber}
            </h1>
            <p className="text-sm text-[#202C25]/70">
              Thank you, {order.customerName}. Your order has been saved with status{' '}
              <span className="font-semibold text-[#202C25]">{order.orderStatus}</span> and payment status{' '}
              <span className="font-semibold text-[#344D3E]">{order.paymentStatus}</span>.
            </p>
          </div>
        </div>

        {/* Digital Payment Action Box */}
        {needsPaymentAction && (
          <div className="bg-[#DFE7DC]/55 border border-[#344D3E]/25 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-[#202C25]">
                Complete {order.paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} Payment ({formatBDT(order.totalAmount)})
              </h2>
              <span className="text-xs uppercase tracking-wider font-semibold text-[#344D3E]">
                {order.payment?.mode === 'live' ? 'Live Gateway' : 'Test Mode'}
              </span>
            </div>

            {!gatewaySession ? (
              <div className="space-y-3">
                <p className="text-xs text-[#202C25]/75">
                  Click below to initiate a server-verified {order.paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} session. No PIN or OTP is ever collected on this page.
                </p>
                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={initiateDigitalPayment}
                  className="bg-[#344D3E] text-[#F8F6F0] px-6 py-3 text-sm font-medium hover:bg-[#202C25] transition-colors disabled:opacity-50"
                >
                  {processingPayment
                    ? 'Initiating...'
                    : `Launch ${order.paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} Gateway`}
                </button>
              </div>
            ) : (
              <div className="bg-[#FFFFFF] border border-[#202C25]/15 p-5 space-y-4">
                <div className="flex items-start gap-2.5 text-xs text-[#202C25]/80">
                  <ShieldAlert className="w-4 h-4 text-[#B59A6A] shrink-0 mt-0.5" />
                  <p>{gatewaySession.gatewayMessage}</p>
                </div>
                <p className="text-xs font-mono text-[#202C25]/70">
                  Reference: {gatewaySession.paymentId || gatewaySession.paymentRefId}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleTestModeOutcome('verify')}
                    className="bg-[#344D3E] text-[#F8F6F0] px-4 py-2.5 text-xs font-medium hover:bg-[#202C25]"
                  >
                    Simulate Verified Payment
                  </button>
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleTestModeOutcome('fail')}
                    className="border border-red-700 text-red-700 px-4 py-2.5 text-xs font-medium hover:bg-red-50"
                  >
                    Simulate Failed
                  </button>
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={() => handleTestModeOutcome('cancel')}
                    className="border border-[#202C25]/30 text-[#202C25] px-4 py-2.5 text-xs font-medium hover:bg-[#F8F6F0]"
                  >
                    Cancel Payment
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Receipt Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#202C25]/10 text-sm">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#202C25]/55">Delivery Address</p>
            <p className="font-medium text-[#202C25]">{order.customerName}</p>
            <p className="text-[#202C25]/75">{order.customerPhone}</p>
            <p className="text-[#202C25]/75">
              {order.deliveryAddress}, {order.upazila}, {order.district}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#202C25]/55">Payment Summary</p>
            <p className="font-medium text-[#202C25] uppercase">{order.paymentMethod}</p>
            <p className="text-[#202C25]/75">Status: {order.paymentStatus}</p>
            {order.payment?.transactionId && (
              <p className="text-xs font-mono text-[#344D3E]">
                TrxID: {order.payment.transactionId}
              </p>
            )}
          </div>
        </div>

        {/* Purchased Items */}
        <div className="border-t border-[#202C25]/10 pt-5 space-y-3">
          {(order.items || []).map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <span className="text-[#202C25]">
                {item.productName} × <span className="tabular-nums">{item.quantity}</span>
              </span>
              <span className="tabular-nums font-medium">{formatBDT(item.lineTotal)}</span>
            </div>
          ))}
          <div className="border-t border-[#202C25]/10 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#202C25]/70">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatBDT(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#344D3E]">
                <span>Discount ({order.couponCode})</span>
                <span className="tabular-nums">-{formatBDT(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#202C25]/70">
              <span>Delivery</span>
              <span className="tabular-nums">{formatBDT(order.deliveryCharge)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#202C25]/10">
              <span>Total</span>
              <span className="tabular-nums">{formatBDT(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-4">
          <button
            type="button"
            onClick={() =>
              navigate(
                `/track?orderNumber=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(
                  order.customerPhone
                )}`
              )
            }
            className="bg-[#344D3E] text-[#F8F6F0] px-6 py-3 text-sm font-medium hover:bg-[#202C25] transition-colors"
          >
            Track This Order
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="border border-[#202C25]/25 text-[#202C25] px-6 py-3 text-sm font-medium hover:bg-[#F8F6F0]"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </main>
  );
}
