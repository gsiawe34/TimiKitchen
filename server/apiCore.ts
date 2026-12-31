import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  UPLOADS_DIR,
  detectImageExtension,
  generateNextOrderId,
  getCategoryBySlug,
  getStoredAdminAuth,
  getStoredMenu,
  getStoredOrders,
  getStoredTestimonials,
  hashPassword,
  isServerlessRuntime,
  isValidOrderStatus,
  safeCompareStrings,
  saveStoredAdminAuth,
  saveStoredMenu,
  saveStoredOrders,
  saveStoredTestimonials,
  slugify,
  verifyPasswordScrypt,
} from './storage';
import { SEED_CATEGORIES } from '../src/data/categories';
import { isSafeImageUrl } from '../src/lib/url';
import type { CategorySlug, MenuItem, Order, OrderItem, Testimonial } from '../src/types/domain';

export interface ApiRequestInput {
  method: string;
  pathname: string;
  authorization?: string;
  clientIp: string;
  body?: unknown;
}

export interface ApiResponseOutput {
  status: number;
  body: unknown;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 15;

// Process-wide fallback secret for local dev without env vars
const runtimeFallbackSecret = crypto.randomBytes(32);
const revokedTokens = new Set<string>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function readEnvVar(name: string): string {
  const netlifyEnv = (
    globalThis as {
      Netlify?: { env?: { get?: (key: string) => string | undefined } };
    }
  ).Netlify?.env?.get;

  const raw =
    (typeof netlifyEnv === 'function' ? netlifyEnv(name) : undefined) ??
    process.env[name] ??
    '';

  return typeof raw === 'string' ? raw : '';
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function getSessionSecret(): Buffer {
  const configured = stripWrappingQuotes(readEnvVar('SESSION_SECRET'));
  if (configured.length >= 16) {
    return Buffer.from(configured, 'utf-8');
  }
  // Derive a deterministic signing key from ADMIN_PASSWORD so stateless tokens
  // remain valid across Netlify serverless function cold starts.
  const adminPassword = stripWrappingQuotes(readEnvVar('ADMIN_PASSWORD'));
  if (adminPassword.length > 0) {
    return crypto
      .createHash('sha256')
      .update(`timis-kitchen-session:${adminPassword}`)
      .digest();
  }
  return runtimeFallbackSecret;
}

function signSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { email: string } | null {
  if (revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  if (!safeCompareStrings(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as { email?: unknown; exp?: unknown };
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const envEmail = stripWrappingQuotes(readEnvVar('ADMIN_EMAIL'));
  const envPassword = stripWrappingQuotes(readEnvVar('ADMIN_PASSWORD'));
  if (envEmail.length > 0 && envPassword.length > 0) {
    return { email: envEmail.toLowerCase(), password: envPassword };
  }
  return null;
}

function getEnvPresence(): { hasEmail: boolean; hasPassword: boolean } {
  return {
    hasEmail: stripWrappingQuotes(readEnvVar('ADMIN_EMAIL')).length > 0,
    hasPassword: stripWrappingQuotes(readEnvVar('ADMIN_PASSWORD')).length > 0,
  };
}

function getAuthMode(): 'env' | 'claimed' | 'unconfigured' | 'env-required' {
  if (getEnvAdminCredentials()) return 'env';
  if (isServerlessRuntime) return 'env-required';
  if (getStoredAdminAuth()) return 'claimed';
  return 'unconfigured';
}

function extractBearerToken(authorization?: string): string | null {
  if (!authorization || !authorization.startsWith('Bearer ')) return null;
  const token = authorization.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function authenticate(authorization?: string): { email: string; token: string } | ApiResponseOutput {
  const token = extractBearerToken(authorization);
  if (!token) {
    return { status: 401, body: { error: 'Admin sign-in required.' } };
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    return {
      status: 401,
      body: { error: 'Your admin session expired. Please sign in again.' },
    };
  }
  return { email: verified.email, token };
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parsePrice(value: unknown): number | null | 'invalid' {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return 'invalid';
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 10_000_000) return 'invalid';
  return Math.round(num);
}

function buildOrderFromPayload(
  rawItems: unknown,
  menu: MenuItem[]
):
  | {
      orderItems: OrderItem[];
      pricedTotalNgn: number;
      hasUnpricedItems: boolean;
      allUnpriced: boolean;
    }
  | { error: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: 'Please include at least one dish in the order.' };
  }
  if (rawItems.length > 50) {
    return { error: 'Too many line items in a single order.' };
  }

  const menuById = new Map(menu.map((m) => [m.id, m]));
  const aggregated = new Map<string, number>();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      return { error: 'Invalid order item format.' };
    }
    const itemId = cleanString((entry as { itemId?: unknown }).itemId, 100);
    const qtyRaw = Number((entry as { quantity?: unknown }).quantity);
    if (!itemId || !Number.isInteger(qtyRaw) || qtyRaw < 1 || qtyRaw > 99) {
      return { error: 'Invalid dish or quantity in order.' };
    }
    if (!menuById.has(itemId)) {
      return { error: 'One of the selected dishes is no longer on the menu.' };
    }
    aggregated.set(itemId, Math.min(99, (aggregated.get(itemId) ?? 0) + qtyRaw));
  }

  const orderItems: OrderItem[] = [];
  let pricedTotalNgn = 0;
  let unpricedCount = 0;

  for (const [itemId, quantity] of aggregated.entries()) {
    const dish = menuById.get(itemId)!;
    const lineSubtotalNgn = dish.priceNgn === null ? null : dish.priceNgn * quantity;
    if (lineSubtotalNgn === null) {
      unpricedCount += 1;
    } else {
      pricedTotalNgn += lineSubtotalNgn;
    }
    orderItems.push({
      itemId: dish.id,
      name: dish.name,
      categoryName: dish.categoryName,
      unitPriceNgn: dish.priceNgn,
      quantity,
      lineSubtotalNgn,
    });
  }

  return {
    orderItems,
    pricedTotalNgn,
    hasUnpricedItems: unpricedCount > 0,
    allUnpriced: orderItems.length > 0 && unpricedCount === orderItems.length,
  };
}

function normalizeApiPath(rawPath: string): string {
  let clean = rawPath.split('?')[0] || '/';
  if (clean.startsWith('/.netlify/functions/api')) {
    clean = clean.slice('/.netlify/functions/api'.length);
    if (!clean.startsWith('/api')) {
      clean = `/api${clean.startsWith('/') ? clean : `/${clean}`}`;
    }
  }
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

/**
 * Shared runtime-agnostic API router used by both Express (server.ts)
 * and Netlify Functions (netlify/functions/api.ts).
 */
export async function handleApiRequest(
  req: ApiRequestInput
): Promise<ApiResponseOutput> {
  const method = req.method.toUpperCase();
  const routePath = normalizeApiPath(req.pathname);
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  // Public Catalog
  if (method === 'GET' && routePath === '/api/categories') {
    const sorted = [...SEED_CATEGORIES]
      .filter((c) => c.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return { status: 200, body: sorted };
  }

  if (method === 'GET' && routePath === '/api/menu') {
    const items = getStoredMenu();
    const sorted = [...items].sort((a, b) => {
      const catA = SEED_CATEGORIES.find((c) => c.id === a.categoryId)?.sortOrder ?? 99;
      const catB = SEED_CATEGORIES.find((c) => c.id === b.categoryId)?.sortOrder ?? 99;
      if (catA !== catB) return catA - catB;
      return a.sortOrder - b.sortOrder;
    });
    return { status: 200, body: sorted };
  }

  if (method === 'GET' && routePath === '/api/testimonials') {
    return { status: 200, body: getStoredTestimonials() };
  }

  // Public Customer Order
  if (method === 'POST' && routePath === '/api/orders') {
    const customerName = cleanString(body.customerName, 120);
    const phoneNumber = cleanString(body.phoneNumber, 40);
    const fulfillmentType = body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryAddress = cleanString(body.deliveryAddress, 240);
    const orderNote = cleanString(body.orderNote, 400);

    if (!customerName) {
      return { status: 400, body: { error: 'Please enter your name.' } };
    }
    if (!phoneNumber) {
      return {
        status: 400,
        body: { error: 'Please enter a valid phone or WhatsApp number.' },
      };
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress) {
      return {
        status: 400,
        body: { error: 'Please enter your delivery location in Yenagoa.' },
      };
    }

    const menu = getStoredMenu();
    const built = buildOrderFromPayload(body.items, menu);
    if ('error' in built) {
      return { status: 400, body: { error: built.error } };
    }

    const orders = getStoredOrders();
    const now = new Date().toISOString();
    const newOrder: Order = {
      id: generateNextOrderId(orders),
      customerName,
      phoneNumber,
      fulfillmentType,
      deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : '',
      orderNote,
      items: built.orderItems,
      pricedTotalNgn: built.pricedTotalNgn,
      hasUnpricedItems: built.hasUnpricedItems,
      allUnpriced: built.allUnpriced,
      status: 'pending',
      source: 'website',
      createdAt: now,
      updatedAt: now,
    };

    orders.unshift(newOrder);
    saveStoredOrders(orders);
    return { status: 201, body: newOrder };
  }

  // Admin Auth Status
  if (method === 'GET' && routePath === '/api/admin/status') {
    const mode = getAuthMode();
    const { hasEmail, hasPassword } = getEnvPresence();
    return {
      status: 200,
      body: {
        configured: mode === 'env' || mode === 'claimed',
        mode,
        hasEmail,
        hasPassword,
      },
    };
  }

  // One-time Setup (local / persistent Node server only)
  if (method === 'POST' && routePath === '/api/admin/setup') {
    if (!checkRateLimit(req.clientIp)) {
      return {
        status: 429,
        body: { error: 'Too many attempts. Please try again later.' },
      };
    }
    if (isServerlessRuntime && !getEnvAdminCredentials()) {
      return {
        status: 400,
        body: {
          error:
            'On Netlify, set ADMIN_EMAIL and ADMIN_PASSWORD under Site configuration → Environment variables, then redeploy.',
        },
      };
    }
    if (getAuthMode() !== 'unconfigured') {
      return {
        status: 409,
        body: { error: 'Admin account is already configured. Please sign in.' },
      };
    }

    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { status: 400, body: { error: 'Please enter a valid admin email address.' } };
    }
    if (password.length < 8 || password.length > 128) {
      return {
        status: 400,
        body: { error: 'Password must be at least 8 characters long.' },
      };
    }

    const { salt, hash } = hashPassword(password);
    saveStoredAdminAuth({
      email,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    });

    return { status: 201, body: { token: signSessionToken(email), email } };
  }

  // Admin Login
  if (method === 'POST' && routePath === '/api/admin/login') {
    if (!checkRateLimit(req.clientIp)) {
      return {
        status: 429,
        body: { error: 'Too many login attempts. Please wait a moment.' },
      };
    }

    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return {
        status: 400,
        body: { error: 'Please enter both username/email and password.' },
      };
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const emailOk = safeCompareStrings(email, envCreds.email);
      const passOk = safeCompareStrings(password, envCreds.password);
      if (!emailOk || !passOk) {
        return { status: 401, body: { error: 'Invalid admin email or password.' } };
      }
      return {
        status: 200,
        body: { token: signSessionToken(envCreds.email), email: envCreds.email },
      };
    }

    if (isServerlessRuntime) {
      return {
        status: 503,
        body: {
          error:
            'Admin credentials are not configured on Netlify yet. Add ADMIN_EMAIL and ADMIN_PASSWORD in Netlify Site configuration → Environment variables, then redeploy.',
        },
      };
    }

    const stored = getStoredAdminAuth();
    if (!stored) {
      return {
        status: 409,
        body: { error: 'Admin account is not yet configured. Complete setup first.' },
      };
    }

    const emailOk = safeCompareStrings(email, stored.email.toLowerCase());
    const passOk = verifyPasswordScrypt(password, stored.passwordSalt, stored.passwordHash);
    if (!emailOk || !passOk) {
      return { status: 401, body: { error: 'Invalid admin email or password.' } };
    }

    return {
      status: 200,
      body: { token: signSessionToken(stored.email), email: stored.email },
    };
  }

  // Admin Logout
  if (method === 'POST' && routePath === '/api/admin/logout') {
    const token = extractBearerToken(req.authorization);
    if (token) revokedTokens.add(token);
    return { status: 200, body: { ok: true } };
  }

  // Protected routes below
  if (!routePath.startsWith('/api/admin/')) {
    return { status: 404, body: { error: 'API endpoint not found.' } };
  }

  const auth = authenticate(req.authorization);
  if ('status' in auth) return auth;

  if (method === 'GET' && routePath === '/api/admin/me') {
    return { status: 200, body: { email: auth.email } };
  }

  // Image Upload
  if (method === 'POST' && routePath === '/api/admin/upload') {
    if (isServerlessRuntime) {
      return {
        status: 400,
        body: {
          error:
            'Direct file upload requires persistent cloud storage. Please paste an image URL or choose one of the house photos.',
        },
      };
    }

    const base64Raw = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    if (!base64Raw) {
      return { status: 400, body: { error: 'No image data provided.' } };
    }
    const stripped = base64Raw.replace(/^data:image\/(jpeg|jpg|png|webp);base64,/, '');
    let buffer: Buffer;
    try {
      buffer = Buffer.from(stripped, 'base64');
    } catch {
      return { status: 400, body: { error: 'Invalid image encoding.' } };
    }
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      return { status: 400, body: { error: 'Image must be smaller than 2 MB.' } };
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      return {
        status: 400,
        body: { error: 'Only valid JPEG, PNG, or WebP images are supported.' },
      };
    }

    const filename = `${crypto.randomUUID()}${ext}`;
    const baseDir = path.resolve(UPLOADS_DIR);
    if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir, { recursive: true });
    const targetPath = path.resolve(baseDir, filename);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      return { status: 400, body: { error: 'Invalid upload destination.' } };
    }
    fs.writeFileSync(targetPath, buffer);
    return { status: 201, body: { imageUrl: `/uploads/${filename}` } };
  }

  // Menu CRUD
  if (method === 'POST' && routePath === '/api/admin/menu') {
    const name = cleanString(body.name, 100);
    const description = cleanString(body.description, 500);
    const categorySlug = cleanString(body.categorySlug, 50) as CategorySlug;
    const imageUrl = cleanString(body.imageUrl, 500);
    const priceNgn = parsePrice(body.priceNgn);
    const isAvailable = body.isAvailable !== false;
    const isFeatured = body.isFeatured === true;

    if (!name) return { status: 400, body: { error: 'Dish name is required.' } };
    if (!description) {
      return { status: 400, body: { error: 'Dish description is required.' } };
    }
    const category = getCategoryBySlug(categorySlug);
    if (!category) {
      return { status: 400, body: { error: 'Please select a valid category.' } };
    }
    if (priceNgn === 'invalid') {
      return {
        status: 400,
        body: { error: 'Price must be a valid non-negative Naira amount.' },
      };
    }
    const finalImageUrl = imageUrl || category.imageUrl;
    if (!isSafeImageUrl(finalImageUrl)) {
      return {
        status: 400,
        body: { error: 'Please provide a valid http(s) or uploaded image URL.' },
      };
    }

    const menu = getStoredMenu();
    const categoryItems = menu.filter((m) => m.categorySlug === category.slug);
    const nextSort = categoryItems.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1;

    const newItem: MenuItem = {
      id: `dish-${crypto.randomUUID().slice(0, 8)}`,
      slug: slugify(name),
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      name,
      description,
      priceNgn,
      isAvailable,
      isFeatured,
      imageUrl: finalImageUrl,
      imageAlt: `${name} at Timi's Kitchen`,
      imagePosition: 'center center',
      sortOrder: nextSort,
    };

    menu.push(newItem);
    saveStoredMenu(menu);
    return { status: 201, body: newItem };
  }

  const menuItemMatch = /^\/api\/admin\/menu\/([^/]+)$/.exec(routePath);
  if (menuItemMatch) {
    const id = decodeURIComponent(menuItemMatch[1]);
    if (method === 'PUT') {
      const menu = getStoredMenu();
      const index = menu.findIndex((item) => item.id === id);
      if (index === -1) return { status: 404, body: { error: 'Dish not found.' } };

      const name = cleanString(body.name, 100);
      const description = cleanString(body.description, 500);
      const categorySlug = cleanString(body.categorySlug, 50) as CategorySlug;
      const imageUrl = cleanString(body.imageUrl, 500);
      const priceNgn = parsePrice(body.priceNgn);
      const isAvailable = body.isAvailable !== false;
      const isFeatured = body.isFeatured === true;

      if (!name) return { status: 400, body: { error: 'Dish name is required.' } };
      if (!description) {
        return { status: 400, body: { error: 'Dish description is required.' } };
      }
      const category = getCategoryBySlug(categorySlug);
      if (!category) {
        return { status: 400, body: { error: 'Please select a valid category.' } };
      }
      if (priceNgn === 'invalid') {
        return {
          status: 400,
          body: { error: 'Price must be a valid non-negative Naira amount.' },
        };
      }
      const finalImageUrl = imageUrl || category.imageUrl;
      if (!isSafeImageUrl(finalImageUrl)) {
        return {
          status: 400,
          body: { error: 'Please provide a valid http(s) or uploaded image URL.' },
        };
      }

      const updated: MenuItem = {
        ...menu[index],
        slug: slugify(name),
        categoryId: category.id,
        categorySlug: category.slug,
        categoryName: category.name,
        name,
        description,
        priceNgn,
        isAvailable,
        isFeatured,
        imageUrl: finalImageUrl,
        imageAlt: `${name} at Timi's Kitchen`,
      };
      menu[index] = updated;
      saveStoredMenu(menu);
      return { status: 200, body: updated };
    }

    if (method === 'DELETE') {
      const menu = getStoredMenu();
      const filtered = menu.filter((item) => item.id !== id);
      if (filtered.length === menu.length) {
        return { status: 404, body: { error: 'Dish not found.' } };
      }
      saveStoredMenu(filtered);
      return { status: 200, body: { ok: true, id } };
    }
  }

  // Orders CRUD
  if (method === 'GET' && routePath === '/api/admin/orders') {
    const orders = getStoredOrders();
    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { status: 200, body: orders };
  }

  if (method === 'POST' && routePath === '/api/admin/orders') {
    const customerName = cleanString(body.customerName, 120);
    const phoneNumber = cleanString(body.phoneNumber, 40);
    const fulfillmentType = body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryAddress = cleanString(body.deliveryAddress, 240);
    const orderNote = cleanString(body.orderNote, 400);
    const status =
      body.status === 'confirmed' || body.status === 'completed'
        ? body.status
        : 'pending';

    if (!customerName) {
      return { status: 400, body: { error: 'Customer name is required.' } };
    }
    if (!phoneNumber) {
      return { status: 400, body: { error: 'Customer phone number is required.' } };
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress) {
      return {
        status: 400,
        body: { error: 'Delivery address is required for delivery orders.' },
      };
    }

    const menu = getStoredMenu();
    const built = buildOrderFromPayload(body.items, menu);
    if ('error' in built) {
      return { status: 400, body: { error: built.error } };
    }

    const orders = getStoredOrders();
    const now = new Date().toISOString();
    const newOrder: Order = {
      id: generateNextOrderId(orders),
      customerName,
      phoneNumber,
      fulfillmentType,
      deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : '',
      orderNote,
      items: built.orderItems,
      pricedTotalNgn: built.pricedTotalNgn,
      hasUnpricedItems: built.hasUnpricedItems,
      allUnpriced: built.allUnpriced,
      status,
      source: 'admin',
      createdAt: now,
      updatedAt: now,
    };

    orders.unshift(newOrder);
    saveStoredOrders(orders);
    return { status: 201, body: newOrder };
  }

  const orderStatusMatch = /^\/api\/admin\/orders\/([^/]+)\/status$/.exec(routePath);
  if (orderStatusMatch && method === 'PATCH') {
    const id = decodeURIComponent(orderStatusMatch[1]);
    if (!isValidOrderStatus(body.status)) {
      return { status: 400, body: { error: 'Invalid order status.' } };
    }
    const orders = getStoredOrders();
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) return { status: 404, body: { error: 'Order not found.' } };
    orders[index] = {
      ...orders[index],
      status: body.status,
      updatedAt: new Date().toISOString(),
    };
    saveStoredOrders(orders);
    return { status: 200, body: orders[index] };
  }

  // Testimonials CRUD
  if (method === 'POST' && routePath === '/api/admin/testimonials') {
    const authorLabel = cleanString(body.authorLabel, 100);
    const locationLabel = cleanString(body.locationLabel, 100);
    const quote = cleanString(body.quote, 600);
    const isPlaceholder = body.isPlaceholder === true;

    if (!authorLabel) {
      return { status: 400, body: { error: 'Customer name is required.' } };
    }
    if (!quote) {
      return { status: 400, body: { error: 'Testimonial quote is required.' } };
    }

    const testimonials = getStoredTestimonials();
    const created: Testimonial = {
      id: `review-${crypto.randomUUID().slice(0, 8)}`,
      authorLabel,
      locationLabel: locationLabel || 'Yenagoa',
      quote,
      isPlaceholder,
    };

    testimonials.unshift(created);
    saveStoredTestimonials(testimonials);
    return { status: 201, body: created };
  }

  const testimonialMatch = /^\/api\/admin\/testimonials\/([^/]+)$/.exec(routePath);
  if (testimonialMatch) {
    const id = decodeURIComponent(testimonialMatch[1]);
    if (method === 'PUT') {
      const testimonials = getStoredTestimonials();
      const index = testimonials.findIndex((item) => item.id === id);
      if (index === -1) {
        return { status: 404, body: { error: 'Testimonial not found.' } };
      }

      const authorLabel = cleanString(body.authorLabel, 100);
      const locationLabel = cleanString(body.locationLabel, 100);
      const quote = cleanString(body.quote, 600);
      const isPlaceholder = body.isPlaceholder === true;

      if (!authorLabel) {
        return { status: 400, body: { error: 'Customer name is required.' } };
      }
      if (!quote) {
        return { status: 400, body: { error: 'Testimonial quote is required.' } };
      }

      const updated: Testimonial = {
        ...testimonials[index],
        authorLabel,
        locationLabel: locationLabel || 'Yenagoa',
        quote,
        isPlaceholder,
      };
      testimonials[index] = updated;
      saveStoredTestimonials(testimonials);
      return { status: 200, body: updated };
    }

    if (method === 'DELETE') {
      const testimonials = getStoredTestimonials();
      const filtered = testimonials.filter((item) => item.id !== id);
      if (filtered.length === testimonials.length) {
        return { status: 404, body: { error: 'Testimonial not found.' } };
      }
      saveStoredTestimonials(filtered);
      return { status: 200, body: { ok: true, id } };
    }
  }

  return { status: 404, body: { error: 'API endpoint not found.' } };
}
