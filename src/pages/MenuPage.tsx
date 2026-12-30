import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { menuService } from '../services/menuService';
import { cn } from '../lib/format';
import type { Category, CategorySlug, MenuItem } from '../types/domain';
import { FoodProductCard } from '../components/FoodProductCard';
import { MenuSkeleton } from '../components/MenuSkeleton';

interface MenuPageProps {
  initialCategory?: CategorySlug | 'all';
}

export function MenuPage({ initialCategory = 'all' }: MenuPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>(
    initialCategory
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [cats, allItems] = await Promise.all([
          menuService.getCategories(),
          menuService.getMenuItems(),
        ]);
        if (!active) return;
        setCategories(cats);
        setItems(allItems);
      } catch {
        if (active) {
          setLoadError('Unable to load the menu right now. Please try again.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) {
        return false;
      }
      if (availableOnly && !item.isAvailable) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [items, selectedCategory, availableOnly, searchQuery]);

  const activeCategoryObj = useMemo(
    () => categories.find((cat) => cat.slug === selectedCategory) ?? null,
    [categories, selectedCategory]
  );

  const hasActiveFilters =
    selectedCategory !== 'all' || searchQuery.trim().length > 0 || availableOnly;

  const clearFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setAvailableOnly(false);
  };

  return (
    <div className="bg-cream-100 min-h-[70vh] pb-20">
      {/* Menu Page Header */}
      <section className="bg-burgundy-900 text-cream-50 py-14 sm:py-16 border-b border-gold-600/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs sm:text-sm font-medium text-gold-300 tracking-wide">
            Timi&apos;s Kitchen · Otiotio, Yenagoa
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-balance">
            Our Food Menu
          </h1>
          <p className="text-sm sm:text-base text-cream-200/85 max-w-2xl leading-relaxed">
            Explore authentic pepper soups, sizzling delicacies, heritage traditional soups, rice dishes, and toasted shawarma. Official prices in Nigerian Naira (₦) will be published shortly.
          </p>
        </div>
      </section>

      {/* Search & Category Filter Controls */}
      <section className="bg-cream-50 border-b border-cream-300 sticky top-16 md:top-[72px] z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          {/* Search Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-lg">
              <Search
                className="w-4 h-4 text-espresso-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search meals (e.g., Goat Meat, Fisherman, Jollof)..."
                aria-label="Search meals"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-espresso-400 hover:text-burgundy-900 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4">
              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  availableOnly
                    ? 'bg-burgundy-900 text-cream-50 border-burgundy-900'
                    : 'bg-cream-50 text-espresso-700 border-cream-300 hover:bg-cream-200'
                )}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Available Only</span>
              </button>

              <span className="text-xs sm:text-sm text-espresso-500 tabular-nums whitespace-nowrap shrink-0">
                {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'}
              </span>
            </div>
          </div>

          {/* Horizontal Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter menu by category"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                selectedCategory === 'all'
                  ? 'bg-burgundy-900 text-cream-50'
                  : 'bg-cream-200/70 text-espresso-700 hover:bg-cream-200 hover:text-burgundy-900'
              )}
            >
              All Categories
            </button>

            {categories.map((category) => {
              const isSelected = selectedCategory === category.slug;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategory(category.slug)}
                  className={cn(
                    'min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-burgundy-900 text-cream-50'
                      : 'bg-cream-200/70 text-espresso-700 hover:bg-cream-200 hover:text-burgundy-900'
                  )}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Menu Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {activeCategoryObj && (
          <div className="mb-8 space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-burgundy-900">
              {activeCategoryObj.name}
            </h2>
            <p className="text-sm text-espresso-700 max-w-2xl leading-relaxed">
              {activeCategoryObj.description}
            </p>
          </div>
        )}

        {loadError && (
          <div className="rounded-xl bg-burgundy-50 border border-burgundy-100 p-6 text-center space-y-2">
            <p className="text-sm font-medium text-burgundy-900">{loadError}</p>
          </div>
        )}

        {isLoading ? (
          <MenuSkeleton count={6} />
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-cream-50 border border-cream-300 px-6 py-16 text-center max-w-lg mx-auto space-y-4">
            <h2 className="font-display text-2xl font-semibold text-burgundy-900">
              No dishes found
            </h2>
            <p className="text-sm text-espresso-600 leading-relaxed">
              We could not find any meals matching your current search or category filter. Try another keyword or reset your filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredItems.map((item) => (
              <FoodProductCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
