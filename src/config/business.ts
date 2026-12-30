import type { BusinessSettings } from '../types/domain';

export const BUSINESS_SETTINGS: BusinessSettings = {
  name: "Timi's Kitchen",
  tagline: 'Authentic Nigerian Cuisine',
  location: 'Otiotio, Yenagoa, Bayelsa State, Nigeria',
  cityStateCountry: 'Yenagoa, Bayelsa State',
  whatsappRaw: '2348038054159',
  whatsappDisplay: '08038054159',
  currencyCode: 'NGN',
  currencySymbol: '₦',
  // Official opening hours will be supplied via Stage 2 admin settings
  openingHours: null,
  serviceNote: 'Please message us on WhatsApp to confirm daily dish availability and delivery arrangements in Yenagoa.',
  email: null,
};

export const HERO_IMAGE_URL = '/src/assets/images/hero_nigerian_feast_1798615116305.jpg';

export const MEDIA_ASSETS = {
  heroFeast: '/src/assets/images/hero_nigerian_feast_1798615116305.jpg',
  pepperSoup: '/src/assets/images/dish_pepper_soup_1798615116153.jpg',
  specialDelicacies: '/src/assets/images/dish_special_delicacies_1798615116432.jpg',
  traditionalSoup: '/src/assets/images/dish_traditional_soup_1798615116910.jpg',
  ricePlatter: '/src/assets/images/dish_rice_platter_1798615117788.jpg',
  shawarma: '/src/assets/images/dish_shawarma_wrap_1798615117246.jpg',
} as const;
