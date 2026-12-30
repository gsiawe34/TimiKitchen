import React, { useEffect, useState } from 'react';
import { ArrowRight, Flame, Leaf, MessageCircle, MapPin } from 'lucide-react';
import { BUSINESS_SETTINGS, HERO_IMAGE_URL } from '../config/business';
import { menuService } from '../services/menuService';
import { buildGeneralWhatsAppUrl } from '../services/whatsapp';
import type { Category, CategorySlug, MenuItem, RoutePath, Testimonial } from '../types/domain';
import { FoodImage } from '../components/FoodImage';
import { FoodProductCard } from '../components/FoodProductCard';
import { MenuSkeleton } from '../components/MenuSkeleton';

interface HomePageProps {
  onNavigate: (path: RoutePath, category?: CategorySlug | 'all') => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredItems, setFeaturedItems] = useState<MenuItem[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      setIsLoading(true);
      try {
        const [cats, featured, reviews] = await Promise.all([
          menuService.getCategories(),
          menuService.getFeaturedItems(),
          menuService.getTestimonials(),
        ]);
        if (!active) return;
        setCategories(cats);
        setFeaturedItems(featured);
        setTestimonials(reviews);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col">
      {/* 1. HERO BANNER */}
      <section className="relative bg-burgundy-950 text-cream-50 overflow-hidden">
        {/* Background Food Photography with Measured Contrast Scrim */}
        <div className="absolute inset-0">
          <FoodImage
            src={HERO_IMAGE_URL}
            alt="Abundant spread of authentic Nigerian cuisine including Jollof rice, steaming pepper soup, pepper snail, and fried plantains"
            priority
            className="opacity-85"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-burgundy-950/95 via-burgundy-950/75 to-burgundy-950/35"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-burgundy-950/80 via-transparent to-burgundy-950/25"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-gold-300 tracking-wide">
              Otiotio, Yenagoa · Bayelsa State
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.6vw,4rem)] font-semibold leading-[1.08] tracking-tight text-cream-50 text-balance">
              Taste the Richness of Authentic Nigerian Cuisine.
            </h1>
            <p className="text-base sm:text-lg text-cream-100/90 leading-relaxed max-w-xl">
              Freshly prepared meals, traditional flavours and unforgettable satisfaction.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 rounded-lg bg-spice-600 text-cream-50 text-sm sm:text-base font-semibold hover:bg-spice-500 transition-colors duration-150 cursor-pointer"
              >
                <span>Order Now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href={buildGeneralWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-lg border border-gold-300/60 bg-burgundy-950/40 backdrop-blur-[2px] text-cream-50 text-sm sm:text-base font-medium hover:bg-burgundy-900/70 transition-colors duration-150"
              >
                <MessageCircle className="w-4 h-4 text-gold-300" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy-900 tracking-tight text-balance">
                Popular Categories
              </h2>
              <p className="text-sm sm:text-base text-espresso-700 leading-relaxed">
                Explore authentic Nigerian dishes prepared fresh in five signature kitchen categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/menu', 'all')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-spice-700 hover:text-burgundy-900 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <span>View Full Menu</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onNavigate('/menu', category.slug)}
                className="group text-left flex flex-col bg-cream-50 rounded-xl border border-cream-300 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-gold-500/60 cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200">
                  <FoodImage
                    src={category.imageUrl}
                    alt={`${category.name} at Timi's Kitchen`}
                    fallbackTitle={category.name}
                    className="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-burgundy-900 leading-snug">
                      {category.name}
                    </h3>
                    <p className="text-xs text-espresso-600 mt-1 line-clamp-2 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-spice-700 mt-2">
                    Explore
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED MEALS */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-50 border-y border-cream-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy-900 tracking-tight text-balance">
                Featured Meals
              </h2>
              <p className="text-sm sm:text-base text-espresso-700 leading-relaxed">
                Signature selections from our kitchen, rooted in Bayelsa heritage and Nigerian home cooking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/menu', 'all')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-spice-700 hover:text-burgundy-900 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <span>See All 22 Dishes</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {isLoading ? (
            <MenuSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {featuredItems.map((item) => (
                <FoodProductCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. WHY CHOOSE US */}
      <section className="py-16 sm:py-20 lg:py-24 bg-burgundy-900 text-cream-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-cream-50 tracking-tight text-balance">
              Why Choose Timi&apos;s Kitchen
            </h2>
            <p className="text-sm sm:text-base text-cream-200/85 leading-relaxed">
              Every pot is seasoned with care, honouring authentic Nigerian cooking traditions without shortcuts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 pt-8 border-t border-gold-500/30">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-lg bg-burgundy-800 border border-gold-500/35 flex items-center justify-center text-gold-300">
                <Leaf className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-cream-50">
                Freshly Prepared Meals
              </h3>
              <p className="text-sm text-cream-200/85 leading-relaxed">
                From market-fresh leafy vegetables and seafood to tender slow-braised meats, our soups and rice dishes are prepared with honest ingredients for rich aroma and warmth.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-11 h-11 rounded-lg bg-burgundy-800 border border-gold-500/35 flex items-center justify-center text-gold-300">
                <Flame className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-cream-50">
                Authentic Nigerian Recipes
              </h3>
              <p className="text-sm text-cream-200/85 leading-relaxed">
                Crafted with traditional spices like uziza, scent leaves, locust beans, and palm oil — bringing the unmistakable comfort of Bayelsa Fisherman Soup, Native Soup, and smoky Jollof.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-11 h-11 rounded-lg bg-burgundy-800 border border-gold-500/35 flex items-center justify-center text-gold-300">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-cream-50">
                Local Yenagoa Ordering
              </h3>
              <p className="text-sm text-cream-200/85 leading-relaxed">
                Conveniently located at {BUSINESS_SETTINGS.location}. Build your order online and confirm availability or delivery details directly with our kitchen on WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS (Live from Backend; Placeholders Clearly Identified) */}
      {testimonials.length > 0 && (
        <section className="py-16 sm:py-20 lg:py-24 bg-cream-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10 space-y-2.5">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy-900 tracking-tight text-balance">
                Customer Testimonials
              </h2>
              <p className="text-sm text-espresso-600 leading-relaxed">
                {testimonials.every((entry) => entry.isPlaceholder)
                  ? "Sample placeholders displayed below until verified reviews from Timi's Kitchen guests are supplied and published."
                  : "Reflections shared by guests dining with Timi's Kitchen across Yenagoa."}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {testimonials.map((entry) => (
                <figure
                  key={entry.id}
                  className={
                    entry.isPlaceholder
                      ? 'flex flex-col justify-between bg-cream-50 border border-dashed border-gold-600/50 rounded-xl p-6 gap-6'
                      : 'flex flex-col justify-between bg-cream-50 border border-cream-300 rounded-xl p-6 gap-6'
                  }
                >
                  <div className="space-y-3">
                    {entry.isPlaceholder && (
                      <p className="text-xs font-medium text-gold-600">
                        Sample Placeholder · Awaiting Verified Review
                      </p>
                    )}
                    <blockquote className="text-sm text-espresso-700 leading-relaxed italic">
                      &ldquo;{entry.quote}&rdquo;
                    </blockquote>
                  </div>
                  <figcaption className="pt-4 border-t border-cream-200 text-xs text-espresso-500">
                    <span className="block font-semibold text-espresso-800">
                      {entry.authorLabel}
                    </span>
                    <span className="block mt-0.5">{entry.locationLabel}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
