import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageCircle, X } from 'lucide-react';
import { BUSINESS_SETTINGS } from '../config/business';
import { useCart } from '../context/CartContext';
import { formatNgn } from '../lib/format';
import { orderService } from '../services/orderService';
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from '../services/whatsapp';
import type { CheckoutFormData, Order } from '../types/domain';

const INITIAL_FORM: CheckoutFormData = {
  customerName: '',
  phoneNumber: '',
  fulfillmentType: 'delivery',
  deliveryAddress: '',
  orderNote: '',
};

export function CheckoutModal() {
  const {
    items,
    pricedSubtotal,
    allUnpriced,
    hasUnpricedItems,
    isCheckoutOpen,
    closeCheckout,
    clearCart,
  } = useCart();

  const [form, setForm] = useState<CheckoutFormData>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isCheckoutOpen) return;
    setError(null);
    setPlacedOrder(null);
    setSubmittedUrl(null);
    setIsSubmitting(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCheckout();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isCheckoutOpen, closeCheckout]);

  if (!isCheckoutOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!form.phoneNumber.trim()) {
      setError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (form.fulfillmentType === 'delivery' && !form.deliveryAddress.trim()) {
      setError('Please enter your delivery area or street in Yenagoa.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const created = await orderService.placeCustomerOrder({
        customerName: form.customerName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        fulfillmentType: form.fulfillmentType,
        deliveryAddress: form.deliveryAddress.trim(),
        orderNote: form.orderNote.trim(),
        items: items.map((entry) => ({
          itemId: entry.item.id,
          quantity: entry.quantity,
        })),
      });

      setPlacedOrder(created);
      const message =
        `Order Ref: ${created.id}\n\n` + buildOrderWhatsAppMessage(items, form);
      setSubmittedUrl(buildWhatsAppUrl(message));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit your order. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseAfterSummary = () => {
    setForm(INITIAL_FORM);
    setPlacedOrder(null);
    setSubmittedUrl(null);
    closeCheckout();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order checkout summary"
    >
      <div
        className="fixed inset-0 bg-burgundy-950/60 backdrop-blur-[2px]"
        onClick={handleCloseAfterSummary}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-cream-50 rounded-2xl border border-cream-300 shadow-2xl">
        <div className="sticky top-0 bg-cream-50 border-b border-cream-300 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-burgundy-900">
            Checkout Summary
          </h2>
          <button
            type="button"
            onClick={handleCloseAfterSummary}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-espresso-700 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {submittedUrl && placedOrder ? (
            <div className="text-center space-y-5 py-4">
              <div className="w-14 h-14 rounded-full bg-gold-100 text-burgundy-900 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gold-600 tabular-nums">
                  Order Reference · {placedOrder.id}
                </p>
                <h3 className="font-display text-2xl font-semibold text-espresso-900">
                  Order Recorded
                </h3>
                <p className="text-sm text-espresso-700 leading-relaxed max-w-sm mx-auto">
                  Your order has been received by {BUSINESS_SETTINGS.name}. You can also message us on WhatsApp to confirm pricing, dish availability, and delivery timing.
                </p>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <a
                  href={submittedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1F7A4D] text-white text-sm font-semibold hover:bg-[#19653F] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Send Order on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    handleCloseAfterSummary();
                  }}
                  className="w-full min-h-[42px] px-5 py-2 rounded-lg border border-cream-300 text-espresso-700 text-sm font-medium hover:bg-cream-200 transition-colors cursor-pointer"
                >
                  Done &amp; Clear Cart
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Order Preview */}
              <div className="rounded-xl bg-cream-100 border border-cream-300 p-4 space-y-2.5">
                <p className="text-xs font-semibold text-burgundy-900">
                  Selected Items ({items.reduce((acc, i) => acc + i.quantity, 0)})
                </p>
                <ul className="space-y-1.5 text-sm text-espresso-700 max-h-36 overflow-y-auto pr-1">
                  {items.map((entry) => (
                    <li
                      key={entry.item.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="truncate">
                        {entry.item.name} × <span className="tabular-nums">{entry.quantity}</span>
                      </span>
                      <span className="shrink-0 tabular-nums font-medium text-espresso-900">
                        {entry.item.priceNgn === null
                          ? 'Price coming soon'
                          : formatNgn(entry.item.priceNgn * entry.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2.5 border-t border-cream-300 flex items-center justify-between text-sm font-semibold text-burgundy-900">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {allUnpriced ? 'To be confirmed' : formatNgn(pricedSubtotal)}
                  </span>
                </div>
                {hasUnpricedItems && (
                  <p className="text-xs text-espresso-600">
                    One or more dishes are awaiting pricing. Our team will confirm the exact NGN total via WhatsApp.
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-burgundy-900 bg-burgundy-50 border border-burgundy-100 rounded-lg px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              {/* Fulfillment Toggle */}
              <div>
                <span className="block text-sm font-medium text-espresso-900 mb-2">
                  Fulfillment Option
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-cream-200 rounded-lg">
                  {(['delivery', 'pickup'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, fulfillmentType: option }))
                      }
                      className={`min-h-[40px] rounded-md text-sm font-medium capitalize transition-colors cursor-pointer ${
                        form.fulfillmentType === option
                          ? 'bg-cream-50 text-burgundy-900 shadow-sm'
                          : 'text-espresso-700 hover:text-burgundy-900'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-sm font-medium text-espresso-900 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, customerName: e.target.value }))
                    }
                    placeholder="Your name"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-sm font-medium text-espresso-900 mb-1.5"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={form.phoneNumber}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))
                    }
                    placeholder="080..."
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                  />
                </div>
              </div>

              {form.fulfillmentType === 'delivery' && (
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-sm font-medium text-espresso-900 mb-1.5"
                  >
                    Delivery Location (Yenagoa)
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    value={form.deliveryAddress}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, deliveryAddress: e.target.value }))
                    }
                    placeholder="Street, landmark, or area in Yenagoa"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-note"
                  className="block text-sm font-medium text-espresso-900 mb-1.5"
                >
                  Special Instructions <span className="text-espresso-400 font-normal">(optional)</span>
                </label>
                <textarea
                  id="checkout-note"
                  rows={2}
                  value={form.orderNote}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, orderNote: e.target.value }))
                  }
                  placeholder="Spice preference, swallow choice, or note for the kitchen"
                  className="w-full p-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <span>Place Order</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
