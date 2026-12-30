import React from 'react';

interface MenuSkeletonProps {
  count?: number;
}

export function MenuSkeleton({ count = 6 }: MenuSkeletonProps) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
      aria-busy="true"
      aria-label="Loading menu items"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col bg-cream-50 rounded-xl border border-cream-300 overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] w-full bg-cream-200" />
          <div className="p-5 space-y-3">
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-cream-200" />
              <div className="h-3 w-16 rounded bg-cream-200" />
            </div>
            <div className="h-5 w-3/4 rounded bg-cream-200" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-full rounded bg-cream-200" />
              <div className="h-3.5 w-5/6 rounded bg-cream-200" />
            </div>
            <div className="pt-4 mt-2 border-t border-cream-200 flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-cream-200" />
              <div className="h-10 w-28 rounded-lg bg-cream-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
