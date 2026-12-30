import type {
  BusinessSettings,
  Category,
  MenuItem,
  MenuQueryOptions,
  Testimonial,
} from '../types/domain';

/**
 * Repository contract separating UI components from data storage.
 * Stage 2 can provide a SupabaseMenuRepository implementing this
 * interface without modifying pages or components.
 */
export interface MenuRepository {
  getCategories(): Promise<Category[]>;
  getMenuItems(options?: MenuQueryOptions): Promise<MenuItem[]>;
  getFeaturedItems(): Promise<MenuItem[]>;
  getMenuItemBySlug(slug: string): Promise<MenuItem | null>;
  getBusinessSettings(): Promise<BusinessSettings>;
  getTestimonials(): Promise<Testimonial[]>;
}
