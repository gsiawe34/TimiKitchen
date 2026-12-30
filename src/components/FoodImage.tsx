import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '../lib/format';

interface FoodImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  priority?: boolean;
  fallbackTitle?: string;
}

/**
 * Resilient food image component obeying Zero-Broken-Image fallback rules.
 */
export function FoodImage({
  src,
  alt,
  className,
  objectPosition = 'center center',
  priority = false,
  fallbackTitle,
}: FoodImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-burgundy-900 via-burgundy-800 to-spice-700 text-cream-100 p-4 text-center',
          className
        )}
      >
        <UtensilsCrossed className="w-7 h-7 text-gold-300" aria-hidden="true" />
        {fallbackTitle && (
          <span className="font-display text-sm font-medium tracking-wide">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      style={{ objectPosition }}
      className={cn('w-full h-full object-cover', className)}
    />
  );
}
