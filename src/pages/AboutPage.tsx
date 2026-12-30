import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { BUSINESS_SETTINGS, MEDIA_ASSETS } from '../config/business';
import { buildGeneralWhatsAppUrl } from '../services/whatsapp';
import type { RoutePath } from '../types/domain';
import { FoodImage } from '../components/FoodImage';

interface AboutPageProps {
  onNavigate: (path: RoutePath) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-cream-100">
      {/* Header Banner */}
      <section className="bg-burgundy-900 text-cream-50 py-14 sm:py-20 border-b border-gold-600/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs sm:text-sm font-medium text-gold-300 tracking-wide">
              About Timi&apos;s Kitchen
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-tight text-balance">
              Honouring Nigerian &amp; Bayelsa Culinary Heritage.
            </h1>
            <p className="text-base text-cream-200/85 leading-relaxed max-w-2xl">
              Rooted in Otiotio, Yenagoa, Timi&apos;s Kitchen brings together the warmth of home-cooked traditional soups, aromatic pepper soups, and flavourful rice plates prepared fresh for our community.
            </p>
          </div>
        </div>
      </section>

      {/* Split Editorial Story */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-stretch">
          <div className="rounded-2xl overflow-hidden border border-cream-300 bg-cream-200 min-h-[300px]">
            <FoodImage
              src={MEDIA_ASSETS.traditionalSoup}
              alt="Traditional Nigerian Fisherman soup and Egusi soup served in handcrafted clay bowls"
              fallbackTitle="Timi's Kitchen Traditional Soups"
              className="lg:h-full"
            />
          </div>

          <div className="flex flex-col justify-center space-y-6">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy-900 leading-tight text-balance">
              Traditional Flavour, Prepared with Care
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-espresso-700 leading-relaxed">
              <p>
                Great Nigerian food begins with patience and respect for local ingredients. At Timi&apos;s Kitchen, every pot of Goat Meat Pepper Soup, Fisherman Soup, Banga, and smoky Party Jollof is layered carefully with authentic spices, fresh herbs, and rich stock.
              </p>
              <p>
                Whether you are craving a comforting bowl of Yellow Soup or Native Soup, a plate of sizzling Pepper Snail and Gizzard, or a toasted Shawarma wrap on a busy afternoon, our goal is simple: honest meals that feel memorable from the very first spoonful.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
              >
                <span>Explore Our Menu</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={buildGeneralWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg border border-cream-300 bg-cream-50 text-burgundy-900 text-sm font-medium hover:bg-cream-200 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Reach Us on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Kitchen Principles */}
      <section className="py-16 bg-cream-50 border-t border-cream-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-gold-600">01.</p>
              <h3 className="font-display text-2xl font-semibold text-burgundy-900">
                Authentic Spice Profiles
              </h3>
              <p className="text-sm text-espresso-700 leading-relaxed">
                We cook with classic Nigerian seasonings—uziza, scent leaves, ehuru, iru, and palm fruit—preserving regional depth in every soup and rice dish.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-gold-600">02.</p>
              <h3 className="font-display text-2xl font-semibold text-burgundy-900">
                Made for Yenagoa
              </h3>
              <p className="text-sm text-espresso-700 leading-relaxed">
                Based right in {BUSINESS_SETTINGS.location}, we serve local families, professionals, and food lovers looking for dependable homemade taste.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-gold-600">03.</p>
              <h3 className="font-display text-2xl font-semibold text-burgundy-900">
                Transparent Ordering
              </h3>
              <p className="text-sm text-espresso-700 leading-relaxed">
                We never invent prices or hours. Official menu pricing in Nigerian Naira (₦) and operating hours will be published directly once confirmed by our kitchen.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
