import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import { formatNgn } from '../../lib/format';
import { orderService } from '../../services/orderService';
import type { MenuItem, Order } from '../../types/domain';

interface AdminOrderModalProps {
  isOpen: boolean;
  menuItems: MenuItem[];
  onClose: () => void;
  onOrderCreated: (order: Order) => void;
}

export function AdminOrderModal({
  isOpen,
  menuItems,
  onClose,
  onOrderCreated,
}: AdminOrderModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [status, setStatus] = useState<'pending' | 'confirmed' | 'completed'>('confirmed');
  const [dishSearch, setDishSearch] = useState('');
  const [selected, setSelected] = useState<Array<{ itemId: string; quantity: number }>>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCustomerName('');
    setPhoneNumber('');
    setFulfillmentType('delivery');
    setDeliveryAddress('');
    setOrderNote('');
    setStatus('confirmed');
    setDishSearch('');
    setSelected([]);
    setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const menuById = useMemo(
    () => new Map(menuItems.map((m) => [m.id, m])),
    [menuItems]
  );

  const filteredMenu = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
      );
    });
  }, [menuItems, dishSearch]);

  const totals = useMemo(() => {
    let priced = 0;
    let unpriced = 0;
    for (const line of selected) {
      const dish = menuById.get(line.itemId);
      if (!dish) continue;
      if (dish.priceNgn === null) {
        unpriced += 1;
      } else {
        priced += dish.priceNgn * line.quantity;
      }
    }
    return {
      priced,
      hasUnpriced: unpriced > 0,
      allUnpriced: selected.length > 0 && unpriced === selected.length,
    };
  }, [selected, menuById]);

  if (!isOpen) return null;

  const addDish = (itemId: string) => {
    setSelected((prev) => {
      const idx = prev.findIndex((entry) => entry.itemId === itemId);
      if (idx === -1) return [...prev, { itemId, quantity: 1 }];
      return prev.map((entry, i) =>
        i === idx ? { ...entry, quantity: Math.min(99, entry.quantity + 1) } : entry
      );
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setSelected((prev) =>
      prev
        .map((entry) =>
          entry.itemId === itemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const removeDish = (itemId: string) => {
    setSelected((prev) => prev.filter((entry) => entry.itemId !== itemId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }
    if (!phoneNumber.trim()) {
      setError('Customer phone number is required.');
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setError('Please enter the delivery location.');
      return;
    }
    if (selected.length === 0) {
      setError('Please select at least one dish for this order.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      const order = await orderService.placeAdminOrder({
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        fulfillmentType,
        deliveryAddress: deliveryAddress.trim(),
        orderNote: orderNote.trim(),
        status,
        items: selected,
      });
      onOrderCreated(order);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Place order as admin"
    >
      <div
        className="fixed inset-0 bg-burgundy-950/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-cream-50 rounded-2xl border border-cream-300 shadow-2xl">
        <div className="sticky top-0 z-10 bg-cream-50 border-b border-cream-300 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-burgundy-900">
            Place Customer Order
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-espresso-700 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label="Close place order modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <p
              role="alert"
              className="text-sm text-burgundy-900 bg-burgundy-50 border border-burgundy-100 rounded-lg px-4 py-2.5"
            >
              {error}
            </p>
          )}

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="admin-order-name"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Customer Name
              </label>
              <input
                id="admin-order-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer full name"
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-order-phone"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Phone Number
              </label>
              <input
                id="admin-order-phone"
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="080..."
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-order-status"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Initial Status
              </label>
              <select
                id="admin-order-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'pending' | 'confirmed' | 'completed')
                }
                className="w-full min-h-[42px] px-3 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-medium text-espresso-900 mb-1.5">
                Order Type
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-cream-200 rounded-lg">
                {(['delivery', 'pickup'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFulfillmentType(option)}
                    className={`min-h-[36px] rounded-md text-sm font-medium capitalize transition-colors cursor-pointer ${
                      fulfillmentType === option
                        ? 'bg-cream-50 text-burgundy-900 shadow-sm'
                        : 'text-espresso-700 hover:text-burgundy-900'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {fulfillmentType === 'delivery' && (
              <div>
                <label
                  htmlFor="admin-order-address"
                  className="block text-sm font-medium text-espresso-900 mb-1.5"
                >
                  Delivery Address
                </label>
                <input
                  id="admin-order-address"
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street or landmark in Yenagoa"
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Dish Picker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-cream-200">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-burgundy-900">
                  Add Dishes
                </span>
              </div>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-espresso-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Search dishes..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
                />
              </div>
              <ul className="max-h-56 overflow-y-auto divide-y divide-cream-200 border border-cream-300 rounded-xl bg-white">
                {filteredMenu.length === 0 ? (
                  <li className="p-4 text-xs text-espresso-500 text-center">
                    No matching dishes.
                  </li>
                ) : (
                  filteredMenu.map((dish) => (
                    <li
                      key={dish.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-cream-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-espresso-900 truncate">
                          {dish.name}
                        </p>
                        <p className="text-xs text-espresso-500 tabular-nums">
                          {dish.categoryName} · {formatNgn(dish.priceNgn)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addDish(dish.id)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-burgundy-900 text-cream-50 text-xs font-medium hover:bg-burgundy-800 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>

            {/* Selected Order Summary */}
            <div className="space-y-3">
              <span className="text-sm font-semibold text-burgundy-900 block">
                Selected Items ({selected.reduce((sum, l) => sum + l.quantity, 0)})
              </span>
              <div className="border border-cream-300 rounded-xl bg-cream-100/70 p-3.5 min-h-[210px] flex flex-col justify-between">
                {selected.length === 0 ? (
                  <p className="text-xs text-espresso-500 text-center my-auto py-8">
                    Select dishes from the list to build this order.
                  </p>
                ) : (
                  <ul className="divide-y divide-cream-200 max-h-48 overflow-y-auto pr-1">
                    {selected.map((line) => {
                      const dish = menuById.get(line.itemId);
                      if (!dish) return null;
                      return (
                        <li
                          key={line.itemId}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-espresso-900 truncate">
                              {dish.name}
                            </p>
                            <p className="text-xs text-espresso-500 tabular-nums">
                              {dish.priceNgn === null
                                ? 'Price coming soon'
                                : formatNgn(dish.priceNgn * line.quantity)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQty(line.itemId, -1)}
                              className="w-7 h-7 inline-flex items-center justify-center rounded border border-cream-300 bg-white text-espresso-700 hover:bg-cream-200 cursor-pointer"
                              aria-label={`Decrease ${dish.name}`}
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(line.itemId, 1)}
                              className="w-7 h-7 inline-flex items-center justify-center rounded border border-cream-300 bg-white text-espresso-700 hover:bg-cream-200 cursor-pointer"
                              aria-label={`Increase ${dish.name}`}
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDish(line.itemId)}
                              className="p-1 text-espresso-400 hover:text-burgundy-800 cursor-pointer"
                              aria-label={`Remove ${dish.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="pt-3 mt-3 border-t border-cream-300 flex items-center justify-between text-sm font-semibold text-burgundy-900">
                  <span>Order Total</span>
                  <span className="tabular-nums">
                    {selected.length === 0
                      ? '₦0'
                      : totals.allUnpriced
                      ? 'To be confirmed'
                      : `${formatNgn(totals.priced)}${totals.hasUnpriced ? ' +' : ''}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-order-note"
              className="block text-sm font-medium text-espresso-900 mb-1.5"
            >
              Notes <span className="font-normal text-espresso-400">(optional)</span>
            </label>
            <input
              id="admin-order-note"
              type="text"
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              placeholder="Phone call order, extra pepper, swallow choice..."
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
            />
          </div>

          <div className="pt-4 border-t border-cream-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-lg border border-cream-300 text-espresso-700 text-sm font-medium hover:bg-cream-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>Place Order</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
