import type { CategorySlug, MenuItem } from '../types/domain';
import { SEED_CATEGORIES } from './categories';

const dishes = [
  ['goat-meat-pepper-soup', 'Goat Meat Pepper Soup', 'pepper-soup', 'Goat meat simmered in a fragrant pepper soup broth.', true],
  ['pepper-snail', 'Pepper Snail', 'special-delicacies', 'Snail tossed in a spicy pepper sauce.', true],
  ['peppered-gizzard', 'Peppered Gizzard', 'special-delicacies', 'Gizzard coated in a spicy pepper sauce.', false],
  ['fisherman-soup', 'Fisherman Soup', 'traditional-soups', 'A Bayelsa soup made with fish and seafood.', true],
  ['native-soup', 'Native Soup', 'traditional-soups', 'A traditional soup seasoned with local spices.', false],
  ['banga-soup', 'Banga Soup', 'traditional-soups', 'A rich soup made with palm fruit extract.', false],
  ['yellow-soup', 'Yellow Soup', 'traditional-soups', 'A traditional Bayelsa soup.', false],
  ['egusi-soup', 'Egusi Soup', 'traditional-soups', 'A traditional soup made with ground melon seeds.', false],
  ['party-jollof-rice', 'Party Jollof Rice', 'rice', 'Smoky jollof rice cooked in a seasoned tomato and pepper base.', true],
  ['shawarma', 'Shawarma', 'other-meals', 'A toasted shawarma wrap.', true],
] satisfies Array<[slug: string, name: string, category: CategorySlug, description: string, featured: boolean]>;

export const SEED_MENU_ITEMS: MenuItem[] = dishes.map(
  ([slug, name, categorySlug, description, isFeatured], index) => {
    const category = SEED_CATEGORIES.find((entry) => entry.slug === categorySlug);
    if (!category) throw new Error(`Missing seed category: ${categorySlug}`);

    return {
      id: slug,
      slug,
      categoryId: category.id,
      categorySlug,
      categoryName: category.name,
      name,
      description,
      priceNgn: null,
      isAvailable: true,
      isFeatured,
      imageUrl: category.imageUrl,
      imageAlt: category.name,
      sortOrder: index + 1,
    };
  }
);
