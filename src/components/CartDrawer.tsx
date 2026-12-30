import React, { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatNgn, getLineSubtotal } from '../lib/format';
import { FoodImage } from './FoodImage';

interface CartDrawerProps {
  onContinueShopping: () => void;
}

export function CartDrawer({ onContinueShopping }: CartDrawerProps) {
  const {
    items,
    totalItems,
    pricedSubtotal,
    hasUnpricedItems,
    allUnpriced,
    isDrawerOpen,
    closeDrawer,
    openCheckout,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const handleContinue = () => {
    closeDrawer();
    onContinueShopping();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-burgundy-950/55 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 w-full max-w-md bg-cream-50 h-full flex flex-col shadow-2xl border-l border-cream-300">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-cream-300 flex items-center justify-between gap-4 bg-cream-50">
          <div>
            <h2 className="font-display text-2xl font-semibold text-burgundy-900 leading-tight">
              Your Order
            </h2>
            <p className="text-xs text-espresso-500 mt-0.5 tabular-nums">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-espresso-700 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label="Close cart drawer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Content */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-cream-200 flex items-center justify-center mb-5 text-burgundy-800">
              <ShoppingBag className="w-7 h-7" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-semibold text-espresso-900">
              Your cart is empty
            </h3>
            <p className="text-sm text-espresso-600 mt-2 max-w-xs leading-relaxed">
              Explore our freshly prepared pepper soups, traditional soups, rice dishes, and house delicacies.
            </p>
            <button
              type="button"
              onClick={handleContinue}
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg bg-spice-600 text-cream-50 text-sm font-medium hover:bg-spice-700 transition-colors cursor-pointer"
            >
              <span>Browse Menu</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto divide-y divide-cream-200 px-5">
              {items.map((entry) => {
                const lineSubtotal = getLineSubtotal(entry);
                return (
                  <li key={entry.item.id} className="py-5 flex gap-4">
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-cream-200 shrink-0">
                      <FoodImage
                        src={entry.item.imageUrl}
                        alt={entry.item.imageAlt}
                        objectPosition={entry.item.imagePosition}
                        fallbackTitle={entry.item.name}
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-sans text-sm font-semibold text-espresso-900 leading-snug truncate">
                            {entry.item.name}
                          </h3>
                          <p className="text-xs text-espresso-500 mt-0.5">
                            {entry.item.categoryName} ·{' '}
                            <span
                              className={
                                entry.item.priceNgn === null
                                  ? 'text-gold-600 font-medium'
                                  : 'tabular-nums'
                              }
                            >
                              {formatNgn(entry.item.priceNgn)}
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(entry.item.id)}
                          className="p-1.5 text-espresso-400 hover:text-burgundy-800 rounded-md transition-colors cursor-pointer shrink-0"
                          aria-label={`Remove ${entry.item.name}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        {/* Quantity Steppers */}
                        <div className="inline-flex items-center border border-cream-300 rounded-lg bg-cream-50">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(entry.item.id)}
                            className="w-9 h-9 inline-flex items-center justify-center text-espresso-700 hover:bg-cream-200 rounded-l-lg transition-colors cursor-pointer"
                            aria-label={`Decrease quantity of ${entry.item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold text-espresso-900 tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => increaseQuantity(entry.item.id)}
                            className="w-9 h-9 inline-flex items-center justify-center text-espresso-700 hover:bg-cream-200 rounded-r-lg transition-colors cursor-pointer"
                            aria-label={`Increase quantity of ${entry.item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Item Subtotal */}
                        <div className="text-right">
                          <span className="block text-[11px] text-espresso-500">
                            Subtotal
                          </span>
                          <span
                            className={`text-sm font-semibold tabular-nums ${
                              lineSubtotal === null
                                ? 'text-gold-600'
                                : 'text-burgundy-900'
                            }`}
                          >
                            {formatNgn(lineSubtotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Cart Footer Summary */}
            <div className="border-t border-cream-300 bg-cream-100/80 px-5 py-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-base">
                  <span className="font-medium text-espresso-800">Cart Total</span>
                  <span className="font-display text-xl font-semibold text-burgundy-900 tabular-nums">
                    {allUnpriced
                      ? 'To be confirmed'
                      : formatNgn(pricedSubtotal)}
                  </span>
                </div>
                {hasUnpricedItems && (
                  <p className="text-xs text-espresso-600 leading-relaxed">
                    One or more dishes are awaiting official pricing. Final NGN total will be confirmed before payment.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={openCheckout}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleContinue}
                  className="w-full min-h-[42px] inline-flex items-center justify-center px-5 py-2 rounded-lg border border-cream-300 bg-cream-50 text-burgundy-900 text-sm font-medium hover:bg-cream-200 transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
