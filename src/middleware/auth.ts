import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export type StaffRole = 'OWNER' | 'MANAGER' | 'RECEPTION' | 'HOUSEKEEPING' | 'CONTENT';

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

const INITIAL_OWNER_EMAIL = 'aqarcodecompany@gmail.com';

async function upsertStaffUser(decoded: DecodedIdToken): Promise<StaffUserRecord> {
  const email = (decoded.email ?? '').toLowerCase();
  const name = typeof decoded.name === 'string' && decoded.name ? decoded.name : email.split('@')[0] || 'Staff';
  const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
  const isFirstUser = existingUsers.length === 0;
  const defaultRole: StaffRole =
    email === INITIAL_OWNER_EMAIL || isFirstUser ? 'OWNER' : 'RECEPTION';

  const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
  if (existing.length > 0) {
    const row = existing[0]!;
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      name: row.name,
      role: row.role as StaffRole,
    };
  }

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email: email || `${decoded.uid}@staff.local`,
      name,
      role: defaultRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email: email || `${decoded.uid}@staff.local`, name },
    })
    .returning();

  const row = inserted[0]!;
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    name: row.name,
    role: row.role as StaffRole,
  };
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
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.staffUser = await upsertStaffUser(decoded);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired authorization token.' } });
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
