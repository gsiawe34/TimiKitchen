import { SEED_MENU_ITEMS } from '../data/menuItems';
import type { CartItem } from '../types/domain';

const CART_STORAGE_KEY = 'timis_kitchen_cart_v1';

interface PersistedCartEntry {
  itemId: string;
  quantity: number;
}

export function loadCartFromStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validItems: CartItem[] = [];
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === 'object' &&
        'itemId' in entry &&
        'quantity' in entry &&
        typeof (entry as PersistedCartEntry).itemId === 'string' &&
        typeof (entry as PersistedCartEntry).quantity === 'number' &&
        (entry as PersistedCartEntry).quantity > 0
      ) {
        const matched = SEED_MENU_ITEMS.find(
          (menuItem) => menuItem.id === (entry as PersistedCartEntry).itemId
        );
        if (matched) {
          validItems.push({
            item: matched,
            quantity: Math.min(99, Math.floor((entry as PersistedCartEntry).quantity)),
          });
        }
      }
    }

    return validItems;
  } catch {
    return [];
  }
}

export function saveCartToStorage(items: CartItem[]): void {
  try {
    const payload: PersistedCartEntry[] = items.map((entry) => ({
      itemId: entry.item.id,
      quantity: entry.quantity,
    }));
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}
