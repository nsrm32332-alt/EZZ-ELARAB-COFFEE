import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';
import type { AdminRole } from '../types/store.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export interface AdminTokenPayload {
  type: 'admin';
  sub: number;
  username: string;
  fullName: string;
  role: AdminRole;
  exp: number;
}

export interface CustomerTokenPayload {
  type: 'customer';
  sub: number;
  phone: string;
  fullName: string;
  exp: number;
}

function signToken<T extends { exp: number }>(payload: Omit<T, 'exp'>, ttlMs: number): string {
  const fullPayload = { ...payload, exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyRawToken<T extends { exp: number }>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function signAdminToken(payload: Omit<AdminTokenPayload, 'exp' | 'type'>): string {
  return signToken<AdminTokenPayload>({ ...payload, type: 'admin' }, 1000 * 60 * 60 * 12);
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  const decoded = verifyRawToken<AdminTokenPayload>(token);
  if (!decoded || decoded.type !== 'admin') return null;
  return decoded;
}

export function signCustomerToken(payload: Omit<CustomerTokenPayload, 'exp' | 'type'>): string {
  return signToken<CustomerTokenPayload>({ ...payload, type: 'customer' }, 1000 * 60 * 60 * 24 * 7);
}

export function verifyCustomerToken(token: string): CustomerTokenPayload | null {
  const decoded = verifyRawToken<CustomerTokenPayload>(token);
  if (!decoded || decoded.type !== 'customer') return null;
  return decoded;
}

export interface AdminRequest extends Request {
  admin?: AdminTokenPayload;
}

export interface CustomerRequest extends Request {
  customer?: CustomerTokenPayload;
}

export function requireAdmin(req: AdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'غير مصرح بالدخول. يرجى تسجيل الدخول كإدارة أولاً.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(403).json({ error: 'الدخول مخصص لحسابات الإدارة فقط.' });
    return;
  }

  if (payload.sub > 0) {
    const row = db
      .prepare('SELECT id, role, active FROM admin_users WHERE id = ?')
      .get(payload.sub) as { id: number; role: AdminRole; active: number } | undefined;
    if (!row || !row.active) {
      res.status(401).json({ error: 'تم تعطيل هذا الحساب الإداري.' });
      return;
    }
    payload.role = row.role;
  }

  req.admin = payload;
  next();
}

export function requireRoles(roles: AdminRole[]) {
  return (req: AdminRequest, res: Response, next: NextFunction) => {
    if (!req.admin) {
      res.status(401).json({ error: 'غير مصرح بالدخول.' });
      return;
    }
    if (!roles.includes(req.admin.role)) {
      res.status(403).json({ error: 'صلاحيات حسابك لا تسمح بهذا الإجراء.' });
      return;
    }
    next();
  };
}

export function requireCustomer(req: CustomerRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول كعميل أولاً.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyCustomerToken(token);
  if (!payload) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.' });
    return;
  }
  req.customer = payload;
  next();
}
