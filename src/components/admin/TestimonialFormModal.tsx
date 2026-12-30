import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { adminTestimonialService } from '../../services/menuService';
import type { Testimonial, TestimonialInput } from '../../types/domain';

interface TestimonialFormModalProps {
  isOpen: boolean;
  editingTestimonial: Testimonial | null;
  onClose: () => void;
  onSaved: (testimonial: Testimonial, isNew: boolean) => void;
}

export function TestimonialFormModal({
  isOpen,
  editingTestimonial,
  onClose,
  onSaved,
}: TestimonialFormModalProps) {
  const [authorLabel, setAuthorLabel] = useState('');
  const [locationLabel, setLocationLabel] = useState('Yenagoa');
  const [quote, setQuote] = useState('');
  const [isPlaceholder, setIsPlaceholder] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingTestimonial) {
      setAuthorLabel(editingTestimonial.authorLabel);
      setLocationLabel(editingTestimonial.locationLabel);
      setQuote(editingTestimonial.quote);
      setIsPlaceholder(editingTestimonial.isPlaceholder);
    } else {
      setAuthorLabel('');
      setLocationLabel('Yenagoa');
      setQuote('');
      setIsPlaceholder(false);
    }
  }, [isOpen, editingTestimonial]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedAuthor = authorLabel.trim();
    const trimmedLocation = locationLabel.trim();
    const trimmedQuote = quote.trim();

    if (!trimmedAuthor) {
      setError('Please enter the customer name.');
      return;
    }
    if (!trimmedQuote) {
      setError('Please enter the testimonial quote.');
      return;
    }

    setError(null);
    setIsSaving(true);

    const payload: TestimonialInput = {
      authorLabel: trimmedAuthor,
      locationLabel: trimmedLocation || 'Yenagoa',
      quote: trimmedQuote,
      isPlaceholder,
    };

    try {
      if (editingTestimonial) {
        const updated = await adminTestimonialService.updateTestimonial(
          editingTestimonial.id,
          payload
        );
        onSaved(updated, false);
      } else {
        const created = await adminTestimonialService.createTestimonial(payload);
        onSaved(created, true);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save testimonial.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingTestimonial ? 'Edit testimonial' : 'Add testimonial'}
    >
      <div
        className="fixed inset-0 bg-burgundy-950/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-cream-50 rounded-2xl border border-cream-300 shadow-2xl">
        <div className="sticky top-0 z-10 bg-cream-50 border-b border-cream-300 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-burgundy-900">
            {editingTestimonial ? 'Edit Testimonial' : 'Add Testimonial'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-espresso-700 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label="Close testimonial form"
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
                htmlFor="testimonial-author"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Customer Name
              </label>
              <input
                id="testimonial-author"
                type="text"
                required
                value={authorLabel}
                onChange={(e) => setAuthorLabel(e.target.value)}
                placeholder="e.g., Ebikere T."
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="testimonial-location"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Location / Label
              </label>
              <input
                id="testimonial-location"
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="e.g., Otiotio, Yenagoa"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="testimonial-quote"
              className="block text-sm font-medium text-espresso-900 mb-1.5"
            >
              Customer Review
            </label>
            <textarea
              id="testimonial-quote"
              rows={4}
              required
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Write the verified customer feedback..."
              className="w-full p-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none resize-y"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-espresso-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isPlaceholder}
              onChange={(e) => setIsPlaceholder(e.target.checked)}
              className="w-4 h-4 accent-burgundy-900 rounded"
            />
            <span>Mark as sample placeholder (uncheck for verified guest review)</span>
          </label>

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
              <span>{editingTestimonial ? 'Save Changes' : 'Add Testimonial'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
