import { MEDIA_ASSETS } from '../config/business';
import type { Category } from '../types/domain';

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'pepper-soup',
    slug: 'pepper-soup',
    name: 'Pepper Soup',
    description: 'Spiced Nigerian pepper soups.',
    imageUrl: MEDIA_ASSETS.pepperSoup,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'special-delicacies',
    slug: 'special-delicacies',
    name: 'Special Delicacies',
    description: 'Peppered dishes with bold Nigerian flavors.',
    imageUrl: MEDIA_ASSETS.specialDelicacies,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'traditional-soups',
    slug: 'traditional-soups',
    name: 'Traditional Soups',
    description: 'Traditional Nigerian soups and Bayelsa specialties.',
    imageUrl: MEDIA_ASSETS.traditionalSoup,
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'rice',
    slug: 'rice',
    name: 'Rice Dishes',
    description: 'Nigerian rice dishes.',
    imageUrl: MEDIA_ASSETS.ricePlatter,
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'other-meals',
    slug: 'other-meals',
    name: 'Other Meals',
    description: 'Toasted wraps and other meals.',
    imageUrl: MEDIA_ASSETS.shawarma,
    sortOrder: 5,
    isActive: true,
  },
];
