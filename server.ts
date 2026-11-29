import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  db,
  getCustomerById,
  getDashboardStats,
  getProductBySlug,
  getRoasterySettings,
  getSiteContent,
  listAdminUsers,
  listBanners,
  listCategories,
  listCoupons,
  listCustomerOrders,
  listOrders,
  listProducts,
  mapCustomerRow,
  UPLOADS_DIR,
  updateRoasterySettings,
  updateSiteContent,
} from './src/server/db.ts';
import {
  hashPassword,
  requireAdmin,
  requireCustomer,
  requireRoles,
  signAdminToken,
  signCustomerToken,
  verifyCustomerToken,
  verifyPassword,
  type AdminRequest,
  type CustomerRequest,
} from './src/server/auth.ts';
import type { AdminRole, OrderItem, OrderStatus, ProductWeightOption } from './src/types/store.ts';

const PORT = 3000;
const VALID_STATUSES: OrderStatus[] = ['new', 'contacted', 'preparing', 'shipped', 'completed', 'cancelled'];

function slugify(input: string, fallbackPrefix: string): string {
  const ascii = input
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0600-\u06FF-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return ascii ? `${ascii}-${suffix}` : `${fallbackPrefix}-${suffix}`;
}

function isValidImageBuffer(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function formatWhatsappOrderMessage(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  area: string;
  addressDetails: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  couponCode: string | null;
  total: number;
}): string {
  const lines: string[] = [
    `*طلب جديد من متجر عز العرب | EZZ ELARAB COFFEE*`,
    `رقم الطلب: *${params.orderNumber}*`,
    `───────────────`,
    `*بيانات العميل:*`,
    `الاسم: ${params.customerName}`,
    `الهاتف: ${params.customerPhone}`,
    `العنوان: ${params.governorate} - ${params.area} - ${params.addressDetails}`,
  ];
  if (params.notes.trim()) {
    lines.push(`ملاحظات: ${params.notes.trim()}`);
  }
  lines.push(`───────────────`, `*المنتجات المطلوبة:*`);
  params.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.productName} (${item.weightLabel}) × ${item.quantity} = ${item.lineTotal.toFixed(0)} ج.م`
    );
  });
  lines.push(`───────────────`);
  lines.push(`المجموع الفرعي: ${params.subtotal.toFixed(0)} ج.م`);
  if (params.discountAmount > 0) {
    lines.push(
      `الخصم${params.couponCode ? ` (${params.couponCode})` : ''}: -${params.discountAmount.toFixed(0)} ج.م`
    );
  }
  lines.push(
    `الشحن: ${params.shippingCost === 0 ? 'مجاني' : `${params.shippingCost.toFixed(0)} ج.م`}`
  );
  lines.push(`*الإجمالي النهائي: ${params.total.toFixed(0)} ج.م*`);
  return lines.join('\n');
}

function validateAndApplyCoupon(codeRaw: string | undefined | null, subtotal: number) {
  if (!codeRaw || typeof codeRaw !== 'string' || !codeRaw.trim()) {
    return { valid: false, discountAmount: 0, coupon: null as ReturnType<typeof listCoupons>[number] | null, message: '' };
  }
  const code = codeRaw.trim().toUpperCase();
  const row = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ?')
    .get(code) as Record<string, unknown> | undefined;

  if (!row || !row.is_active) {
    return { valid: false, discountAmount: 0, coupon: null, message: 'كود الخصم غير صحيح أو غير مفعل.' };
  }
  if (row.expires_at && String(row.expires_at).trim()) {
    const exp = new Date(`${String(row.expires_at)}T23:59:59Z`);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() < Date.now()) {
      return { valid: false, discountAmount: 0, coupon: null, message: 'انتهت صلاحية كود الخصم.' };
    }
  }
  const minOrder = Number(row.min_order_amount ?? 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      coupon: null,
      message: `الحد الأدنى لتفعيل هذا الكوبون هو ${minOrder} ج.م.`,
    };
  }
  const type = String(row.discount_type) === 'fixed' ? 'fixed' : 'percent';
  const val = Number(row.discount_value);
  let discountAmount = type === 'percent' ? Math.round((subtotal * val) / 100) : Math.round(val);
  if (discountAmount > subtotal) discountAmount = subtotal;

  return {
    valid: true,
    discountAmount,
    coupon: {
      id: Number(row.id),
      code: String(row.code),
      discountType: type,
      discountValue: val,
      minOrderAmount: minOrder,
      expiresAt: row.expires_at ? String(row.expires_at) : null,
      isActive: Boolean(row.is_active),
      usageCount: Number(row.usage_count ?? 0),
      createdAt: String(row.created_at ?? ''),
    },
    message: `تم تطبيق خصم ${discountAmount} ج.م بنجاح.`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Serve uploaded files safely from ./data/uploads
  app.get('/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.sendFile(resolved);
  });

  // ==========================================
  // PUBLIC STOREFRONT API
  // ==========================================
  app.get('/api/storefront', (_req, res) => {
    try {
      res.json({
        settings: getRoasterySettings(),
        content: getSiteContent(),
        categories: listCategories(true),
        products: listProducts(true),
        banners: listBanners(true),
      });
    } catch (err) {
      console.error('Storefront load failed:', err);
      res.status(500).json({ error: 'تعذر تحميل بيانات المتجر.' });
    }
  });

  app.get('/api/products/:slug', (req, res) => {
    try {
      const product = getProductBySlug(decodeURIComponent(req.params.slug));
      if (!product || !product.isActive) {
        res.status(404).json({ error: 'المنتج غير موجود.' });
        return;
      }
      const allActive = listProducts(true);
      const related = allActive
        .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
        .slice(0, 4);
      res.json({ product, related });
    } catch (err) {
      console.error('Product detail failed:', err);
      res.status(500).json({ error: 'تعذر تحميل تفاصيل المنتج.' });
    }
  });

  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotal } = req.body ?? {};
    const numSubtotal = Number(subtotal ?? 0);
    if (!Number.isFinite(numSubtotal) || numSubtotal < 0) {
      res.status(400).json({ valid: false, message: 'قيمة الطلب غير صالحة.' });
      return;
    }
    const result = validateAndApplyCoupon(code, numSubtotal);
    res.json(result);
  });

  app.post('/api/orders', (req, res) => {
    try {
      const {
        customerName,
        customerPhone,
        governorate,
        area,
        addressDetails,
        notes,
        items,
        couponCode,
      } = req.body ?? {};

      if (typeof customerName !== 'string' || customerName.trim().length < 2) {
        res.status(400).json({ error: 'يرجى إدخال الاسم بالكامل.' });
        return;
      }
      const phoneClean = typeof customerPhone === 'string' ? customerPhone.replace(/\s+/g, '') : '';
      if (!/^(\+?20|0)?1[0125][0-9]{8}$/.test(phoneClean)) {
        res.status(400).json({ error: 'يرجى إدخال رقم هاتف مصري صحيح.' });
        return;
      }
      if (typeof governorate !== 'string' || !governorate.trim()) {
        res.status(400).json({ error: 'يرجى اختيار المحافظة.' });
        return;
      }
      if (typeof area !== 'string' || area.trim().length < 2) {
        res.status(400).json({ error: 'يرجى إدخال المنطقة أو الحي.' });
        return;
      }
      if (typeof addressDetails !== 'string' || addressDetails.trim().length < 5) {
        res.status(400).json({ error: 'يرجى إدخال العنوان بالتفصيل.' });
        return;
      }
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'سلة المشتريات فارغة.' });
        return;
      }

      const settings = getRoasterySettings();
      const verifiedItems: OrderItem[] = [];
      let subtotal = 0;

      for (const rawItem of items) {
        const productId = Number(rawItem?.productId);
        const quantity = Math.floor(Number(rawItem?.quantity));
        const weightLabel = typeof rawItem?.weightLabel === 'string' ? rawItem.weightLabel.trim() : '';

        if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 100) {
          res.status(400).json({ error: 'بيانات أحد المنتجات في السلة غير صالحة.' });
          return;
        }

        const prodRow = db
          .prepare('SELECT * FROM products WHERE id = ? AND is_active = 1')
          .get(productId) as Record<string, unknown> | undefined;

        if (!prodRow || !prodRow.is_available || Number(prodRow.stock_qty) <= 0) {
          res.status(400).json({ error: `المنتج "${prodRow?.name ?? productId}" غير متوفر حاليًا.` });
          return;
        }
        if (Number(prodRow.stock_qty) < quantity) {
          res.status(400).json({ error: `الكمية المتاحة من "${prodRow.name}" هي ${prodRow.stock_qty} فقط.` });
          return;
        }

        let weights: ProductWeightOption[] = [];
        try {
          weights = JSON.parse(String(prodRow.weights_json || '[]')) as ProductWeightOption[];
        } catch {
          weights = [];
        }

        const matchedWeight = weights.find((w) => w.label === weightLabel);
        const unitPrice = matchedWeight ? Number(matchedWeight.price) : Number(prodRow.price);
        const finalWeightLabel = matchedWeight ? matchedWeight.label : String(prodRow.weight);
        const lineTotal = unitPrice * quantity;
        subtotal += lineTotal;

        verifiedItems.push({
          productId,
          productName: String(prodRow.name),
          imageUrl: String(prodRow.image_url),
          weightLabel: finalWeightLabel,
          unitPrice,
          quantity,
          lineTotal,
        });
      }

      if (subtotal < settings.minOrderAmount) {
        res.status(400).json({
          error: `الحد الأدنى للطلب هو ${settings.minOrderAmount} ج.م.`,
        });
        return;
      }

      const couponEval = validateAndApplyCoupon(couponCode, subtotal);
      const discountAmount = couponEval.valid ? couponEval.discountAmount : 0;
      const appliedCoupon = couponEval.valid && couponEval.coupon ? couponEval.coupon.code : null;
      const netAfterDiscount = Math.max(0, subtotal - discountAmount);
      const shippingCost =
        settings.freeShippingThreshold > 0 && netAfterDiscount >= settings.freeShippingThreshold
          ? 0
          : settings.shippingCost;
      const total = netAfterDiscount + shippingCost;

      const orderNumber = `EZZ-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
      const authHeader = req.headers.authorization;
      const customerPayload =
        authHeader && authHeader.startsWith('Bearer ')
          ? verifyCustomerToken(authHeader.slice('Bearer '.length).trim())
          : null;
      const customerId = customerPayload?.sub ?? null;

      db.exec('BEGIN');
      try {
        const insertRes = db
          .prepare(`
            INSERT INTO orders (
              order_number, customer_id, customer_name, customer_phone, governorate, area, address_details,
              notes, items_json, subtotal, shipping_cost, discount_amount, coupon_code, total, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')
          `)
          .run(
            orderNumber,
            customerId,
            customerName.trim(),
            phoneClean,
            governorate.trim(),
            area.trim(),
            addressDetails.trim(),
            typeof notes === 'string' ? notes.trim() : '',
            JSON.stringify(verifiedItems),
            subtotal,
            shippingCost,
            discountAmount,
            appliedCoupon,
            total
          );

        for (const item of verifiedItems) {
          db.prepare('UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?').run(
            item.quantity,
            item.productId
          );
        }

        if (appliedCoupon) {
          db.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE code = ?').run(appliedCoupon);
        }

        db.exec('COMMIT');

        const createdRow = db
          .prepare('SELECT * FROM orders WHERE id = ?')
          .get(Number(insertRes.lastInsertRowid)) as Record<string, unknown>;

        const whatsappMessage = formatWhatsappOrderMessage({
          orderNumber,
          customerName: customerName.trim(),
          customerPhone: phoneClean,
          governorate: governorate.trim(),
          area: area.trim(),
          addressDetails: addressDetails.trim(),
          notes: typeof notes === 'string' ? notes.trim() : '',
          items: verifiedItems,
          subtotal,
          shippingCost,
          discountAmount,
          couponCode: appliedCoupon,
          total,
        });

        const waNumber = settings.whatsappNumber.replace(/[^\d]/g, '') || '201141603808';
        const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(whatsappMessage)}`;

        res.status(201).json({
          order: {
            id: Number(createdRow.id),
            orderNumber,
            customerName: String(createdRow.customer_name),
            customerPhone: String(createdRow.customer_phone),
            governorate: String(createdRow.governorate),
            area: String(createdRow.area),
            addressDetails: String(createdRow.address_details),
            notes: String(createdRow.notes ?? ''),
            items: verifiedItems,
            subtotal,
            shippingCost,
            discountAmount,
            couponCode: appliedCoupon,
            total,
            status: 'new',
            createdAt: String(createdRow.created_at),
            updatedAt: String(createdRow.updated_at),
          },
          whatsappUrl,
          whatsappMessage,
        });
      } catch (txErr) {
        db.exec('ROLLBACK');
        throw txErr;
      }
    } catch (err) {
      console.error('Order creation failed:', err);
      res.status(500).json({ error: 'حدث خطأ أثناء حفظ الطلب، يرجى المحاولة مجددًا.' });
    }
  });

  app.post('/api/orders/track', (req, res) => {
    const { orderNumber, customerPhone } = req.body ?? {};
    if (typeof orderNumber !== 'string' || !orderNumber.trim() || typeof customerPhone !== 'string' || !customerPhone.trim()) {
      res.status(400).json({ error: 'يرجى إدخال رقم الطلب ورقم الهاتف.' });
      return;
    }
    const cleanOrder = orderNumber.trim().toUpperCase();
    const cleanPhone = customerPhone.replace(/\s+/g, '');
    const row = db
      .prepare('SELECT order_number, status, total, items_json, created_at FROM orders WHERE UPPER(order_number) = ? AND customer_phone = ?')
      .get(cleanOrder, cleanPhone) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'لم يتم العثور على طلب مطابق لرقم الطلب والهاتف.' });
      return;
    }

    let itemsCount = 0;
    try {
      const items = JSON.parse(String(row.items_json || '[]')) as OrderItem[];
      itemsCount = items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
    } catch {
      itemsCount = 0;
    }

    res.json({
      orderNumber: String(row.order_number),
      status: String(row.status),
      total: Number(row.total),
      itemsCount,
      createdAt: String(row.created_at),
    });
  });

  // ==========================================
  // CUSTOMER AUTHENTICATION & PROFILE API
  // ==========================================
  app.post('/api/customer/auth/register', (req, res) => {
    const { fullName, phone, email, governorate, area, addressDetails, password } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم بالكامل.' });
      return;
    }
    const phoneClean = typeof phone === 'string' ? phone.replace(/\s+/g, '') : '';
    if (!/^(\+?20|0)?1[0125][0-9]{8}$/.test(phoneClean)) {
      res.status(400).json({ error: 'يرجى إدخال رقم هاتف مصري صحيح (مثال: 01141603808).' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
      return;
    }

    const cleanEmail = typeof email === 'string' && email.trim().includes('@') ? email.trim().toLowerCase() : null;
    try {
      const existing = db
        .prepare('SELECT id FROM customers WHERE phone = ? OR (email IS NOT NULL AND LOWER(email) = ?)')
        .get(phoneClean, cleanEmail ?? '__none__');
      if (existing) {
        res.status(400).json({ error: 'رقم الهاتف أو البريد الإلكتروني مسجل بالفعل.' });
        return;
      }

      const result = db
        .prepare(
          'INSERT INTO customers (full_name, phone, email, governorate, area, address_details, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          fullName.trim(),
          phoneClean,
          cleanEmail,
          typeof governorate === 'string' && governorate.trim() ? governorate.trim() : 'الجيزة',
          typeof area === 'string' ? area.trim() : '',
          typeof addressDetails === 'string' ? addressDetails.trim() : '',
          hashPassword(password)
        );

      const id = Number(result.lastInsertRowid);
      const customer = getCustomerById(id)!;
      const token = signCustomerToken({
        sub: id,
        phone: customer.phone,
        fullName: customer.fullName,
      });
      res.status(201).json({ token, customer });
    } catch (err) {
      console.error('Customer register failed:', err);
      res.status(500).json({ error: 'تعذر إنشاء الحساب.' });
    }
  });

  app.post('/api/customer/auth/login', (req, res) => {
    const { identifier, password } = req.body ?? {};
    if (typeof identifier !== 'string' || !identifier.trim() || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'يرجى إدخال رقم الهاتف أو البريد وكلمة المرور.' });
      return;
    }
    const cleanId = identifier.trim().replace(/\s+/g, '').toLowerCase();
    const row = db
      .prepare('SELECT * FROM customers WHERE phone = ? OR LOWER(email) = ?')
      .get(cleanId, cleanId) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'رقم الهاتف/البريد أو كلمة المرور غير صحيحة.' });
      return;
    }

    const customer = mapCustomerRow(row);
    const token = signCustomerToken({
      sub: customer.id,
      phone: customer.phone,
      fullName: customer.fullName,
    });
    res.json({ token, customer });
  });

  app.get('/api/customer/auth/me', requireCustomer, (req: CustomerRequest, res) => {
    const customer = getCustomerById(req.customer!.sub);
    if (!customer) {
      res.status(404).json({ error: 'الحساب غير موجود.' });
      return;
    }
    const orders = listCustomerOrders(customer.id, customer.phone);
    res.json({ customer, orders });
  });

  app.put('/api/customer/profile', requireCustomer, (req: CustomerRequest, res) => {
    const { fullName, email, governorate, area, addressDetails } = req.body ?? {};
    const current = getCustomerById(req.customer!.sub);
    if (!current) {
      res.status(404).json({ error: 'الحساب غير موجود.' });
      return;
    }
    db.prepare(
      'UPDATE customers SET full_name = ?, email = ?, governorate = ?, area = ?, address_details = ? WHERE id = ?'
    ).run(
      typeof fullName === 'string' && fullName.trim().length >= 2 ? fullName.trim() : current.fullName,
      typeof email === 'string' && email.trim().includes('@') ? email.trim().toLowerCase() : current.email,
      typeof governorate === 'string' && governorate.trim() ? governorate.trim() : current.governorate,
      typeof area === 'string' ? area.trim() : current.area,
      typeof addressDetails === 'string' ? addressDetails.trim() : current.addressDetails,
      current.id
    );
    res.json({ customer: getCustomerById(current.id) });
  });

  // ==========================================
  // ADMIN AUTHENTICATION API
  // ==========================================
  app.get('/api/admin/auth/status', (_req, res) => {
    const cnt = db.prepare('SELECT COUNT(*) AS cnt FROM admin_users').get() as { cnt: number };
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      hasAdmin: cnt.cnt > 0,
      hasEnvPasscode,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const cnt = db.prepare('SELECT COUNT(*) AS cnt FROM admin_users').get() as { cnt: number };
    if (cnt.cnt > 0) {
      res.status(403).json({ error: 'تم إعداد حساب المدير الرئيسي بالفعل.' });
      return;
    }

    const { username, email, fullName, password } = req.body ?? {};
    if (typeof username !== 'string' || username.trim().length < 3) {
      res.status(400).json({ error: 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
      return;
    }
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم بالكامل.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare(
        'INSERT INTO admin_users (username, email, full_name, role, password_hash, active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(username.trim().toLowerCase(), email.trim().toLowerCase(), fullName.trim(), 'super_admin', passwordHash);

    const id = Number(result.lastInsertRowid);
    const token = signAdminToken({
      sub: id,
      username: username.trim().toLowerCase(),
      fullName: fullName.trim(),
      role: 'super_admin',
    });

    res.status(201).json({
      token,
      user: {
        id,
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        role: 'super_admin' as AdminRole,
      },
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const { identifier, password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && password === envPasscode && (!identifier || identifier === 'admin')) {
      const token = signAdminToken({
        sub: 0,
        username: 'admin',
        fullName: 'المدير العام',
        role: 'super_admin',
      });
      res.json({
        token,
        user: {
          id: 0,
          username: 'admin',
          email: 'admin@ezzelarab.coffee',
          fullName: 'المدير العام',
          role: 'super_admin' as AdminRole,
        },
      });
      return;
    }

    if (typeof identifier !== 'string' || !identifier.trim()) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني.' });
      return;
    }

    const cleanId = identifier.trim().toLowerCase();
    const user = db
      .prepare('SELECT * FROM admin_users WHERE LOWER(username) = ? OR LOWER(email) = ?')
      .get(cleanId, cleanId) as Record<string, unknown> | undefined;

    if (!user || !verifyPassword(password, String(user.password_hash))) {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'تم تعطيل هذا الحساب الإداري.' });
      return;
    }

    const token = signAdminToken({
      sub: Number(user.id),
      username: String(user.username),
      fullName: String(user.full_name),
      role: String(user.role) as AdminRole,
    });

    res.json({
      token,
      user: {
        id: Number(user.id),
        username: String(user.username),
        email: String(user.email),
        fullName: String(user.full_name),
        role: String(user.role) as AdminRole,
      },
    });
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AdminRequest, res) => {
    res.json({ user: req.admin });
  });

  app.post('/api/admin/auth/change-password', requireAdmin, (req: AdminRequest, res) => {
    if (!req.admin || req.admin.sub === 0) {
      res.status(400).json({ error: 'حساب رمز البيئة يُدار من إعدادات البيئة مباشرة.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل.' });
      return;
    }

    const user = db
      .prepare('SELECT * FROM admin_users WHERE id = ?')
      .get(req.admin.sub) as Record<string, unknown> | undefined;
    if (!user || !verifyPassword(currentPassword, String(user.password_hash))) {
      res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
      return;
    }

    db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(
      hashPassword(newPassword),
      req.admin.sub
    );
    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح.' });
  });

  // ==========================================
  // ADMIN PROTECTED ROUTES
  // ==========================================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json(getDashboardStats());
  });

  // Real File Upload Endpoint (disk-backed Storage)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    try {
      const { dataUrl, filename } = req.body ?? {};
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'صيغة الصورة غير صالحة.' });
        return;
      }
      const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'يُسمح فقط بصور JPG أو PNG أو WebP.' });
        return;
      }

      const mime = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'الحد الأقصى لحجم الصورة هو 5 ميجابايت.' });
        return;
      }

      const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
      if (!isValidImageBuffer(buffer, ext)) {
        res.status(400).json({ error: 'محتوى الملف لا يطابق صيغة صورة صحيحة.' });
        return;
      }

      const safeBase =
        typeof filename === 'string'
          ? filename
              .replace(/\.[^.]+$/, '')
              .replace(/[^a-zA-Z0-9_-]/g, '')
              .slice(0, 24)
          : 'img';
      const storedName = `${safeBase || 'img'}-${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, storedName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'مسار الملف غير صالح.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${storedName}` });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'فشل رفع الصورة.' });
    }
  });

  // Categories CRUD
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    res.json(listCategories(false));
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const { name, description, imageUrl, sortOrder, isActive } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'اسم القسم مطلوب.' });
      return;
    }
    const slug = slugify(name, 'cat');
    const cleanImg = sanitizeImageUrl(imageUrl) || '/src/assets/images/product_spiced_turkish_1795874739994.jpg';
    const result = db
      .prepare(
        'INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        name.trim(),
        slug,
        typeof description === 'string' ? description.trim() : '',
        cleanImg,
        Number(sortOrder ?? 0),
        isActive === false ? 0 : 1
      );
    res.status(201).json({ id: Number(result.lastInsertRowid), categories: listCategories(false) });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { name, description, imageUrl, sortOrder, isActive } = req.body ?? {};
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'معرف القسم غير صالح.' });
      return;
    }
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'اسم القسم مطلوب.' });
      return;
    }
    const cleanImg = sanitizeImageUrl(imageUrl);
    db.prepare(`
      UPDATE categories SET
        name = ?, description = ?, image_url = COALESCE(NULLIF(?, ''), image_url),
        sort_order = ?, is_active = ?
      WHERE id = ?
    `).run(
      name.trim(),
      typeof description === 'string' ? description.trim() : '',
      cleanImg,
      Number(sortOrder ?? 0),
      isActive === false ? 0 : 1,
      id
    );
    res.json({ categories: listCategories(false) });
  });

  app.post('/api/admin/categories/reorder', requireAdmin, (req, res) => {
    const { orderedIds } = req.body ?? {};
    if (!Array.isArray(orderedIds)) {
      res.status(400).json({ error: 'قائمة الترتيب غير صالحة.' });
      return;
    }
    const stmt = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?');
    orderedIds.forEach((catId, index) => {
      stmt.run(index + 1, Number(catId));
    });
    res.json({ categories: listCategories(false) });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, requireRoles(['super_admin', 'manager']), (req, res) => {
    const id = Number(req.params.id);
    const prodCount = db.prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?').get(id) as {
      cnt: number;
    };
    if (prodCount.cnt > 0) {
      res.status(400).json({
        error: `لا يمكن حذف القسم لوجود ${prodCount.cnt} منتجات مرتبطة به. انقل المنتجات أو احذفها أولاً.`,
      });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ categories: listCategories(false) });
  });

  // Products CRUD
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    res.json(listProducts(false));
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    if (typeof body.name !== 'string' || !body.name.trim()) {
      res.status(400).json({ error: 'اسم المنتج مطلوب.' });
      return;
    }
    const categoryId = Number(body.categoryId);
    const price = Number(body.price);
    if (!Number.isInteger(categoryId) || categoryId <= 0 || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'القسم والسعر مطلوبان بشكل صحيح.' });
      return;
    }
    const originalPrice =
      body.originalPrice !== null && body.originalPrice !== undefined && Number(body.originalPrice) > price
        ? Number(body.originalPrice)
        : null;
    const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

    const weights: ProductWeightOption[] =
      Array.isArray(body.weights) && body.weights.length > 0
        ? body.weights.map((w: ProductWeightOption) => ({
            label: String(w.label),
            price: Number(w.price),
            originalPrice: w.originalPrice ? Number(w.originalPrice) : null,
          }))
        : [{ label: String(body.weight || '250 جرام'), price, originalPrice }];

    const imageUrl =
      sanitizeImageUrl(body.imageUrl) || '/src/assets/images/product_spiced_turkish_1795874739994.jpg';
    const gallery: string[] = Array.isArray(body.gallery)
      ? body.gallery.map(sanitizeImageUrl).filter(Boolean)
      : [imageUrl];

    const slug = slugify(body.name, 'prod');

    db.prepare(`
      INSERT INTO products (
        category_id, name, slug, description, price, original_price, discount_percent,
        weight, weights_json, bean_type, roast_level, roasting_notes,
        image_url, gallery_json, stock_qty, is_available, is_bestseller, is_featured, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      categoryId,
      body.name.trim(),
      slug,
      typeof body.description === 'string' ? body.description.trim() : '',
      price,
      originalPrice,
      discountPercent,
      typeof body.weight === 'string' && body.weight.trim() ? body.weight.trim() : '250 جرام',
      JSON.stringify(weights),
      typeof body.beanType === 'string' ? body.beanType.trim() : 'أرابيكا مختارة',
      typeof body.roastLevel === 'string' ? body.roastLevel.trim() : 'وسط',
      typeof body.roastingNotes === 'string' ? body.roastingNotes.trim() : '',
      imageUrl,
      JSON.stringify(gallery.length ? gallery : [imageUrl]),
      Math.max(0, Number(body.stockQty ?? 50)),
      body.isAvailable === false ? 0 : 1,
      body.isBestseller ? 1 : 0,
      body.isFeatured ? 1 : 0,
      body.isActive === false ? 0 : 1,
      Number(body.sortOrder ?? 0)
    );

    res.status(201).json({ products: listProducts(false) });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const body = req.body ?? {};
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'معرف المنتج غير صالح.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'المنتج غير موجود.' });
      return;
    }

    const price = body.price !== undefined ? Number(body.price) : Number(existing.price);
    const rawOrig = body.originalPrice !== undefined ? body.originalPrice : existing.original_price;
    const originalPrice = rawOrig !== null && rawOrig !== '' && Number(rawOrig) > price ? Number(rawOrig) : null;
    const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

    const imageUrl = sanitizeImageUrl(body.imageUrl) || String(existing.image_url);
    const gallery: string[] = Array.isArray(body.gallery)
      ? body.gallery.map(sanitizeImageUrl).filter(Boolean)
      : JSON.parse(String(existing.gallery_json || '[]'));

    const weights: ProductWeightOption[] =
      Array.isArray(body.weights) && body.weights.length > 0
        ? body.weights
        : JSON.parse(String(existing.weights_json || '[]'));

    db.prepare(`
      UPDATE products SET
        category_id = ?, name = ?, description = ?, price = ?, original_price = ?, discount_percent = ?,
        weight = ?, weights_json = ?, bean_type = ?, roast_level = ?, roasting_notes = ?,
        image_url = ?, gallery_json = ?, stock_qty = ?,
        is_available = ?, is_bestseller = ?, is_featured = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `).run(
      body.categoryId !== undefined ? Number(body.categoryId) : Number(existing.category_id),
      typeof body.name === 'string' && body.name.trim() ? body.name.trim() : String(existing.name),
      typeof body.description === 'string' ? body.description.trim() : String(existing.description),
      price,
      originalPrice,
      discountPercent,
      typeof body.weight === 'string' && body.weight.trim() ? body.weight.trim() : String(existing.weight),
      JSON.stringify(weights),
      typeof body.beanType === 'string' ? body.beanType.trim() : String(existing.bean_type),
      typeof body.roastLevel === 'string' ? body.roastLevel.trim() : String(existing.roast_level),
      typeof body.roastingNotes === 'string' ? body.roastingNotes.trim() : String(existing.roasting_notes),
      imageUrl,
      JSON.stringify(gallery.length ? gallery : [imageUrl]),
      body.stockQty !== undefined ? Math.max(0, Number(body.stockQty)) : Number(existing.stock_qty),
      body.isAvailable !== undefined ? (body.isAvailable ? 1 : 0) : Number(existing.is_available),
      body.isBestseller !== undefined ? (body.isBestseller ? 1 : 0) : Number(existing.is_bestseller),
      body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : Number(existing.is_featured),
      body.isActive !== undefined ? (body.isActive ? 1 : 0) : Number(existing.is_active),
      body.sortOrder !== undefined ? Number(body.sortOrder) : Number(existing.sort_order),
      id
    );

    res.json({ products: listProducts(false) });
  });

  app.delete('/api/admin/products/:id', requireAdmin, requireRoles(['super_admin', 'manager']), (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ products: listProducts(false) });
  });

  // Orders Management
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;
    res.json(listOrders({ status, search, dateFrom, dateTo }));
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
      return;
    }
    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    res.json({ orders: listOrders() });
  });

  // Coupons & Banners
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    res.json(listCoupons());
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const { code, discountType, discountValue, minOrderAmount, expiresAt, isActive } = req.body ?? {};
    if (typeof code !== 'string' || code.trim().length < 2) {
      res.status(400).json({ error: 'كود الخصم مطلوب.' });
      return;
    }
    const cleanCode = code.trim().toUpperCase();
    const val = Number(discountValue);
    if (!Number.isFinite(val) || val <= 0) {
      res.status(400).json({ error: 'قيمة الخصم غير صالحة.' });
      return;
    }
    try {
      db.prepare(
        'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, expires_at, is_active) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        cleanCode,
        discountType === 'fixed' ? 'fixed' : 'percent',
        val,
        Math.max(0, Number(minOrderAmount ?? 0)),
        expiresAt ? String(expiresAt) : null,
        isActive === false ? 0 : 1
      );
      res.status(201).json(listCoupons());
    } catch {
      res.status(400).json({ error: 'كود الخصم مستخدم مسبقًا.' });
    }
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { isActive, discountType, discountValue, minOrderAmount, expiresAt } = req.body ?? {};
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'الكوبون غير موجود.' });
      return;
    }
    db.prepare(`
      UPDATE coupons SET
        discount_type = ?, discount_value = ?, min_order_amount = ?, expires_at = ?, is_active = ?
      WHERE id = ?
    `).run(
      discountType ? (discountType === 'fixed' ? 'fixed' : 'percent') : String(existing.discount_type),
      discountValue !== undefined ? Number(discountValue) : Number(existing.discount_value),
      minOrderAmount !== undefined ? Number(minOrderAmount) : Number(existing.min_order_amount),
      expiresAt !== undefined ? (expiresAt ? String(expiresAt) : null) : (existing.expires_at ? String(existing.expires_at) : null),
      isActive !== undefined ? (isActive ? 1 : 0) : Number(existing.is_active),
      id
    );
    res.json(listCoupons());
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
    res.json(listCoupons());
  });

  app.get('/api/admin/banners', requireAdmin, (_req, res) => {
    res.json(listBanners(false));
  });

  app.post('/api/admin/banners', requireAdmin, (req, res) => {
    const { title, subtitle, discountBadge, imageUrl, linkCategoryId, isActive, sortOrder } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'عنوان البانر مطلوب.' });
      return;
    }
    db.prepare(
      'INSERT INTO promo_banners (title, subtitle, discount_badge, image_url, link_category_id, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      title.trim(),
      typeof subtitle === 'string' ? subtitle.trim() : '',
      typeof discountBadge === 'string' ? discountBadge.trim() : '',
      sanitizeImageUrl(imageUrl) || '/src/assets/images/story_roasting_craft_1795874741860.jpg',
      linkCategoryId ? Number(linkCategoryId) : null,
      isActive === false ? 0 : 1,
      Number(sortOrder ?? 0)
    );
    res.status(201).json(listBanners(false));
  });

  app.put('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { title, subtitle, discountBadge, imageUrl, linkCategoryId, isActive, sortOrder } = req.body ?? {};
    const existing = db.prepare('SELECT * FROM promo_banners WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'البانر غير موجود.' });
      return;
    }
    db.prepare(`
      UPDATE promo_banners SET
        title = ?, subtitle = ?, discount_badge = ?, image_url = ?, link_category_id = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `).run(
      typeof title === 'string' && title.trim() ? title.trim() : String(existing.title),
      typeof subtitle === 'string' ? subtitle.trim() : String(existing.subtitle),
      typeof discountBadge === 'string' ? discountBadge.trim() : String(existing.discount_badge),
      sanitizeImageUrl(imageUrl) || String(existing.image_url),
      linkCategoryId !== undefined ? (linkCategoryId ? Number(linkCategoryId) : null) : existing.link_category_id ? Number(existing.link_category_id) : null,
      isActive !== undefined ? (isActive ? 1 : 0) : Number(existing.is_active),
      sortOrder !== undefined ? Number(sortOrder) : Number(existing.sort_order),
      id
    );
    res.json(listBanners(false));
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM promo_banners WHERE id = ?').run(Number(req.params.id));
    res.json(listBanners(false));
  });

  // Site Content & Roastery Settings
  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    res.json(getSiteContent());
  });

  app.put('/api/admin/content', requireAdmin, (req, res) => {
    const next = updateSiteContent(req.body ?? {});
    res.json(next);
  });

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json(getRoasterySettings());
  });

  app.put('/api/admin/settings', requireAdmin, requireRoles(['super_admin', 'manager']), (req, res) => {
    const next = updateRoasterySettings(req.body ?? {});
    res.json(next);
  });

  // Admin Users Management (Super Admin only)
  app.get('/api/admin/users', requireAdmin, requireRoles(['super_admin']), (_req, res) => {
    res.json(listAdminUsers());
  });

  app.post('/api/admin/users', requireAdmin, requireRoles(['super_admin']), (req, res) => {
    const { username, email, fullName, role, password } = req.body ?? {};
    if (typeof username !== 'string' || username.trim().length < 3) {
      res.status(400).json({ error: 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'البريد الإلكتروني غير صالح.' });
      return;
    }
    if (typeof fullName !== 'string' || !fullName.trim()) {
      res.status(400).json({ error: 'الاسم الكامل مطلوب.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' });
      return;
    }
    const safeRole: AdminRole = role === 'super_admin' || role === 'editor' ? role : 'manager';
    try {
      db.prepare(
        'INSERT INTO admin_users (username, email, full_name, role, password_hash, active) VALUES (?, ?, ?, ?, ?, 1)'
      ).run(username.trim().toLowerCase(), email.trim().toLowerCase(), fullName.trim(), safeRole, hashPassword(password));
      res.status(201).json(listAdminUsers());
    } catch {
      res.status(400).json({ error: 'اسم المستخدم أو البريد الإلكتروني مستخدم بالفعل.' });
    }
  });

  app.put('/api/admin/users/:id', requireAdmin, requireRoles(['super_admin']), (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    const { role, active, fullName, newPassword } = req.body ?? {};
    const existing = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'المستخدم غير موجود.' });
      return;
    }
    if (req.admin?.sub === id && active === false) {
      res.status(400).json({ error: 'لا يمكنك تعطيل حسابك الشخصي أثناء تسجيل الدخول.' });
      return;
    }
    const safeRole: AdminRole =
      role === 'super_admin' || role === 'manager' || role === 'editor'
        ? role
        : (String(existing.role) as AdminRole);
    db.prepare('UPDATE admin_users SET full_name = ?, role = ?, active = ? WHERE id = ?').run(
      typeof fullName === 'string' && fullName.trim() ? fullName.trim() : String(existing.full_name),
      safeRole,
      active !== undefined ? (active ? 1 : 0) : Number(existing.active),
      id
    );
    if (typeof newPassword === 'string' && newPassword.length >= 8) {
      db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), id);
    }
    res.json(listAdminUsers());
  });

  app.delete('/api/admin/users/:id', requireAdmin, requireRoles(['super_admin']), (req: AdminRequest, res) => {
    const id = Number(req.params.id);
    if (req.admin?.sub === id) {
      res.status(400).json({ error: 'لا يمكنك حذف حسابك الحالي.' });
      return;
    }
    db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
    res.json(listAdminUsers());
  });

  // ==========================================
  // VITE / PRODUCTION STATIC SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ezz ElArab Coffee server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
