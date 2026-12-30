import { BUSINESS_SETTINGS } from '../config/business';
import { SEED_CATEGORIES } from '../data/categories';
import { SEED_MENU_ITEMS } from '../data/menuItems';
import { SAMPLE_TESTIMONIALS } from '../data/testimonials';
import type {
  BusinessSettings,
  Category,
  MenuItem,
  MenuItemInput,
  MenuQueryOptions,
  Testimonial,
  TestimonialInput,
} from '../types/domain';
import { apiRequest } from './apiClient';
import type { MenuRepository } from './repository';

/**
 * Live API-backed repository calling Express routes (/api/categories, /api/menu).
 * Stage 2 can swap this single implementation for SupabaseMenuRepository.
 */
export class ApiMenuRepository implements MenuRepository {
  async getCategories(): Promise<Category[]> {
    try {
      return await apiRequest<Category[]>('/api/categories');
    } catch {
      return [...SEED_CATEGORIES]
        .filter((category) => category.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
  }

  async getMenuItems(options?: MenuQueryOptions): Promise<MenuItem[]> {
    let items: MenuItem[];
    try {
      items = await apiRequest<MenuItem[]>('/api/menu');
    } catch {
      items = [...SEED_MENU_ITEMS];
    }

    let results = [...items];

    if (options?.categorySlug && options.categorySlug !== 'all') {
      results = results.filter((item) => item.categorySlug === options.categorySlug);
    }

    if (options?.availableOnly) {
      results = results.filter((item) => item.isAvailable);
    }

    if (options?.featuredOnly) {
      results = results.filter((item) => item.isFeatured);
    }

    if (options?.searchQuery && options.searchQuery.trim().length > 0) {
      const term = options.searchQuery.trim().toLowerCase();
      results = results.filter(
        (item) =>
          item.name.toLowerCase().includes(term) ||
          item.description.toLowerCase().includes(term) ||
          item.categoryName.toLowerCase().includes(term)
      );
    }

    return results;
  }

  async getFeaturedItems(): Promise<MenuItem[]> {
    return this.getMenuItems({ featuredOnly: true });
  }

  async getMenuItemBySlug(slug: string): Promise<MenuItem | null> {
    const items = await this.getMenuItems();
    return items.find((item) => item.slug === slug) ?? null;
  }

  async getBusinessSettings(): Promise<BusinessSettings> {
    return BUSINESS_SETTINGS;
  }

  async getTestimonials(): Promise<Testimonial[]> {
    try {
      return await apiRequest<Testimonial[]>('/api/testimonials');
    } catch {
      return [...SAMPLE_TESTIMONIALS];
    }
  }
}

export const menuService: MenuRepository = new ApiMenuRepository();

export const adminMenuService = {
  async createDish(input: MenuItemInput): Promise<MenuItem> {
    return apiRequest<MenuItem>('/api/admin/menu', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(input),
    });
  },

  async updateDish(id: string, input: MenuItemInput): Promise<MenuItem> {
    return apiRequest<MenuItem>(`/api/admin/menu/${encodeURIComponent(id)}`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(input),
    });
  },

  async deleteDish(id: string): Promise<{ ok: boolean; id: string }> {
    return apiRequest<{ ok: boolean; id: string }>(
      `/api/admin/menu/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  },

  async uploadDishImage(file: File): Promise<string> {
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read image file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

    const res = await apiRequest<{ imageUrl: string }>('/api/admin/upload', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ dataBase64 }),
    });
    return res.imageUrl;
  },
};

export const adminTestimonialService = {
  async createTestimonial(input: TestimonialInput): Promise<Testimonial> {
    return apiRequest<Testimonial>('/api/admin/testimonials', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(input),
    });
  },

  async updateTestimonial(id: string, input: TestimonialInput): Promise<Testimonial> {
    return apiRequest<Testimonial>(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        auth: true,
        body: JSON.stringify(input),
      }
    );
  },

  async deleteTestimonial(id: string): Promise<{ ok: boolean; id: string }> {
    return apiRequest<{ ok: boolean; id: string }>(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  },
};
