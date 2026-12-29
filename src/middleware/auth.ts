import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { notifications, students, users } from '../db/schema.ts';
import { verifySessionToken } from '../lib/auth-security.ts';

export type AccountApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'student' | 'lecturer' | 'admin';
  approvalStatus: AccountApprovalStatus;
  rejectionReason: string | null;
  preferredLanguage: 'en' | 'ta' | 'si';
  avatarUrl: string | null;
  phone: string | null;
  bio: string | null;
}

export function normalizeApprovalStatus(
  status?: string | null,
): AccountApprovalStatus {
  if (status === 'pending' || status === 'rejected') return status;
  return 'approved';
}

export function getApprovalError(user: {
  role: string;
  approvalStatus?: string | null;
  rejectionReason?: string | null;
}): string | null {
  if (user.role === 'admin') return null;
  const status = normalizeApprovalStatus(user.approvalStatus);
  if (status === 'pending') {
    return 'Your account is pending administrator approval. Please wait for an admin to accept your request.';
  }
  if (status === 'rejected') {
    return user.rejectionReason
      ? `Your account was rejected by an administrator: ${user.rejectionReason}`
      : 'Your account registration was rejected by an administrator. You are not allowed to sign in.';
  }
  return null;
}

export interface AuthRequest extends Request {
  currentUser?: AuthenticatedUser;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

async function upsertFirebaseUser(
  uid: string,
  email: string,
  name?: string,
  picture?: string,
): Promise<AuthenticatedUser> {
  const normalizedEmail = email.toLowerCase();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  if (existing.length > 0) {
    const row = existing[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      fullName: row.fullName,
      role: (row.role as AuthenticatedUser['role']) || 'student',
      approvalStatus: normalizeApprovalStatus(row.approvalStatus),
      rejectionReason: row.rejectionReason ?? null,
      preferredLanguage:
        (row.preferredLanguage as AuthenticatedUser['preferredLanguage']) || 'en',
      avatarUrl: row.avatarUrl,
      phone: row.phone,
      bio: row.bio,
    };
  }

  // Also check if email already exists (e.g., seeded account linking)
  const byEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (byEmail.length > 0) {
    const updated = await db
      .update(users)
      .set({
        uid,
        avatarUrl: byEmail[0].avatarUrl ?? picture ?? null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, byEmail[0].id))
      .returning();
    const row = updated[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      fullName: row.fullName,
      role: (row.role as AuthenticatedUser['role']) || 'student',
      approvalStatus: normalizeApprovalStatus(row.approvalStatus),
      rejectionReason: row.rejectionReason ?? null,
      preferredLanguage:
        (row.preferredLanguage as AuthenticatedUser['preferredLanguage']) || 'en',
      avatarUrl: row.avatarUrl,
      phone: row.phone,
      bio: row.bio,
    };
  }

  const assignedRole: AuthenticatedUser['role'] = 'student';
  const displayName =
    name?.trim() || normalizedEmail.split('@')[0] || 'University Member';

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      fullName: displayName,
      role: assignedRole,
      approvalStatus: 'pending',
      preferredLanguage: 'en',
      avatarUrl: picture ?? null,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email: normalizedEmail, updatedAt: new Date() },
    })
    .returning();

  const row = inserted[0];

  if (assignedRole === 'student') {
    await db
      .insert(students)
      .values({
        userId: row.id,
        studentNumber: `STU-${String(row.id).padStart(5, '0')}`,
        department: 'Computer Science',
        faculty: 'Faculty of Computing & Engineering',
        semester: 'Semester 5',
        gpa: '3.68',
        enrolledCredits: 18,
      })
      .onConflictDoNothing();

    const adminRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'));
    if (adminRows.length > 0) {
      await db.insert(notifications).values(
        adminRows.map((admin) => ({
          userId: admin.id,
          title: 'New Account Approval Request',
          message: `${displayName} (student, ${normalizedEmail}) signed in with Google and is waiting for approval.`,
          type: 'system',
        })),
      );
    }
  }

  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    fullName: row.fullName,
    role: (row.role as AuthenticatedUser['role']) || 'student',
    approvalStatus: normalizeApprovalStatus(row.approvalStatus),
    rejectionReason: row.rejectionReason ?? null,
    preferredLanguage:
      (row.preferredLanguage as AuthenticatedUser['preferredLanguage']) || 'en',
    avatarUrl: row.avatarUrl,
    phone: row.phone,
    bio: row.bio,
  };
}

export async function resolveUserFromRequest(
  req: Request,
): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return null;

    // 1. Try local HMAC session token first (fast, zero network)
    const sessionPayload = verifySessionToken(token);
    if (sessionPayload) {
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, sessionPayload.userId))
        .limit(1);
      if (rows.length === 0) return null;
      const row = rows[0];
      return {
        id: row.id,
        uid: row.uid,
        email: row.email,
        fullName: row.fullName,
        role: (row.role as AuthenticatedUser['role']) || 'student',
        approvalStatus: normalizeApprovalStatus(row.approvalStatus),
        rejectionReason: row.rejectionReason ?? null,
        preferredLanguage:
          (row.preferredLanguage as AuthenticatedUser['preferredLanguage']) || 'en',
        avatarUrl: row.avatarUrl,
        phone: row.phone,
        bio: row.bio,
      };
    }

    // 2. Otherwise verify Firebase ID token cryptographically
    let decoded: {
      uid: string;
      email?: string;
      name?: string;
      picture?: string;
    };
    try {
      const { adminAuth } = await import('../lib/firebase-admin.ts');
      decoded = await adminAuth.verifyIdToken(token);
    } catch (err) {
      console.error(
        'Firebase ID token verification failed:',
        err instanceof Error ? err.message : err,
      );
      return null;
    }

    return await upsertFirebaseUser(
      decoded.uid,
      decoded.email ?? `${decoded.uid}@campusmate.edu`,
      decoded.name,
      decoded.picture,
    );
  }

  // 3. Fallback to HttpOnly signed cookie session
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies['cm_session'];
  if (!cookieToken) return null;

  // CSRF check for cookie-authenticated state-changing requests
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (mutatingMethods.includes(req.method.toUpperCase())) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'CampusMate';
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host) as
      | string
      | undefined;
    let originMatches = false;
    if (origin && host) {
      try {
        originMatches = new URL(origin).host === host;
      } catch {
        originMatches = false;
      }
    }
    if (!hasCustomHeader && !originMatches) {
      return null;
    }
  }

  const payload = verifySessionToken(cookieToken);
  if (!payload) return null;

  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId))
    .limit(1);
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    fullName: row.fullName,
    role: (row.role as AuthenticatedUser['role']) || 'student',
    approvalStatus: normalizeApprovalStatus(row.approvalStatus),
    rejectionReason: row.rejectionReason ?? null,
    preferredLanguage:
      (row.preferredLanguage as AuthenticatedUser['preferredLanguage']) || 'en',
    avatarUrl: row.avatarUrl,
    phone: row.phone,
    bio: row.bio,
  };
}

export const requireAuthAllowPending = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (
      user.role !== 'admin' &&
      normalizeApprovalStatus(user.approvalStatus) === 'rejected'
    ) {
      const approvalError = getApprovalError(user);
      res.status(403).json({
        error:
          approvalError ??
          'Your account registration was rejected by an administrator.',
        approvalStatus: 'rejected',
      });
      return;
    }
    req.currentUser = user;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Unable to verify authentication session.' });
  }
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    const approvalError = getApprovalError(user);
    if (approvalError) {
      res.status(403).json({
        error: approvalError,
        approvalStatus: user.approvalStatus,
      });
      return;
    }
    req.currentUser = user;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Unable to verify authentication session.' });
  }
};

export const requireRole = (...roles: Array<'student' | 'lecturer' | 'admin'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.currentUser.role)) {
      res.status(403).json({
        error: `Access restricted. Required role: ${roles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
};
