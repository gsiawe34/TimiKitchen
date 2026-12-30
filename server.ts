import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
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
  isValidOrderStatus,
  safeCompareStrings,
  saveStoredAdminAuth,
  saveStoredMenu,
  saveStoredOrders,
  saveStoredTestimonials,
  slugify,
  verifyPasswordScrypt,
} from './server/storage';
import { SEED_CATEGORIES } from './src/data/categories';
import { isSafeImageUrl } from './src/lib/url';
import type { CategorySlug, MenuItem, Order, OrderItem, Testimonial } from './src/types/domain';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// In-memory opaque session store (cleared on server restart)
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
interface SessionRecord {
  email: string;
  expiresAt: number;
}
const activeSessions = new Map<string, SessionRecord>();

// Simple per-IP rate limiting for auth endpoints
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 15;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const envEmail = process.env.ADMIN_EMAIL?.trim() ?? '';
  const envPassword = process.env.ADMIN_PASSWORD ?? '';
  if (envEmail.length > 0 && envPassword.length > 0) {
    return { email: envEmail.toLowerCase(), password: envPassword };
  }
  return null;
}

function getAuthMode(): 'env' | 'claimed' | 'unconfigured' {
  if (getEnvAdminCredentials()) return 'env';
  if (getStoredAdminAuth()) return 'claimed';
  return 'unconfigured';
}

function issueSession(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, { email, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
  sessionToken?: string;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'Your admin session expired. Please sign in again.' });
    return;
  }
  req.adminEmail = session.email;
  req.sessionToken = token;
  next();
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
): { orderItems: OrderItem[]; pricedTotalNgn: number; hasUnpricedItems: boolean; allUnpriced: boolean } | { error: string } {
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded dish photos safely with explicit confinement check
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const baseDir = path.resolve(UPLOADS_DIR);
    const resolvedPath = path.resolve(baseDir, filename);
    if (!resolvedPath.startsWith(baseDir + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).end();
      return;
    }
    const ext = path.extname(filename);
    const contentType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolvedPath);
  });

  // Public Catalog API
  app.get('/api/categories', (_req: Request, res: Response) => {
    res.json([...SEED_CATEGORIES].filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
  });

  app.get('/api/menu', (_req: Request, res: Response) => {
    const items = getStoredMenu();
    const sorted = [...items].sort((a, b) => {
      const catA = SEED_CATEGORIES.find((c) => c.id === a.categoryId)?.sortOrder ?? 99;
      const catB = SEED_CATEGORIES.find((c) => c.id === b.categoryId)?.sortOrder ?? 99;
      if (catA !== catB) return catA - catB;
      return a.sortOrder - b.sortOrder;
    });
    res.json(sorted);
  });

  app.get('/api/testimonials', (_req: Request, res: Response) => {
    res.json(getStoredTestimonials());
  });

  // Public Customer Checkout Order Endpoint (server recomputes totals)
  app.post('/api/orders', (req: Request, res: Response) => {
    const customerName = cleanString(req.body?.customerName, 120);
    const phoneNumber = cleanString(req.body?.phoneNumber, 40);
    const fulfillmentType = req.body?.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryAddress = cleanString(req.body?.deliveryAddress, 240);
    const orderNote = cleanString(req.body?.orderNote, 400);

    if (!customerName) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!phoneNumber) {
      res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress) {
      res.status(400).json({ error: 'Please enter your delivery location in Yenagoa.' });
      return;
    }

    const menu = getStoredMenu();
    const built = buildOrderFromPayload(req.body?.items, menu);
    if ('error' in built) {
      res.status(400).json({ error: built.error });
      return;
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
    res.status(201).json(newOrder);
  });

  // Admin Auth Endpoints
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const mode = getAuthMode();
    res.json({ configured: mode !== 'unconfigured', mode });
  });

  // One-time first-run setup (automatically locked once env secret is set or claimed)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    if (getAuthMode() !== 'unconfigured') {
      res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
      return;
    }

    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    saveStoredAdminAuth({
      email,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    });

    const token = issueSession(email);
    res.status(201).json({ token, email });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a moment.' });
      return;
    }

    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Please enter both username/email and password.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const emailOk = safeCompareStrings(email, envCreds.email);
      const passOk = safeCompareStrings(password, envCreds.password);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }
      const token = issueSession(envCreds.email);
      res.json({ token, email: envCreds.email });
      return;
    }

    const stored = getStoredAdminAuth();
    if (!stored) {
      res.status(409).json({ error: 'Admin account is not yet configured. Complete setup first.' });
      return;
    }

    const emailOk = safeCompareStrings(email, stored.email.toLowerCase());
    const passOk = verifyPasswordScrypt(password, stored.passwordSalt, stored.passwordHash);
    if (!emailOk || !passOk) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = issueSession(stored.email);
    res.json({ token, email: stored.email });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({ email: req.adminEmail });
  });

  // Protected Image Upload (JPEG / PNG / WebP up to 2MB)
  app.post('/api/admin/upload', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const base64Raw = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    if (!base64Raw) {
      res.status(400).json({ error: 'No image data provided.' });
      return;
    }
    const stripped = base64Raw.replace(/^data:image\/(jpeg|jpg|png|webp);base64,/, '');
    let buffer: Buffer;
    try {
      buffer = Buffer.from(stripped, 'base64');
    } catch {
      res.status(400).json({ error: 'Invalid image encoding.' });
      return;
    }
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 2 MB.' });
      return;
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({ error: 'Only valid JPEG, PNG, or WebP images are supported.' });
      return;
    }

    const filename = `${crypto.randomUUID()}${ext}`;
    const baseDir = path.resolve(UPLOADS_DIR);
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    const targetPath = path.resolve(baseDir, filename);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ imageUrl: `/uploads/${filename}` });
  });

  // Protected Menu Management CRUD
  app.post('/api/admin/menu', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const name = cleanString(req.body?.name, 100);
    const description = cleanString(req.body?.description, 500);
    const categorySlug = cleanString(req.body?.categorySlug, 50) as CategorySlug;
    const imageUrl = cleanString(req.body?.imageUrl, 500);
    const priceNgn = parsePrice(req.body?.priceNgn);
    const isAvailable = req.body?.isAvailable !== false;
    const isFeatured = req.body?.isFeatured === true;

    if (!name) {
      res.status(400).json({ error: 'Dish name is required.' });
      return;
    }
    if (!description) {
      res.status(400).json({ error: 'Dish description is required.' });
      return;
    }
    const category = getCategoryBySlug(categorySlug);
    if (!category) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (priceNgn === 'invalid') {
      res.status(400).json({ error: 'Price must be a valid non-negative Naira amount.' });
      return;
    }
    const finalImageUrl = imageUrl || category.imageUrl;
    if (!isSafeImageUrl(finalImageUrl)) {
      res.status(400).json({ error: 'Please provide a valid http(s) or uploaded image URL.' });
      return;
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
    res.status(201).json(newItem);
  });

  app.put('/api/admin/menu/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const menu = getStoredMenu();
    const index = menu.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }

    const name = cleanString(req.body?.name, 100);
    const description = cleanString(req.body?.description, 500);
    const categorySlug = cleanString(req.body?.categorySlug, 50) as CategorySlug;
    const imageUrl = cleanString(req.body?.imageUrl, 500);
    const priceNgn = parsePrice(req.body?.priceNgn);
    const isAvailable = req.body?.isAvailable !== false;
    const isFeatured = req.body?.isFeatured === true;

    if (!name) {
      res.status(400).json({ error: 'Dish name is required.' });
      return;
    }
    if (!description) {
      res.status(400).json({ error: 'Dish description is required.' });
      return;
    }
    const category = getCategoryBySlug(categorySlug);
    if (!category) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (priceNgn === 'invalid') {
      res.status(400).json({ error: 'Price must be a valid non-negative Naira amount.' });
      return;
    }
    const finalImageUrl = imageUrl || category.imageUrl;
    if (!isSafeImageUrl(finalImageUrl)) {
      res.status(400).json({ error: 'Please provide a valid http(s) or uploaded image URL.' });
      return;
    }

    const existing = menu[index];
    const updated: MenuItem = {
      ...existing,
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
    res.json(updated);
  });

  app.delete('/api/admin/menu/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const menu = getStoredMenu();
    const filtered = menu.filter((item) => item.id !== id);
    if (filtered.length === menu.length) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }
    saveStoredMenu(filtered);
    res.json({ ok: true, id });
  });

  // Protected Order Management CRUD
  app.get('/api/admin/orders', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const orders = getStoredOrders();
    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(orders);
  });

  app.post('/api/admin/orders', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const customerName = cleanString(req.body?.customerName, 120);
    const phoneNumber = cleanString(req.body?.phoneNumber, 40);
    const fulfillmentType = req.body?.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryAddress = cleanString(req.body?.deliveryAddress, 240);
    const orderNote = cleanString(req.body?.orderNote, 400);
    const requestedStatus = req.body?.status;
    const status =
      requestedStatus === 'confirmed' || requestedStatus === 'completed'
        ? requestedStatus
        : 'pending';

    if (!customerName) {
      res.status(400).json({ error: 'Customer name is required.' });
      return;
    }
    if (!phoneNumber) {
      res.status(400).json({ error: 'Customer phone number is required.' });
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress) {
      res.status(400).json({ error: 'Delivery address is required for delivery orders.' });
      return;
    }

    const menu = getStoredMenu();
    const built = buildOrderFromPayload(req.body?.items, menu);
    if ('error' in built) {
      res.status(400).json({ error: built.error });
      return;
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
    res.status(201).json(newOrder);
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanString(req.params.id, 60);
    const status = req.body?.status;
    if (!isValidOrderStatus(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const orders = getStoredOrders();
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    orders[index] = {
      ...orders[index],
      status,
      updatedAt: new Date().toISOString(),
    };
    saveStoredOrders(orders);
    res.json(orders[index]);
  });

  // Protected Testimonials Management CRUD
  app.post('/api/admin/testimonials', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const authorLabel = cleanString(req.body?.authorLabel, 100);
    const locationLabel = cleanString(req.body?.locationLabel, 100);
    const quote = cleanString(req.body?.quote, 600);
    const isPlaceholder = req.body?.isPlaceholder === true;

    if (!authorLabel) {
      res.status(400).json({ error: 'Customer name is required.' });
      return;
    }
    if (!quote) {
      res.status(400).json({ error: 'Testimonial quote is required.' });
      return;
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
    res.status(201).json(created);
  });

  app.put('/api/admin/testimonials/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const testimonials = getStoredTestimonials();
    const index = testimonials.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }

    const authorLabel = cleanString(req.body?.authorLabel, 100);
    const locationLabel = cleanString(req.body?.locationLabel, 100);
    const quote = cleanString(req.body?.quote, 600);
    const isPlaceholder = req.body?.isPlaceholder === true;

    if (!authorLabel) {
      res.status(400).json({ error: 'Customer name is required.' });
      return;
    }
    if (!quote) {
      res.status(400).json({ error: 'Testimonial quote is required.' });
      return;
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
    res.json(updated);
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const testimonials = getStoredTestimonials();
    const filtered = testimonials.filter((item) => item.id !== id);
    if (filtered.length === testimonials.length) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    saveStoredTestimonials(filtered);
    res.json({ ok: true, id });
  });

  // Mount Vite middleware in dev or serve built SPA assets in production
  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Timi's Kitchen server listening on http://localhost:${PORT}`);
  });
}

void startServer();
