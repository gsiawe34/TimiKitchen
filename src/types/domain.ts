/**
 * Shared domain models designed for direct compatibility with future
 * Stage 2 Supabase relational tables (snake_case mapping can be handled
 * cleanly inside the repository implementation).
 */

export type RoutePath = '/' | '/menu' | '/about' | '/contact' | '/admin';

export type CategorySlug =
  | 'pepper-soup'
  | 'special-delicacies'
  | 'traditional-soups'
  | 'rice'
  | 'other-meals';

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: CategorySlug;
  categoryName: string;
  name: string;
  description: string;
  /**
   * Price in Nigerian Naira (₦). Null indicates pricing is pending
   * administrator configuration in Stage 2.
   */
  priceNgn: number | null;
  isAvailable: boolean;
  isFeatured: boolean;
  imageUrl: string;
  imageAlt: string;
  imagePosition?: string;
  sortOrder: number;
}

export interface BusinessSettings {
  name: string;
  tagline: string;
  location: string;
  cityStateCountry: string;
  whatsappRaw: string;
  whatsappDisplay: string;
  currencyCode: 'NGN';
  currencySymbol: '₦';
  /**
   * Null until official operating hours are provided by the business owner.
   */
  openingHours: string | null;
  serviceNote: string;
  email: string | null;
}

export interface Testimonial {
  id: string;
  authorLabel: string;
  locationLabel: string;
  quote: string;
  isPlaceholder: boolean;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export interface CheckoutFormData {
  customerName: string;
  phoneNumber: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  orderNote: string;
}

export interface ContactInquiryData {
  name: string;
  phone: string;
  message: string;
}

export interface MenuQueryOptions {
  categorySlug?: CategorySlug | 'all';
  searchQuery?: string;
  availableOnly?: boolean;
  featuredOnly?: boolean;
}

export type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type OrderSource = 'website' | 'admin';

export interface OrderItem {
  itemId: string;
  name: string;
  categoryName: string;
  unitPriceNgn: number | null;
  quantity: number;
  lineSubtotalNgn: number | null;
}

export interface Order {
  id: string;
  customerName: string;
  phoneNumber: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  orderNote: string;
  items: OrderItem[];
  pricedTotalNgn: number;
  hasUnpricedItems: boolean;
  allUnpriced: boolean;
  status: OrderStatus;
  source: OrderSource;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItemInput {
  name: string;
  categorySlug: CategorySlug;
  description: string;
  priceNgn: number | null;
  isAvailable: boolean;
  isFeatured: boolean;
  imageUrl: string;
}

export interface AdminCreateOrderInput {
  customerName: string;
  phoneNumber: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  orderNote: string;
  items: Array<{ itemId: string; quantity: number }>;
  status?: 'pending' | 'confirmed' | 'completed';
}

export interface CustomerCreateOrderInput {
  customerName: string;
  phoneNumber: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  orderNote: string;
  items: Array<{ itemId: string; quantity: number }>;
}

export interface AdminAuthStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unconfigured' | 'env-required';
  hasEmail?: boolean;
  hasPassword?: boolean;
}

export interface AdminSession {
  token: string;
  email: string;
}

export interface TestimonialInput {
  authorLabel: string;
  locationLabel: string;
  quote: string;
  isPlaceholder: boolean;
}


