import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { cn, formatNgn } from '../lib/format';
import type { MenuItem } from '../types/domain';
import { FoodImage } from './FoodImage';

interface FoodProductCardProps {
  item: MenuItem;
}

export function FoodProductCard({ item }: FoodProductCardProps) {
  const { addItem, items } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const existingInCart = items.find((entry) => entry.item.id === item.id);
  const priceDisplay = formatNgn(item.priceNgn);
  const isPricePending = item.priceNgn === null;

  const handleAdd = () => {
    if (!item.isAvailable) return;
    addItem(item);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col h-full bg-cream-50 rounded-xl border border-cream-300 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-gold-500/50">
      {/* Uniform 4:3 Food Photograph */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200 shrink-0">
        <FoodImage
          src={item.imageUrl}
          alt={item.imageAlt}
          objectPosition={item.imagePosition}
          fallbackTitle={item.name}
          className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-espresso-500">
          <span className="truncate font-medium">{item.categoryName}</span>
          <span className="shrink-0 flex items-center gap-1.5">
            <span aria-hidden="true">·</span>
            <span
              className={cn(
                'font-medium',
                item.isAvailable ? 'text-burgundy-800' : 'text-espresso-400'
              )}
            >
              {item.isAvailable ? 'Available' : 'Unavailable'}
            </span>
          </span>
        </div>

        {/* Title */}
        <h3 className="font-display text-xl font-semibold text-espresso-900 leading-snug">
          {item.name}
        </h3>

        {/* Description */}
        <p className="text-sm text-espresso-700 leading-relaxed line-clamp-3 flex-1">
          {item.description}
        </p>

        {/* Price + Action baseline */}
        <div className="pt-4 mt-auto border-t border-cream-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span
              className={cn(
                'block text-sm font-semibold tabular-nums truncate',
                isPricePending ? 'text-gold-600' : 'text-burgundy-900'
              )}
            >
              {priceDisplay}
            </span>
            {existingInCart && (
              <span className="block text-[11px] text-espresso-500 tabular-nums mt-0.5">
                {existingInCart.quantity} in cart
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!item.isAvailable}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer',
              !item.isAvailable &&
                'bg-cream-200 text-espresso-400 cursor-not-allowed',
              item.isAvailable &&
                !justAdded &&
                'bg-spice-600 text-cream-50 hover:bg-spice-700',
              item.isAvailable &&
                justAdded &&
                'bg-burgundy-900 text-cream-50'
            )}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
