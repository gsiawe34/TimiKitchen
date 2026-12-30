import React, { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { cn } from '../lib/format';
import type { RoutePath } from '../types/domain';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPath: RoutePath;
  onNavigate: (path: RoutePath) => void;
}

const NAV_ITEMS: Array<{ label: string; path: RoutePath }> = [
  { label: 'Home', path: '/' },
  { label: 'Menu', path: '/menu' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Admin', path: '/admin' },
];

export function Header({ currentPath, onNavigate }: HeaderProps) {
  const { totalItems, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentPath]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: RoutePath) => {
    e.preventDefault();
    onNavigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-cream-50/95 backdrop-blur-md border-b border-cream-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="#/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md focus-visible:outline-spice-600"
          aria-label="Timi's Kitchen home"
        >
          <BrandLogo variant="dark" />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={cn(
                  'relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
                  isActive
                    ? 'text-burgundy-900'
                    : 'text-espresso-700 hover:text-burgundy-900'
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-0 right-0 -bottom-0.5 h-[2px] bg-spice-600 transition-opacity duration-150',
                    isActive ? 'opacity-100' : 'opacity-0'
                  )}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Cart action (+ mobile nav toggle on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-burgundy-900 text-cream-50 text-sm font-medium whitespace-nowrap shrink-0 hover:bg-burgundy-800 transition-colors duration-150 cursor-pointer"
            aria-label={`Open shopping cart with ${totalItems} item${totalItems === 1 ? '' : 's'}`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span className="tabular-nums text-xs font-semibold text-gold-300">
              ({totalItems})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-cream-300 text-burgundy-900 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-cream-50 border-t border-cream-300 px-4 py-3"
        >
          <div className="flex flex-col divide-y divide-cream-200">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  className={cn(
                    'py-3.5 px-2 text-base font-medium transition-colors flex items-center justify-between min-h-[44px]',
                    isActive
                      ? 'text-burgundy-900 font-semibold'
                      : 'text-espresso-700 hover:text-burgundy-900'
                  )}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="text-xs font-medium text-spice-600">Current</span>
                  )}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
