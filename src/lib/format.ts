import type { CartItem } from '../types/domain';

export const PRICE_PENDING_LABEL = 'Price coming soon';

/**
 * Formats Nigerian Naira amounts with standard thousands separators.
 * Returns "Price coming soon" when pricing has not yet been supplied.
 */
export function formatNgn(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return PRICE_PENDING_LABEL;
  }

  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Calculates the line item subtotal, returning null when the item lacks pricing.
 */
export function getLineSubtotal(cartItem: CartItem): number | null {
  if (cartItem.item.priceNgn === null) {
    return null;
  }
  return cartItem.item.priceNgn * cartItem.quantity;
}

/**
 * Summarizes the cart total while remaining transparent if any items
 * are still awaiting administrator pricing.
 */
export function getCartTotals(items: CartItem[]): {
  pricedSubtotal: number;
  hasUnpricedItems: boolean;
  allUnpriced: boolean;
  totalItems: number;
} {
  let pricedSubtotal = 0;
  let unpricedCount = 0;
  let totalItems = 0;

  for (const entry of items) {
    totalItems += entry.quantity;
    if (entry.item.priceNgn === null) {
      unpricedCount += 1;
    } else {
      pricedSubtotal += entry.item.priceNgn * entry.quantity;
    }
  }

  return {
    pricedSubtotal,
    hasUnpricedItems: unpricedCount > 0,
    allUnpriced: items.length > 0 && unpricedCount === items.length,
    totalItems,
  };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
