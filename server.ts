import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getStore, saveStore, type StoredUser } from './server/store.ts';
import type { Order, OrderItem, Product, ProductCategory, SellSubmission, UserPublic } from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  userId: string;
  mobile: string;
  role: 'admin' | 'customer';
  exp: number;
}

interface CaptchaEntry {
  code: string;
  expiresAt: number;
}

const captchaStore = new Map<string, CaptchaEntry>();
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function normalizeDigits(input: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .trim();
}

function isValidIranMobile(mobile: string): boolean {
  return /^09\d{9}$/.test(mobile);
}

function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function verifyEnvAdminPasscode(inputPasscode: string): boolean {
  const configured = process.env.ADMIN_PASSCODE;
  if (!configured || configured.trim().length === 0) return false;
  const a = crypto.createHash('sha256').update(inputPasscode).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function pruneCaptchas(): void {
  const now = Date.now();
  for (const [id, entry] of captchaStore.entries()) {
    if (entry.expiresAt <= now) {
      captchaStore.delete(id);
    }
  }
  if (captchaStore.size > 400) {
    const oldestKey = captchaStore.keys().next().value;
    if (oldestKey) captchaStore.delete(oldestKey);
  }
}

function verifyAndConsumeCaptcha(captchaId: unknown, answer: unknown): boolean {
  if (typeof captchaId !== 'string' || typeof answer !== 'string') return false;
  const entry = captchaStore.get(captchaId);
  captchaStore.delete(captchaId);
  if (!entry || entry.expiresAt < Date.now()) return false;
  const normalized = normalizeDigits(answer).toUpperCase();
  return normalized === entry.code;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = authAttempts.get(ip);
  if (!rec || rec.resetAt < now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (rec.count >= 25) return false;
  rec.count += 1;
  return true;
}

function toPublicUser(user: StoredUser): UserPublic {
  return {
    id: user.id,
    fullName: user.fullName,
    mobile: user.mobile,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function computeEffectivePrice(product: Product): { effectivePrice: number; discountPercent: number } {
  const now = Date.now();
  if (
    product.flashDeal &&
    product.flashDeal.active &&
    product.flashDeal.endsAt > now &&
    product.flashDeal.discountPercent > 0 &&
    product.flashDeal.discountPercent <= 85
  ) {
    const discountPercent = product.flashDeal.discountPercent;
    const effectivePrice = Math.round(product.price * (1 - discountPercent / 100));
    return { effectivePrice, discountPercent };
  }
  return { effectivePrice: product.price, discountPercent: 0 };
}

interface AuthedRequest extends Request {
  user?: SessionPayload;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    const payload = verifySessionToken(token);
    if (payload) req.user = payload;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'برای انجام این عملیات ابتدا وارد حساب کاربری خود شوید.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'دسترسی غیرمجاز: این بخش ویژه مدیر فروشگاه است.' });
    return;
  }
  next();
}

function isAdminClaimed(): boolean {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return true;
  }
  const store = getStore();
  return store.users.some((u) => u.role === 'admin');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(attachUser);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Captcha generation (SVG glyph coordinates rendered safely in React)
  app.get('/api/auth/captcha', (_req, res) => {
    pruneCaptchas();
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';
    for (let i = 0; i < 5; i += 1) {
      code += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    const captchaId = crypto.randomUUID();
    captchaStore.set(captchaId, {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    const glyphs = code.split('').map((char, idx) => ({
      char,
      x: 24 + idx * 32 + crypto.randomInt(-3, 4),
      y: 34 + crypto.randomInt(-5, 6),
      rotate: crypto.randomInt(-18, 19),
      scale: Number((0.92 + crypto.randomInt(0, 22) / 100).toFixed(2)),
    }));

    const lines = Array.from({ length: 4 }).map(() => ({
      x1: crypto.randomInt(4, 30),
      y1: crypto.randomInt(6, 48),
      x2: crypto.randomInt(150, 186),
      y2: crypto.randomInt(6, 48),
    }));

    res.json({ captchaId, glyphs, lines });
  });

  // Check if admin account is claimed or configured via env
  app.get('/api/auth/admin-status', (_req, res) => {
    res.json({ claimed: isAdminClaimed() });
  });

  // Current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    if (req.user?.userId === 'env-admin') {
      res.json({
        user: {
          id: 'env-admin',
          fullName: 'مدیر کل فروشگاه',
          mobile: req.user.mobile,
          role: 'admin',
          createdAt: Date.now(),
        } satisfies UserPublic,
      });
      return;
    }
    const found = store.users.find((u) => u.id === req.user?.userId);
    if (!found) {
      res.status(401).json({ error: 'نشست کاربری نامعتبر است.' });
      return;
    }
    res.json({ user: toPublicUser(found) });
  });

  // One-time admin claim when no ADMIN_PASSCODE env var and no admin exists
  app.post('/api/auth/setup-admin', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'تعداد تلاش‌ها بیش از حد مجاز است. دقایقی بعد امتحان کنید.' });
      return;
    }

    if (isAdminClaimed()) {
      res.status(409).json({ error: 'حساب مدیر قبلاً ثبت شده است. از بخش ورود استفاده کنید.' });
      return;
    }

    const mobile = normalizeDigits(String(req.body?.mobile ?? ''));
    const fullName = String(req.body?.fullName ?? '').trim();
    const password = String(req.body?.password ?? '');
    const { captchaId, captchaAnswer } = req.body ?? {};

    if (!verifyAndConsumeCaptcha(captchaId, captchaAnswer)) {
      res.status(400).json({ error: 'کد امنیتی نادرست یا منقضی شده است.' });
      return;
    }
    if (!isValidIranMobile(mobile)) {
      res.status(400).json({ error: 'شماره موبایل معتبر وارد کنید (مثال: 09123456789).' });
      return;
    }
    if (fullName.length < 2 || fullName.length > 60) {
      res.status(400).json({ error: 'نام مدیر باید بین ۲ تا ۶۰ کاراکتر باشد.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'رمز عبور باید حداقل ۸ کاراکتر باشد.' });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.mobile === mobile)) {
      res.status(409).json({ error: 'این شماره موبایل قبلاً ثبت شده است.' });
      return;
    }

    const adminUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      mobile,
      passwordHash: hashPassword(password),
      role: 'admin',
      createdAt: Date.now(),
    };
    store.users.push(adminUser);
    saveStore(store);

    const token = signSessionToken({
      userId: adminUser.id,
      mobile: adminUser.mobile,
      role: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  // Customer registration
  app.post('/api/auth/register', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'تعداد تلاش‌ها بیش از حد مجاز است. دقایقی بعد امتحان کنید.' });
      return;
    }

    const mobile = normalizeDigits(String(req.body?.mobile ?? ''));
    const fullName = String(req.body?.fullName ?? '').trim();
    const password = String(req.body?.password ?? '');
    const { captchaId, captchaAnswer } = req.body ?? {};

    if (!verifyAndConsumeCaptcha(captchaId, captchaAnswer)) {
      res.status(400).json({ error: 'کد امنیتی نادرست یا منقضی شده است.' });
      return;
    }
    if (!isValidIranMobile(mobile)) {
      res.status(400).json({ error: 'شماره موبایل معتبر وارد کنید (با 09 شروع شود و ۱۱ رقم باشد).' });
      return;
    }
    if (fullName.length < 2 || fullName.length > 60) {
      res.status(400).json({ error: 'نام و نام خانوادگی معتبر وارد کنید.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'رمز عبور باید حداقل ۸ کاراکتر باشد.' });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.mobile === mobile)) {
      res.status(409).json({ error: 'کاربری با این شماره موبایل قبلاً ثبت‌نام کرده است.' });
      return;
    }

    const customer: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      mobile,
      passwordHash: hashPassword(password),
      role: 'customer',
      createdAt: Date.now(),
    };
    store.users.push(customer);
    saveStore(store);

    const token = signSessionToken({
      userId: customer.id,
      mobile: customer.mobile,
      role: 'customer',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: toPublicUser(customer) });
  });

  // Login with mobile + password + security code (captcha)
  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'تعداد تلاش‌ها بیش از حد مجاز است. دقایقی بعد امتحان کنید.' });
      return;
    }

    const mobile = normalizeDigits(String(req.body?.mobile ?? ''));
    const password = String(req.body?.password ?? '');
    const { captchaId, captchaAnswer } = req.body ?? {};

    if (!verifyAndConsumeCaptcha(captchaId, captchaAnswer)) {
      res.status(400).json({ error: 'کد امنیتی نادرست یا منقضی شده است.' });
      return;
    }
    if (!isValidIranMobile(mobile)) {
      res.status(400).json({ error: 'فرمت شماره موبایل صحیح نیست.' });
      return;
    }
    if (password.length === 0) {
      res.status(400).json({ error: 'رمز عبور را وارد کنید.' });
      return;
    }

    // Check env ADMIN_PASSCODE override first (verified only on server)
    if (verifyEnvAdminPasscode(password)) {
      const token = signSessionToken({
        userId: 'env-admin',
        mobile,
        role: 'admin',
        exp: Date.now() + 24 * 60 * 60 * 1000,
      });
      res.json({
        token,
        user: {
          id: 'env-admin',
          fullName: 'مدیر کل فروشگاه',
          mobile,
          role: 'admin',
          createdAt: Date.now(),
        } satisfies UserPublic,
      });
      return;
    }

    const store = getStore();
    const user = store.users.find((u) => u.mobile === mobile);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'شماره موبایل یا رمز عبور اشتباه است.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      mobile: user.mobile,
      role: user.role,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.json({ token, user: toPublicUser(user) });
  });

  // Public products catalog
  app.get('/api/products', (_req, res) => {
    const store = getStore();
    res.json({ products: store.products });
  });

  // Admin: Create product
  app.post('/api/products', requireAuth, requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const name = String(body.name ?? '').trim();
    const brand = String(body.brand ?? '').trim();
    const sku = String(body.sku ?? '').trim() || `MDR-${crypto.randomInt(1000, 9999)}`;
    const category = body.category as ProductCategory;
    const price = Number(body.price);
    const stock = Number(body.stock);
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : undefined;

    if (!name || !brand || !['mobile', 'laptop', 'charger', 'audio', 'tablet'].includes(category)) {
      res.status(400).json({ error: 'نام، برند و دسته‌بندی محصول الزامی است.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
      res.status(400).json({ error: 'قیمت و موجودی محصول باید اعداد معتبر باشند.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'آدرس تصویر معتبر نیست.' });
      return;
    }

    const newProduct: Product = {
      id: `prd-${crypto.randomUUID().slice(0, 8)}`,
      sku,
      name,
      brand,
      category,
      price: Math.round(price),
      stock: Math.round(stock),
      condition: body.condition === 'در حد نو' ? 'در حد نو' : 'نو آکبند',
      imageUrl,
      visualPreset: imageUrl ? 'image' : (body.visualPreset || 'svg-mobile'),
      shortSummary: String(body.shortSummary ?? '').trim() || 'محصول اصل با ضمانت سلامت و اصالت فیزیکی کالا.',
      variants: Array.isArray(body.variants) && body.variants.length > 0
        ? body.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
        : ['نسخه استاندارد'],
      specs: {
        processor: String(body.specs?.processor ?? '—').trim(),
        ram: String(body.specs?.ram ?? '—').trim(),
        storage: String(body.specs?.storage ?? '—').trim(),
        display: String(body.specs?.display ?? '—').trim(),
        batteryOrPower: String(body.specs?.batteryOrPower ?? '—').trim(),
        ports: String(body.specs?.ports ?? '—').trim(),
        weight: String(body.specs?.weight ?? '—').trim(),
        warranty: String(body.specs?.warranty ?? '۱۸ ماه گارانتی مدار شاپ').trim(),
        powerWatts: Number(body.specs?.powerWatts) || undefined,
        refreshRateHz: Number(body.specs?.refreshRateHz) || undefined,
        weightGrams: Number(body.specs?.weightGrams) || undefined,
      },
      featured: Boolean(body.featured),
      updatedAt: Date.now(),
    };

    const store = getStore();
    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  // Admin: Edit product
  app.put('/api/products/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'محصول مورد نظر یافت نشد.' });
      return;
    }

    const current = store.products[idx];
    const body = req.body ?? {};
    const price = body.price !== undefined ? Number(body.price) : current.price;
    const stock = body.stock !== undefined ? Number(body.stock) : current.stock;
    const imageUrl = body.imageUrl !== undefined ? (String(body.imageUrl).trim() || undefined) : current.imageUrl;

    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
      res.status(400).json({ error: 'مقادیر قیمت یا موجودی نامعتبر است.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'آدرس تصویر نامعتبر است.' });
      return;
    }

    const updated: Product = {
      ...current,
      sku: body.sku !== undefined ? String(body.sku).trim() : current.sku,
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      brand: body.brand !== undefined ? String(body.brand).trim() : current.brand,
      category:
        body.category && ['mobile', 'laptop', 'charger', 'audio', 'tablet'].includes(body.category)
          ? (body.category as ProductCategory)
          : current.category,
      price: Math.round(price),
      stock: Math.round(stock),
      condition: body.condition === 'در حد نو' ? 'در حد نو' : body.condition === 'نو آکبند' ? 'نو آکبند' : current.condition,
      imageUrl,
      visualPreset: imageUrl ? 'image' : body.visualPreset || current.visualPreset,
      shortSummary: body.shortSummary !== undefined ? String(body.shortSummary).trim() : current.shortSummary,
      variants: Array.isArray(body.variants)
        ? body.variants.map((v: unknown) => String(v).trim()).filter(Boolean)
        : current.variants,
      specs: {
        ...current.specs,
        ...(body.specs && typeof body.specs === 'object'
          ? {
              processor: String(body.specs.processor ?? current.specs.processor).trim(),
              ram: String(body.specs.ram ?? current.specs.ram).trim(),
              storage: String(body.specs.storage ?? current.specs.storage).trim(),
              display: String(body.specs.display ?? current.specs.display).trim(),
              batteryOrPower: String(body.specs.batteryOrPower ?? current.specs.batteryOrPower).trim(),
              ports: String(body.specs.ports ?? current.specs.ports).trim(),
              weight: String(body.specs.weight ?? current.specs.weight).trim(),
              warranty: String(body.specs.warranty ?? current.specs.warranty).trim(),
              powerWatts: body.specs.powerWatts ? Number(body.specs.powerWatts) : current.specs.powerWatts,
              refreshRateHz: body.specs.refreshRateHz ? Number(body.specs.refreshRateHz) : current.specs.refreshRateHz,
              weightGrams: body.specs.weightGrams ? Number(body.specs.weightGrams) : current.specs.weightGrams,
            }
          : {}),
      },
      featured: body.featured !== undefined ? Boolean(body.featured) : current.featured,
      updatedAt: Date.now(),
    };

    store.products[idx] = updated;
    saveStore(store);
    res.json({ product: updated });
  });

  // Admin: Toggle or configure live flash deal
  app.patch('/api/products/:id/flash-deal', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'محصول یافت نشد.' });
      return;
    }

    const active = Boolean(req.body?.active);
    const discountPercent = Number(req.body?.discountPercent ?? 10);
    const durationMinutes = Number(req.body?.durationMinutes ?? 60);
    const label = String(req.body?.label ?? 'تخفیف لحظه‌ای ویژه').trim();

    if (active) {
      if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 80) {
        res.status(400).json({ error: 'درصد تخفیف باید بین ۱ تا ۸۰ باشد.' });
        return;
      }
      if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 10080) {
        res.status(400).json({ error: 'مدت تخفیف معتبر نیست.' });
        return;
      }
      store.products[idx].flashDeal = {
        active: true,
        discountPercent: Math.round(discountPercent),
        endsAt: Date.now() + Math.round(durationMinutes) * 60 * 1000,
        label: label || 'تخفیف لحظه‌ای ویژه',
      };
    } else {
      store.products[idx].flashDeal = {
        active: false,
        discountPercent: 0,
        endsAt: 0,
      };
    }

    store.products[idx].updatedAt = Date.now();
    saveStore(store);
    res.json({ product: store.products[idx] });
  });

  // Admin: Delete product
  app.delete('/api/products/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const before = store.products.length;
    store.products = store.products.filter((p) => p.id !== req.params.id);
    if (store.products.length === before) {
      res.status(404).json({ error: 'محصول یافت نشد.' });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // Checkout / Place order (server-authoritative pricing & flash discount verification)
  app.post('/api/orders', (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const customerName = String(body.customerName ?? '').trim();
    const customerMobile = normalizeDigits(String(body.customerMobile ?? ''));
    const city = String(body.city ?? '').trim();
    const address = String(body.address ?? '').trim();
    const postalCode = normalizeDigits(String(body.postalCode ?? ''));
    const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'online';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2 || !isValidIranMobile(customerMobile) || city.length < 2 || address.length < 5) {
      res.status(400).json({ error: 'لطفاً نام، شماره موبایل معتبر، شهر و نشانی دقیق را وارد کنید.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'سبد خرید خالی است.' });
      return;
    }

    const store = getStore();
    const orderItems: OrderItem[] = [];
    let subtotal = 0;
    let discountSavings = 0;

    // Validate stock first before mutating
    for (const raw of rawItems) {
      const product = store.products.find((p) => p.id === raw.productId);
      const qty = Math.round(Number(raw.quantity));
      if (!product || !Number.isFinite(qty) || qty < 1) {
        res.status(400).json({ error: 'یکی از کالاهای سبد خرید معتبر نیست.' });
        return;
      }
      if (product.stock < qty) {
        res.status(409).json({ error: `موجودی کالای «${product.name}» کافی نیست (موجودی: ${product.stock}).` });
        return;
      }
      const { effectivePrice, discountPercent } = computeEffectivePrice(product);
      subtotal += product.price * qty;
      discountSavings += (product.price - effectivePrice) * qty;
      orderItems.push({
        productId: product.id,
        name: product.name,
        variant: String(raw.variant || product.variants[0] || 'استاندارد'),
        quantity: qty,
        unitPrice: effectivePrice,
        discountAppliedPercent: discountPercent,
      });
    }

    // Decrement stock
    for (const item of orderItems) {
      const product = store.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock -= item.quantity;
        product.updatedAt = Date.now();
      }
    }

    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      trackingCode: `MDR-${crypto.randomInt(100000, 999999)}`,
      userId: req.user?.userId,
      customerName,
      customerMobile,
      city,
      address,
      postalCode: postalCode || '—',
      paymentMethod,
      items: orderItems,
      subtotal,
      discountSavings,
      totalAmount: subtotal - discountSavings,
      status: 'processing',
      createdAt: Date.now(),
    };

    store.orders.unshift(order);
    saveStore(store);
    res.status(201).json({ order, products: store.products });
  });

  // Customer: View own orders
  app.get('/api/my-orders', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const myOrders = store.orders.filter(
      (o) => o.userId === req.user?.userId || o.customerMobile === req.user?.mobile
    );
    res.json({ orders: myOrders });
  });

  // Customer / User: Submit a device for sale / trade-in
  app.post('/api/sell-requests', (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const sellerName = String(body.sellerName ?? '').trim();
    const sellerMobile = normalizeDigits(String(body.sellerMobile ?? ''));
    const deviceName = String(body.deviceName ?? '').trim();
    const brand = String(body.brand ?? '').trim();
    const category = body.category as ProductCategory;
    const askingPrice = Number(body.askingPrice);
    const specsSummary = String(body.specsSummary ?? '').trim();

    if (
      sellerName.length < 2 ||
      !isValidIranMobile(sellerMobile) ||
      deviceName.length < 3 ||
      !brand ||
      !['mobile', 'laptop', 'charger', 'audio', 'tablet'].includes(category) ||
      !Number.isFinite(askingPrice) ||
      askingPrice <= 0
    ) {
      res.status(400).json({ error: 'لطفاً تمام مشخصات دستگاه، قیمت پیشنهادی و شماره موبایل معتبر را تکمیل کنید.' });
      return;
    }

    const submission: SellSubmission = {
      id: `sell-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user?.userId,
      sellerName,
      sellerMobile,
      deviceName,
      brand,
      category,
      condition: body.condition === 'نو آکبند' ? 'نو آکبند' : 'در حد نو',
      askingPrice: Math.round(askingPrice),
      specsSummary: specsSummary || 'دستگاه کاملاً سالم و تست‌شده.',
      status: 'pending',
      createdAt: Date.now(),
    };

    const store = getStore();
    store.sellSubmissions.unshift(submission);
    saveStore(store);
    res.status(201).json({ submission });
  });

  // Admin: View all orders
  app.get('/api/admin/orders', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    res.json({ orders: store.orders });
  });

  // Admin: Update order status
  app.patch('/api/admin/orders/:id', requireAuth, requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (!['processing', 'shipped', 'delivered', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'وضعیت سفارش معتبر نیست.' });
      return;
    }
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'سفارش یافت نشد.' });
      return;
    }
    order.status = status;
    saveStore(store);
    res.json({ order });
  });

  // Admin: View all user sell submissions
  app.get('/api/admin/sell-requests', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    res.json({ submissions: store.sellSubmissions });
  });

  // Admin: Approve or reject sell submission (approving publishes to catalog)
  app.patch('/api/admin/sell-requests/:id', requireAuth, requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'وضعیت درخواست نامعتبر است.' });
      return;
    }
    const store = getStore();
    const submission = store.sellSubmissions.find((s) => s.id === req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'آگهی فروش یافت نشد.' });
      return;
    }

    if (submission.status !== 'approved' && status === 'approved') {
      const presetMap: Record<ProductCategory, Product['visualPreset']> = {
        mobile: 'svg-mobile',
        laptop: 'svg-laptop',
        charger: 'svg-charger',
        audio: 'svg-watch',
        tablet: 'svg-ssd',
      };
      const published: Product = {
        id: `prd-${crypto.randomUUID().slice(0, 8)}`,
        sku: `USR-${crypto.randomInt(1000, 9999)}`,
        name: submission.deviceName,
        brand: submission.brand,
        category: submission.category,
        price: submission.askingPrice,
        stock: 1,
        condition: submission.condition,
        visualPreset: presetMap[submission.category],
        shortSummary: submission.specsSummary,
        variants: [`${submission.condition} · کارشناسی مدار شاپ`],
        specs: {
          processor: 'تأیید شده در آزمایشگاه مدار',
          ram: 'مطابق مشخصات آگهی',
          storage: 'تست کامل سلامت حافظه',
          display: 'بدون پیکسل سوخته',
          batteryOrPower: 'سلامت باتری تأیید شده',
          ports: 'تمامی درگاه‌ها تست شده',
          weight: 'استاندارد سازنده',
          warranty: '۷ روز مهلت تست فنی مدار شاپ',
        },
        updatedAt: Date.now(),
      };
      store.products.unshift(published);
    }

    submission.status = status;
    saveStore(store);
    res.json({ submission, products: store.products });
  });

  // Vite middleware in development, static serve in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Madar Shop server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
