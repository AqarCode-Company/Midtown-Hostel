import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { getAdminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export type StaffRole = 'OWNER' | 'MANAGER' | 'RECEPTION' | 'HOUSEKEEPING' | 'CONTENT';

export const STAFF_ROLES: StaffRole[] = ['OWNER', 'MANAGER', 'RECEPTION', 'HOUSEKEEPING', 'CONTENT'];

export interface StaffUserRecord {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: StaffRole;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  staffUser?: StaffUserRecord;
}

/**
 * The first staff account. Signing in with this address while the staff table is
 * empty bootstraps the OWNER role; after that it behaves like any other account.
 * Override with INITIAL_OWNER_EMAIL.
 */
const INITIAL_OWNER_EMAIL = (process.env['INITIAL_OWNER_EMAIL'] ?? 'aqarcodecompany@gmail.com')
  .trim()
  .toLowerCase();

/**
 * Optional comma-separated allowlist (STAFF_ALLOWED_EMAILS). Any address listed
 * here may sign in and is provisioned as RECEPTION on first sign-in.
 */
const STAFF_ALLOWED_EMAILS = new Set(
  (process.env['STAFF_ALLOWED_EMAILS'] ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean),
);

function toStaffRecord(row: typeof users.$inferSelect): StaffUserRecord {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    name: row.name,
    role: row.role as StaffRole,
  };
}

/**
 * Resolves a verified Firebase identity to a staff account.
 *
 * Only accounts that already exist in `users`, the bootstrap owner (while no
 * staff exist yet), or an address on STAFF_ALLOWED_EMAILS are admitted. Any other
 * valid Firebase account is rejected: holding a Google account is not staff
 * membership.
 */
async function resolveStaffUser(decoded: DecodedIdToken): Promise<StaffUserRecord | null> {
  const email = (decoded.email ?? '').trim().toLowerCase();

  const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
  if (existing[0]) {
    return toStaffRecord(existing[0]);
  }

  if (!email) {
    return null;
  }

  const staffCount = await db.select({ count: sql<number>`count(*)::int` }).from(users);
  const isBootstrapOwner = email === INITIAL_OWNER_EMAIL && (staffCount[0]?.count ?? 0) === 0;
  const isAllowlisted = STAFF_ALLOWED_EMAILS.has(email);

  if (!isBootstrapOwner && !isAllowlisted) {
    return null;
  }

  const name =
    typeof decoded.name === 'string' && decoded.name ? decoded.name : email.split('@')[0] || 'Staff';

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      name,
      role: isBootstrapOwner ? 'OWNER' : 'RECEPTION',
    })
    .onConflictDoUpdate({ target: users.uid, set: { email, name } })
    .returning();

  return inserted[0] ? toStaffRecord(inserted[0]) : null;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing authorization token.' } });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Empty authorization token.' } });
    return;
  }

  try {
    const adminAuth = await getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(token);
    const staffUser = await resolveStaffUser(decoded);
    if (!staffUser) {
      console.warn(`[auth] Rejected staff access for non-staff identity ${decoded.uid}`);
      res.status(403).json({
        error: {
          code: 'NOT_STAFF',
          message: 'This account is not authorised for the staff console.',
        },
      });
      return;
    }
    req.user = decoded;
    req.staffUser = staffUser;
    next();
    return;
  } catch (error) {
    // Only a bad token is the caller's fault. Anything else (the Admin SDK failing to
    // load, missing or unreadable credentials, a JWKS fetch failure) is our fault and
    // must not be reported as "invalid token": that sends whoever is debugging after
    // the wrong cause. A module-level failure here once made every staff request look
    // like a wrong token for hours.
    const code = (error as { code?: string }).code;
    const tokenProblems = new Set([
      'auth/argument-error',
      'auth/invalid-id-token',
      'auth/id-token-expired',
      'auth/id-token-revoked',
      'auth/invalid-signature',
      'auth/user-not-found',
    ]);
    if (typeof code === 'string' && tokenProblems.has(code)) {
      console.warn('[auth] Rejected an invalid Firebase ID token:', code);
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired authorization token.' } });
      return;
    }
    console.error('[auth] Firebase token verification is unavailable:', error);
    res.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Sign-in verification is temporarily unavailable. Please try again shortly.',
      },
    });
    return;
  }
};

export const requireRole = (allowed: StaffRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.staffUser || !allowed.includes(req.staffUser.role)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient role permissions.' } });
      return;
    }
    next();
  };
};
