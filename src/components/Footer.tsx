import React from 'react';
import { MapPin, MessageCircle, Clock } from 'lucide-react';
import { BUSINESS_SETTINGS } from '../config/business';
import { buildGeneralWhatsAppUrl } from '../services/whatsapp';
import type { CategorySlug, RoutePath } from '../types/domain';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (path: RoutePath, category?: CategorySlug | 'all') => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-burgundy-950 text-cream-100 border-t border-gold-600/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-block"
            >
              <BrandLogo variant="light" />
            </a>
            <p className="text-sm text-cream-200/80 leading-relaxed max-w-xs">
              Authentic Nigerian flavours prepared fresh in Otiotio, Yenagoa — celebrating classic pepper soups, rich traditional soups, and comforting house favourites.
            </p>
          </div>

          {/* Navigation Column */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-gold-300 tracking-wide mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Home', path: '/' as RoutePath },
                { label: 'Full Menu', path: '/menu' as RoutePath },
                { label: 'About Us', path: '/about' as RoutePath },
                { label: 'Contact Us', path: '/contact' as RoutePath },
                { label: 'Admin Portal', path: '/admin' as RoutePath },
              ].map((link) => (
                <li key={link.path}>
                  <a
                    href={`#${link.path}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.path);
                    }}
                    className="text-cream-200/80 hover:text-gold-300 transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories Column */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-gold-300 tracking-wide mb-4">
              Kitchen Categories
            </h3>
            <ul className="space-y-2.5 text-sm">
              {(
                [
                  { label: 'Pepper Soup', slug: 'pepper-soup' },
                  { label: 'Special Delicacies', slug: 'special-delicacies' },
                  { label: 'Traditional Soups', slug: 'traditional-soups' },
                  { label: 'Rice Dishes', slug: 'rice' },
                  { label: 'Other Meals', slug: 'other-meals' },
                ] as Array<{ label: string; slug: CategorySlug }>
              ).map((cat) => (
                <li key={cat.slug}>
                  <a
                    href={`#/menu?category=${cat.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/menu', cat.slug);
                    }}
                    className="text-cream-200/80 hover:text-gold-300 transition-colors"
                  >
                    {cat.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-gold-300 tracking-wide mb-4">
              Contact & Location
            </h3>
            <ul className="space-y-3.5 text-sm text-cream-200/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-300 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{BUSINESS_SETTINGS.location}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-gold-300 mt-0.5 shrink-0" aria-hidden="true" />
                <a
                  href={buildGeneralWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold-300 transition-colors tabular-nums"
                >
                  WhatsApp: {BUSINESS_SETTINGS.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-gold-300 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {BUSINESS_SETTINGS.openingHours ?? 'Operating hours to be confirmed'}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-cream-200/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream-200/70">
          <p>
            &copy; {currentYear} {BUSINESS_SETTINGS.name}. All rights reserved.
          </p>
          <p>Otiotio, Yenagoa, Bayelsa State · Prices in Nigerian Naira (₦)</p>
        </div>
      </div>
    </footer>
  );
}
