import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { MEDIA_ASSETS } from '../../config/business';
import { isSafeImageUrl } from '../../lib/url';
import { adminMenuService } from '../../services/menuService';
import type { Category, CategorySlug, MenuItem, MenuItemInput } from '../../types/domain';
import { FoodImage } from '../FoodImage';

interface DishFormModalProps {
  isOpen: boolean;
  editingDish: MenuItem | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (dish: MenuItem, isNew: boolean) => void;
}

const PRESET_IMAGES = [
  { label: 'Pepper Soup', url: MEDIA_ASSETS.pepperSoup },
  { label: 'Special Delicacies', url: MEDIA_ASSETS.specialDelicacies },
  { label: 'Traditional Soup', url: MEDIA_ASSETS.traditionalSoup },
  { label: 'Rice Platter', url: MEDIA_ASSETS.ricePlatter },
  { label: 'Shawarma', url: MEDIA_ASSETS.shawarma },
];

export function DishFormModal({
  isOpen,
  editingDish,
  categories,
  onClose,
  onSaved,
}: DishFormModalProps) {
  const [name, setName] = useState('');
  const [categorySlug, setCategorySlug] = useState<CategorySlug>('pepper-soup');
  const [description, setDescription] = useState('');
  const [priceText, setPriceText] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(MEDIA_ASSETS.pepperSoup);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingDish) {
      setName(editingDish.name);
      setCategorySlug(editingDish.categorySlug);
      setDescription(editingDish.description);
      setPriceText(editingDish.priceNgn === null ? '' : String(editingDish.priceNgn));
      setImageUrl(editingDish.imageUrl);
      setIsAvailable(editingDish.isAvailable);
      setIsFeatured(editingDish.isFeatured);
    } else {
      setName('');
      setCategorySlug(categories[0]?.slug ?? 'pepper-soup');
      setDescription('');
      setPriceText('');
      setImageUrl(categories[0]?.imageUrl ?? MEDIA_ASSETS.pepperSoup);
      setIsAvailable(true);
      setIsFeatured(false);
    }
  }, [isOpen, editingDish, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be smaller than 2 MB.');
      return;
    }

    setError(null);
    setIsUploading(true);
    try {
      const uploadedUrl = await adminMenuService.uploadDishImage(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const trimmedUrl = imageUrl.trim();

    if (!trimmedName) {
      setError('Please enter a dish name.');
      return;
    }
    if (!trimmedDesc) {
      setError('Please enter a short dish description.');
      return;
    }

    let parsedPrice: number | null = null;
    if (priceText.trim() !== '') {
      const numeric = Number(priceText.trim());
      if (!Number.isFinite(numeric) || numeric < 0) {
        setError('Please enter a valid non-negative price in Naira (₦).');
        return;
      }
      parsedPrice = Math.round(numeric);
    }

    if (trimmedUrl && !isSafeImageUrl(trimmedUrl)) {
      setError('Image URL must start with https://, http://, or /.');
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: MenuItemInput = {
      name: trimmedName,
      categorySlug,
      description: trimmedDesc,
      priceNgn: parsedPrice,
      isAvailable,
      isFeatured,
      imageUrl: trimmedUrl,
    };

    try {
      if (editingDish) {
        const updated = await adminMenuService.updateDish(editingDish.id, payload);
        onSaved(updated, false);
      } else {
        const created = await adminMenuService.createDish(payload);
        onSaved(created, true);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save dish.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingDish ? 'Edit dish' : 'Add new dish'}
    >
      <div
        className="fixed inset-0 bg-burgundy-950/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-cream-50 rounded-2xl border border-cream-300 shadow-2xl">
        <div className="sticky top-0 z-10 bg-cream-50 border-b border-cream-300 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-burgundy-900">
            {editingDish ? 'Edit Dish' : 'Add New Dish'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-espresso-700 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label="Close dish form"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <p
              role="alert"
              className="text-sm text-burgundy-900 bg-burgundy-50 border border-burgundy-100 rounded-lg px-4 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="dish-name"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Dish Name
              </label>
              <input
                id="dish-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Goat Meat Pepper Soup"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="dish-category"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Category
              </label>
              <select
                id="dish-category"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value as CategorySlug)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 focus:border-spice-600 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-description"
              className="block text-sm font-medium text-espresso-900 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="dish-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe ingredients, cooking style, and flavours..."
              className="w-full p-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label
                htmlFor="dish-price"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Price (₦ NGN){' '}
                <span className="font-normal text-espresso-500">(optional)</span>
              </label>
              <input
                id="dish-price"
                type="number"
                min="0"
                step="50"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="Leave blank for Price coming soon"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 tabular-nums placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
            </div>

            <div className="pt-1 sm:pt-7 flex flex-col gap-2.5">
              <label className="inline-flex items-center gap-2.5 text-sm text-espresso-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="w-4 h-4 accent-burgundy-900 rounded"
                />
                <span>Available for ordering</span>
              </label>
              <label className="inline-flex items-center gap-2.5 text-sm text-espresso-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-burgundy-900 rounded"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>
          </div>

          {/* Image Upload, URL, and Quick-Pick */}
          <div className="space-y-3 pt-2 border-t border-cream-200">
            <span className="block text-sm font-medium text-espresso-900">
              Dish Image
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-4 aspect-[4/3] rounded-xl overflow-hidden border border-cream-300 bg-cream-200">
                <FoodImage
                  src={isSafeImageUrl(imageUrl) ? imageUrl : ''}
                  alt={name || 'Dish preview'}
                  fallbackTitle="Preview"
                />
              </div>

              <div className="sm:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                    id="dish-image-file"
                  />
                  <label
                    htmlFor="dish-image-file"
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-cream-300 bg-white text-sm font-medium text-burgundy-900 hover:bg-cream-200 transition-colors cursor-pointer"
                  >
                    {isUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{isUploading ? 'Uploading...' : 'Upload Photo'}</span>
                  </label>
                  <span className="text-xs text-espresso-500">
                    JPG, PNG, or WebP (max 2 MB)
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="dish-image-url"
                    className="block text-xs text-espresso-600 mb-1"
                  >
                    Or paste an image URL
                  </label>
                  <input
                    id="dish-image-url"
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or /uploads/..."
                    className="w-full min-h-[40px] px-3 rounded-lg border border-cream-300 bg-white text-xs text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-espresso-500 mr-1">House photos:</span>
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                        imageUrl === preset.url
                          ? 'bg-burgundy-900 text-cream-50 border-burgundy-900'
                          : 'bg-cream-100 text-espresso-700 border-cream-300 hover:bg-cream-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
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
              disabled={isSaving || isUploading}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{editingDish ? 'Save Changes' : 'Add Dish'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
