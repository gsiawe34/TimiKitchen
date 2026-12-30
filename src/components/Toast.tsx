import React from 'react';
import { Check, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function Toast() {
  const { toastMessage, dismissToast, openDrawer } = useCart();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-sm bg-burgundy-900 text-cream-50 border border-gold-500/40 rounded-xl shadow-xl px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Check className="w-4 h-4 text-gold-300 shrink-0" aria-hidden="true" />
        <span className="text-sm font-medium truncate">{toastMessage}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            dismissToast();
            openDrawer();
          }}
          className="text-xs font-semibold text-gold-300 hover:underline whitespace-nowrap cursor-pointer"
        >
          View Cart
        </button>
        <button
          type="button"
          onClick={dismissToast}
          className="p-1 text-cream-200/70 hover:text-cream-50 cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
