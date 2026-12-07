import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/commerce';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    navigate,
    config,
    t,
  } = useStore();

  if (!cartOpen) return null;

  const freeThreshold = Number(config?.settings?.freeDeliveryThreshold || 3500);
  const remaining = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-[#202C25]/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md bg-[#F8F6F0] h-full flex flex-col border-l border-[#202C25]/15">
        <div className="px-6 py-5 border-b border-[#202C25]/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-[#202C25]">Your Ritual Bag</h2>
            <p className="text-xs text-[#202C25]/60 mt-0.5 tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} item(s)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close shopping bag"
            onClick={() => setCartOpen(false)}
            className="p-2 text-[#202C25]/70 hover:text-[#202C25]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery note */}
        <div className="px-6 py-3 bg-[#DFE7DC]/60 border-b border-[#202C25]/10 text-xs text-[#202C25]">
          {remaining > 0 ? (
            <p>
              Add <span className="font-semibold tabular-nums">{formatBDT(remaining)}</span> more for complimentary Bangladesh delivery.
            </p>
          ) : (
            <p className="text-[#344D3E] font-medium">
              Your order qualifies for complimentary delivery across Bangladesh.
            </p>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#202C25]/70">{t.emptyBag}</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="bg-[#344D3E] text-[#F8F6F0] px-6 py-2.5 text-sm font-medium hover:bg-[#202C25] transition-colors"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 pb-5 border-b border-[#202C25]/10"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover bg-[#FFFFFF] shrink-0 border border-[#202C25]/10"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={`/product/${item.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setCartOpen(false);
                        navigate(`/product/${item.slug}`);
                      }}
                      className="text-sm font-medium text-[#202C25] hover:text-[#344D3E] truncate"
                    >
                      {item.name}
                    </a>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.productId)}
                      className="p-1 text-[#202C25]/45 hover:text-red-700 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#202C25]/60 mt-0.5">{item.size}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#202C25]/20 bg-[#FFFFFF]">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        className="p-1.5 text-[#202C25] hover:bg-[#DFE7DC]/50"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        className="p-1.5 text-[#202C25] hover:bg-[#DFE7DC]/50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[#202C25]">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="px-6 py-5 bg-[#FFFFFF] border-t border-[#202C25]/10 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#202C25]/70">Subtotal</span>
              <span className="font-semibold text-base tabular-nums text-[#202C25]">
                {formatBDT(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#202C25]/55">
              Delivery charges and coupon discounts calculated at checkout.
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="w-full bg-[#344D3E] text-[#F8F6F0] py-3 text-sm font-medium hover:bg-[#202C25] transition-colors"
              >
                {t.proceedCheckout}
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-full border border-[#202C25]/25 text-[#202C25] py-2.5 text-xs font-medium hover:bg-[#F8F6F0] transition-colors"
              >
                {t.continueShopping}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
