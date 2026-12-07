import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users, websiteSettings } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

const INITIAL_ADMIN_EMAIL = 'mahmudulhasanrejve@gmail.com';
const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export function signSessionToken(payload: {
  userId: number;
  uid: string;
  email: string;
  role: 'customer' | 'admin';
}): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): {
  userId: number;
  uid: string;
  email: string;
  role: 'customer' | 'admin';
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > Number(parsed.exp)) return null;
    return {
      userId: Number(parsed.userId),
      uid: String(parsed.uid),
      email: String(parsed.email),
      role: parsed.role === 'admin' ? 'admin' : 'customer',
    };
  } catch {
    return null;
  }
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  fullName: string
): Promise<AuthenticatedUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const isInitialAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL.toLowerCase();

  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail));

  if (existingByEmail.length > 0) {
    const found = existingByEmail[0];
    const nextRole = isInitialAdmin ? 'admin' : found.role === 'admin' ? 'admin' : 'customer';
    if (found.uid !== uid || found.role !== nextRole) {
      const [updated] = await db
        .update(users)
        .set({
          uid,
          role: nextRole,
          fullName: found.fullName || fullName || normalizedEmail.split('@')[0],
        })
        .where(eq(users.id, found.id))
        .returning();
      return {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone ?? '',
        role: updated.role === 'admin' ? 'admin' : 'customer',
      };
    }
    return {
      id: found.id,
      uid: found.uid,
      email: found.email,
      fullName: found.fullName,
      phone: found.phone ?? '',
      role: found.role === 'admin' ? 'admin' : 'customer',
    };
  }

  const [created] = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      fullName: fullName || normalizedEmail.split('@')[0],
      phone: '',
      role: isInitialAdmin ? 'admin' : 'customer',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        fullName: fullName || normalizedEmail.split('@')[0],
      },
    })
    .returning();

  return {
    id: created.id,
    uid: created.uid,
    email: created.email,
    fullName: created.fullName,
    phone: created.phone ?? '',
    role: created.role === 'admin' ? 'admin' : 'customer',
  };
}

export async function resolveAuthUser(req: Request): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const customSession = verifySessionToken(token);
  if (customSession) {
    if (customSession.uid === 'admin-passcode') {
      return {
        id: 0,
        uid: 'admin-passcode',
        email: customSession.email,
        fullName: 'ZORAVELLE Administrator',
        phone: '',
        role: 'admin',
      };
    }
    const found = await db.select().from(users).where(eq(users.id, customSession.userId));
    if (found.length === 0) return null;
    const u = found[0];
    return {
      id: u.id,
      uid: u.uid,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone ?? '',
      role: u.role === 'admin' ? 'admin' : 'customer',
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) return null;
    return await getOrCreateFirebaseUser(
      decoded.uid,
      decoded.email,
      decoded.name || decoded.email.split('@')[0]
    );
  } catch {
    return null;
  }
}

export async function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    const user = await resolveAuthUser(req);
    if (user) {
      req.authUser = user;
    }
  } catch {
    // Guest request proceeds without authUser
  }
  next();
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.authUser = user;
  next();
}

export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const user = await resolveAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
  }
  req.authUser = user;
  next();
}

export async function getAdminSetupState(): Promise<{
  envConfigured: boolean;
  bootstrapClaimed: boolean;
  needsSetup: boolean;
}> {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode && envPasscode.length > 0) {
    return {
      envConfigured: true,
      bootstrapClaimed: true,
      needsSetup: false,
    };
  }
  const rows = await db
    .select()
    .from(websiteSettings)
    .where(eq(websiteSettings.key, 'adminBootstrapHash'));
  const hasHash = rows.length > 0 && Boolean(rows[0].value);
  return {
    envConfigured: false,
    bootstrapClaimed: hasHash,
    needsSetup: !hasHash,
  };
}

export async function verifyAdminPasscode(passcode: string): Promise<boolean> {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode && envPasscode.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const rows = await db
    .select()
    .from(websiteSettings)
    .where(eq(websiteSettings.key, 'adminBootstrapHash'));
  if (rows.length === 0 || !rows[0].value) return false;
  return verifyPassword(passcode, rows[0].value);
}
