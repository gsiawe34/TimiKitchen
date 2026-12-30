import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  showText?: boolean;
}

/**
 * Geometric culinary monogram for Timi's Kitchen representing a steaming
 * traditional clay pot framed by a refined gold arch.
 */
export function BrandLogo({ variant = 'dark', showText = true }: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="8"
          fill={isLight ? '#4A0E1B' : '#4A0E1B'}
          stroke={isLight ? '#DFC47B' : '#C59B38'}
          strokeWidth="1.25"
        />
        <path
          d="M11 19C11 23.4183 14.134 26.5 18 26.5C21.866 26.5 25 23.4183 25 19H11Z"
          fill="#C59B38"
        />
        <path
          d="M9.5 17.5H26.5"
          stroke="#FAF6F0"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M15 13.5C15 12 16 11.2 16 9.8"
          stroke="#DFC47B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M18 14C18 12.1 19.2 11 19.2 9"
          stroke="#FAF6F0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M21 13.5C21 12 22 11.2 22 9.8"
          stroke="#DFC47B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <span
          className={`font-display text-xl font-semibold tracking-tight leading-none ${
            isLight ? 'text-cream-50' : 'text-burgundy-900'
          }`}
        >
          Timi&apos;s Kitchen
        </span>
      )}
    </span>
  );
}
