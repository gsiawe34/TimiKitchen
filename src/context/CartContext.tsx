import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getCartTotals } from '../lib/format';
import { loadCartFromStorage, saveCartToStorage } from '../services/cartStorage';
import type { CartItem, MenuItem } from '../types/domain';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  pricedSubtotal: number;
  hasUnpricedItems: boolean;
  allUnpriced: boolean;
  isDrawerOpen: boolean;
  isCheckoutOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  openCheckout: () => void;
  closeCheckout: () => void;
  addItem: (item: MenuItem) => void;
  removeItem: (itemId: string) => void;
  increaseQuantity: (itemId: string) => void;
  decreaseQuantity: (itemId: string) => void;
  syncWithMenu: (latestMenu: MenuItem[]) => void;
  clearCart: () => void;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCartFromStorage());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveCartToStorage(items);
  }, [items]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const addItem = useCallback(
    (item: MenuItem) => {
      if (!item.isAvailable) return;
      setItems((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.item.id === item.id);
        if (existingIndex === -1) {
          return [...prev, { item, quantity: 1 }];
        }
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? { ...entry, quantity: Math.min(99, entry.quantity + 1) }
            : entry
        );
      });
      showToast(`Added ${item.name} to your cart`);
    },
    [showToast]
  );

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
  }, []);

  const increaseQuantity = useCallback((itemId: string) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.item.id === itemId
          ? { ...entry, quantity: Math.min(99, entry.quantity + 1) }
          : entry
      )
    );
  }, []);

  const decreaseQuantity = useCallback((itemId: string) => {
    setItems((prev) =>
      prev
        .map((entry) =>
          entry.item.id === itemId
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const syncWithMenu = useCallback((latestMenu: MenuItem[]) => {
    const byId = new Map(latestMenu.map((m) => [m.id, m]));
    setItems((prev) =>
      prev
        .map((entry) => {
          const fresh = byId.get(entry.item.id);
          return fresh ? { ...entry, item: fresh } : null;
        })
        .filter((entry): entry is CartItem => entry !== null)
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const openCheckout = useCallback(() => {
    setIsDrawerOpen(false);
    setIsCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);

  const totals = useMemo(() => getCartTotals(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: totals.totalItems,
      pricedSubtotal: totals.pricedSubtotal,
      hasUnpricedItems: totals.hasUnpricedItems,
      allUnpriced: totals.allUnpriced,
      isDrawerOpen,
      isCheckoutOpen,
      toastMessage,
      openDrawer,
      closeDrawer,
      openCheckout,
      closeCheckout,
      addItem,
      removeItem,
      increaseQuantity,
      decreaseQuantity,
      syncWithMenu,
      clearCart,
      dismissToast,
    }),
    [
      items,
      totals,
      isDrawerOpen,
      isCheckoutOpen,
      toastMessage,
      openDrawer,
      closeDrawer,
      openCheckout,
      closeCheckout,
      addItem,
      removeItem,
      increaseQuantity,
      decreaseQuantity,
      syncWithMenu,
      clearCart,
      dismissToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
