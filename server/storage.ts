import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_CATEGORIES } from '../src/data/categories';
import { SEED_MENU_ITEMS } from '../src/data/menuItems';
import { SAMPLE_TESTIMONIALS } from '../src/data/testimonials';
import type {
  CategorySlug,
  MenuItem,
  Order,
  OrderStatus,
  Testimonial,
} from '../src/types/domain';

const IS_SERVERLESS = Boolean(
  process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    typeof (globalThis as { Netlify?: unknown }).Netlify !== 'undefined'
);

const DATA_DIR = IS_SERVERLESS
  ? path.resolve('/tmp', 'timis-kitchen-data')
  : path.resolve(process.cwd(), 'data');

const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const TESTIMONIALS_FILE = path.join(DATA_DIR, 'testimonials.json');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export const isServerlessRuntime = IS_SERVERLESS;

export interface StoredAdminAuth {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureDirectories();
  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  ensureDirectories();
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getStoredMenu(): MenuItem[] {
  ensureDirectories();
  if (!fs.existsSync(MENU_FILE)) {
    writeJsonAtomic(MENU_FILE, SEED_MENU_ITEMS);
    return [...SEED_MENU_ITEMS];
  }
  const items = readJsonFile<MenuItem[]>(MENU_FILE, SEED_MENU_ITEMS);
  return Array.isArray(items) ? items : [...SEED_MENU_ITEMS];
}

export function saveStoredMenu(items: MenuItem[]): void {
  writeJsonAtomic(MENU_FILE, items);
}

export function getStoredOrders(): Order[] {
  const orders = readJsonFile<Order[]>(ORDERS_FILE, []);
  return Array.isArray(orders) ? orders : [];
}

export function saveStoredOrders(orders: Order[]): void {
  writeJsonAtomic(ORDERS_FILE, orders);
}

export function getStoredTestimonials(): Testimonial[] {
  ensureDirectories();
  if (!fs.existsSync(TESTIMONIALS_FILE)) {
    writeJsonAtomic(TESTIMONIALS_FILE, SAMPLE_TESTIMONIALS);
    return [...SAMPLE_TESTIMONIALS];
  }
  const items = readJsonFile<Testimonial[]>(TESTIMONIALS_FILE, SAMPLE_TESTIMONIALS);
  return Array.isArray(items) ? items : [...SAMPLE_TESTIMONIALS];
}

export function saveStoredTestimonials(items: Testimonial[]): void {
  writeJsonAtomic(TESTIMONIALS_FILE, items);
}

export function generateNextOrderId(existingOrders: Order[]): string {
  let maxNumber = 1000;
  for (const order of existingOrders) {
    const match = /^TK-(\d+)$/.exec(order.id);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `TK-${maxNumber + 1}`;
}

export function getStoredAdminAuth(): StoredAdminAuth | null {
  if (IS_SERVERLESS) return null;
  ensureDirectories();
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8')) as Partial<StoredAdminAuth>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.passwordSalt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return parsed as StoredAdminAuth;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredAdminAuth(auth: StoredAdminAuth): void {
  if (IS_SERVERLESS) return;
  writeJsonAtomic(AUTH_FILE, auth);
}

export function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPasswordScrypt(password: string, salt: string, expectedHashHex: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getCategoryBySlug(slug: CategorySlug) {
  return SEED_CATEGORIES.find((cat) => cat.slug === slug) ?? null;
}

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === 'pending' ||
    value === 'confirmed' ||
    value === 'completed' ||
    value === 'cancelled'
  );
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `dish-${Date.now()}`;
}

export function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}
