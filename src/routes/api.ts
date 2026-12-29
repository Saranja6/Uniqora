import crypto from 'node:crypto';
import express, { type Response } from 'express';
import { and, desc, eq, inArray, ne, or } from 'drizzle-orm';
import { extractText } from 'unpdf';
import { classifyDatabaseError, db } from '../db/index.ts';
import {
  announcements,
  assignmentFiles,
  assignments,
  campusInfo,
  campusLocations,
  chatbotConversations,
  chatbotMessages,
  consultationBookings,
  consultationSlots,
  courses,
  documentQuestions,
  lecturers,
  notifications,
  students,
  timetables,
  uploadedDocuments,
  usageLogs,
  users,
} from '../db/schema.ts';
import { ensureDemoDataSeeded } from '../db/seed.ts';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '../lib/auth-security.ts';
import { getGeminiClient, getLanguageDisplayName } from '../lib/gemini.ts';
import {
  getApprovalError,
  normalizeApprovalStatus,
  requireAuth,
  requireAuthAllowPending,
  requireRole,
  resolveUserFromRequest,
  type AuthRequest,
  type AuthenticatedUser,
} from '../middleware/auth.ts';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  TIMETABLE_DAYS,
  TIMETABLE_SESSION_TYPES,
  calculateHoursRemaining,
  computeHallAvailability,
  detectInputLanguage,
  findConsultationSlotOverlap,
  findTimetableHallOrLecturerConflict,
  isAnnouncementVisibleToUser,
  retrieveRelevantKnowledgeSources,
  validateAnnouncementInput,
  validateAssignmentInput,
  validateEmail,
  validateRegistrationInput,
  validateTimetableInput,
} from '../utils/academicLogic.ts';

function isPgUniqueError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; cause?: { code?: string } };
  return e.code === '23505' || e.cause?.code === '23505';
}

function isPgMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; cause?: { code?: string } };
  return e.code === '42P01' || e.cause?.code === '42P01';
}

const MAX_ASSIGNMENT_FILE_BYTES = 3 * 1024 * 1024; // 3 MB binary (~4 MB base64, safe under Vercel's 4.5 MB limit)

const ALLOWED_EXTENSION_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.rtf': 'application/rtf',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.md': 'text/markdown',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.zip': 'application/zip',
};

function sanitizeUploadFileName(raw: string): string {
  const base = raw
    .split(/[/\\]/)
    .pop() ?? 'attachment';
  const cleaned = base
    .replace(/[\x00-\x1f\x7f"<>:|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return cleaned || 'attachment';
}

function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
}

function decodeBase64Payload(raw: string): { base64: string; bytes: Buffer } | null {
  const trimmed = raw.trim();
  const commaIdx = trimmed.indexOf('base64,');
  const pure = (commaIdx >= 0 ? trimmed.slice(commaIdx + 7) : trimmed).replace(/\s+/g, '');
  if (!pure || !/^[A-Za-z0-9+/]+={0,2}$/.test(pure)) return null;
  const bytes = Buffer.from(pure, 'base64');
  if (bytes.length === 0) return null;
  return { base64: pure, bytes };
}

async function enrichAssignmentsWithFiles<T extends { id: number }>(
  items: T[],
  user: AuthenticatedUser,
) {
  if (items.length === 0) {
    return items.map((item) => ({ ...item, promptFiles: [], submissions: [] }));
  }

  let fileRows: Array<{
    id: number;
    assignmentId: number;
    uploadedByUserId: number;
    uploaderName: string;
    uploaderRole: string;
    kind: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    note: string | null;
    createdAt: Date;
  }> = [];

  try {
    const ids = items.map((i) => i.id);
    fileRows = await db
      .select({
        id: assignmentFiles.id,
        assignmentId: assignmentFiles.assignmentId,
        uploadedByUserId: assignmentFiles.uploadedByUserId,
        uploaderName: assignmentFiles.uploaderName,
        uploaderRole: assignmentFiles.uploaderRole,
        kind: assignmentFiles.kind,
        fileName: assignmentFiles.fileName,
        mimeType: assignmentFiles.mimeType,
        fileSize: assignmentFiles.fileSize,
        note: assignmentFiles.note,
        createdAt: assignmentFiles.createdAt,
      })
      .from(assignmentFiles)
      .where(inArray(assignmentFiles.assignmentId, ids))
      .orderBy(desc(assignmentFiles.createdAt));
  } catch (err) {
    // Gracefully fall back if Supabase hasn't run the new assignment_files SQL yet
    if (isPgMissingTableError(err)) {
      return items.map((item) => ({ ...item, promptFiles: [], submissions: [] }));
    }
    throw err;
  }

  const promptByAssignment = new Map<number, typeof fileRows>();
  const subsByAssignment = new Map<number, typeof fileRows>();

  for (const row of fileRows) {
    if (row.kind === 'prompt') {
      const list = promptByAssignment.get(row.assignmentId) ?? [];
      list.push(row);
      promptByAssignment.set(row.assignmentId, list);
    } else if (
      user.role !== 'student' ||
      row.uploadedByUserId === user.id
    ) {
      const list = subsByAssignment.get(row.assignmentId) ?? [];
      list.push(row);
      subsByAssignment.set(row.assignmentId, list);
    }
  }

  return items.map((item) => ({
    ...item,
    promptFiles: promptByAssignment.get(item.id) ?? [],
    submissions: subsByAssignment.get(item.id) ?? [],
  }));
}

export const apiRouter = express.Router();

function setSessionCookie(res: Response, token: string): void {
  res.cookie('cm_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

async function logUsage(
  userId: number | null,
  module: string,
  action: string,
  language = 'en',
): Promise<void> {
  try {
    await db.insert(usageLogs).values({ userId, module, action, language });
  } catch (err) {
    console.error('Usage log error:', err);
  }
}

async function getExtendedProfile(user: AuthenticatedUser) {
  const [studentRow] = await db
    .select()
    .from(students)
    .where(eq(students.userId, user.id))
    .limit(1);
  const [lecturerRow] = await db
    .select()
    .from(lecturers)
    .where(eq(lecturers.userId, user.id))
    .limit(1);
  return {
    ...user,
    studentProfile: studentRow ?? null,
    lecturerProfile: lecturerRow ?? null,
  };
}

// ---------- AUTH ROUTES ----------

apiRouter.get('/auth/me', async (req, res) => {
  try {
    await ensureDemoDataSeeded();
    const user = await resolveUserFromRequest(req);
    if (!user) {
      res.json({ user: null });
      return;
    }
    const approvalStatus = normalizeApprovalStatus(user.approvalStatus);
    if (user.role !== 'admin' && approvalStatus === 'rejected') {
      const approvalError = getApprovalError(user);
      res.json({
        user: null,
        approvalStatus: 'rejected',
        approvalError,
      });
      return;
    }
    const profile = await getExtendedProfile(user);
    res.json({ user: profile });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Unable to load session.' });
  }
});

apiRouter.post('/auth/register', async (req, res) => {
  try {
    await ensureDemoDataSeeded();
    const {
      fullName = '',
      email = '',
      password = '',
      role = 'student',
      studentNumber = '',
      staffNumber = '',
      title = 'Lecturer',
      officeLocation = '',
      specialization = '',
      department = '',
      faculty = 'Faculty of Computing & Engineering',
      preferredLanguage = 'en',
    } = req.body ?? {};

    const requestedRole = String(role || 'student').trim().toLowerCase();
    if (requestedRole !== 'student' && requestedRole !== 'lecturer') {
      res.status(403).json({
        error: 'Self-registration is available only for student and lecturer accounts.',
      });
      return;
    }

    const cleanIdNumber =
      requestedRole === 'lecturer'
        ? String(staffNumber || studentNumber || '').trim()
        : String(studentNumber || '').trim();

    const validationError = validateRegistrationInput({
      fullName,
      email,
      password,
      role: requestedRole,
      studentNumber: requestedRole === 'student' ? cleanIdNumber : undefined,
      staffNumber: requestedRole === 'lecturer' ? cleanIdNumber : undefined,
      department,
    });
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    if (requestedRole === 'lecturer') {
      const existingLecturer = await db
        .select({ id: lecturers.id })
        .from(lecturers)
        .where(eq(lecturers.staffNumber, cleanIdNumber))
        .limit(1);
      if (existingLecturer.length > 0) {
        res.status(409).json({ error: 'This staff ID number is already registered.' });
        return;
      }
    } else {
      const existingStudent = await db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.studentNumber, cleanIdNumber))
        .limit(1);
      if (existingStudent.length > 0) {
        res.status(409).json({ error: 'This student registration number is already registered.' });
        return;
      }
    }

    const passwordHash = await hashPassword(String(password));
    const uid = `local:${crypto.randomUUID()}`;
    const lang =
      preferredLanguage === 'ta' || preferredLanguage === 'si'
        ? preferredLanguage
        : 'en';
    const cleanDept = String(department).trim();

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        passwordHash,
        fullName: String(fullName).trim(),
        role: requestedRole,
        approvalStatus: 'pending',
        preferredLanguage: lang,
      })
      .returning();

    if (requestedRole === 'lecturer') {
      await db.insert(lecturers).values({
        userId: created.id,
        staffNumber: cleanIdNumber,
        department: cleanDept,
        title: String(title).trim().slice(0, 80) || 'Lecturer',
        officeLocation:
          String(officeLocation).trim().slice(0, 120) || 'Main Faculty Building',
        specialization:
          String(specialization).trim().slice(0, 140) || cleanDept,
      });
      kbContextCache = null;

      await db.insert(notifications).values({
        userId: created.id,
        title: 'Account Pending Admin Approval',
        message: 'Your University of Vavuniya lecturer account request has been submitted. You can sign in once an administrator approves it.',
        type: 'system',
      });
    } else {
      await db.insert(students).values({
        userId: created.id,
        studentNumber: cleanIdNumber,
        department: cleanDept,
        faculty: String(faculty).trim(),
        semester: 'Semester 5',
        gpa: '3.50',
        enrolledCredits: 18,
      });

      await db.insert(notifications).values({
        userId: created.id,
        title: 'Account Pending Admin Approval',
        message: 'Your University of Vavuniya student account request has been submitted. You can sign in once an administrator approves it.',
        type: 'system',
      });
    }

    // Notify all administrators about the new approval request
    const adminRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'));
    if (adminRows.length > 0) {
      await db.insert(notifications).values(
        adminRows.map((admin) => ({
          userId: admin.id,
          title: 'New Account Approval Request',
          message: `${created.fullName} (${requestedRole}, ${cleanIdNumber}) is waiting for approval to sign in.`,
          type: 'system',
        })),
      );
    }

    await logUsage(created.id, 'auth', 'register_pending', lang);

    res.status(201).json({
      pendingApproval: true,
      approvalStatus: 'pending',
      message:
        'Account created! Please sign in now — admin approval will be shown after your first login.',
      user: {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        role: requestedRole,
        approvalStatus: 'pending',
      },
    });
  } catch (error) {
    if (isPgUniqueError(error)) {
      res.status(409).json({ error: 'An account with this email or ID number already exists.' });
      return;
    }
    console.error('POST /api/auth/register error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

apiRouter.post('/auth/login', async (req, res) => {
  try {
    await ensureDemoDataSeeded();
    const { email = '', password = '', expectedRole } = req.body ?? {};
    if (!validateEmail(String(email)) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    const userRow = rows[0];
    const passwordHash = userRow?.passwordHash;
    if (!userRow || !passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await verifyPassword(String(password), passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (
      expectedRole &&
      ['student', 'lecturer', 'admin'].includes(expectedRole) &&
      userRow.role !== expectedRole
    ) {
      res.status(403).json({
        error: `This account is registered as ${userRow.role}. Please sign in via the ${userRow.role} tab.`,
      });
      return;
    }

    const approvalStatus = normalizeApprovalStatus(userRow.approvalStatus);
    if (userRow.role !== 'admin' && approvalStatus === 'rejected') {
      const approvalError = getApprovalError(userRow);
      res.status(403).json({
        error:
          approvalError ??
          'Your account registration was rejected by an administrator.',
        approvalStatus: 'rejected',
      });
      return;
    }

    const role = userRow.role as AuthenticatedUser['role'];
    const token = signSessionToken({
      userId: userRow.id,
      uid: userRow.uid,
      role,
    });
    setSessionCookie(res, token);

    const profile = await getExtendedProfile({
      id: userRow.id,
      uid: userRow.uid,
      email: userRow.email,
      fullName: userRow.fullName,
      role,
      approvalStatus: normalizeApprovalStatus(userRow.approvalStatus),
      rejectionReason: userRow.rejectionReason ?? null,
      preferredLanguage:
        (userRow.preferredLanguage as AuthenticatedUser['preferredLanguage']) ||
        'en',
      avatarUrl: userRow.avatarUrl,
      phone: userRow.phone,
      bio: userRow.bio,
    });

    await logUsage(userRow.id, 'auth', 'login', profile.preferredLanguage);
    res.json({ user: profile, token });
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

apiRouter.post('/auth/firebase-sync', requireAuthAllowPending, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const token = signSessionToken({
      userId: user.id,
      uid: user.uid,
      role: user.role,
    });
    setSessionCookie(res, token);

    const profile = await getExtendedProfile(user);
    await logUsage(
      user.id,
      'auth',
      'firebase_google_login',
      user.preferredLanguage,
    );
    res.json({ user: profile, token });
  } catch (error) {
    console.error('POST /api/auth/firebase-sync error:', error);
    res.status(500).json({ error: 'Failed to synchronize Google account.' });
  }
});

apiRouter.post('/auth/forgot-password', async (req, res) => {
  try {
    await ensureDemoDataSeeded();
    const { email = '' } = req.body ?? {};
    if (!validateEmail(String(email))) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (rows.length === 0) {
      res.json({
        message: 'If that email is registered, a reset verification code has been issued.',
      });
      return;
    }

    const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30);
    await db
      .update(users)
      .set({ resetToken: resetCode, resetExpiresAt: expiresAt })
      .where(eq(users.id, rows[0].id));

    res.json({
      message: 'Verification reset code generated (valid for 30 minutes).',
      previewResetCode: resetCode,
    });
  } catch (error) {
    console.error('POST /api/auth/forgot-password error:', error);
    res.status(500).json({ error: 'Unable to initiate password reset.' });
  }
});

apiRouter.post('/auth/reset-password', async (req, res) => {
  try {
    const { email = '', code = '', newPassword = '' } = req.body ?? {};
    if (!validateEmail(String(email)) || !code || String(newPassword).length < 6) {
      res.status(400).json({
        error: 'Valid email, reset code, and password (min 6 characters) are required.',
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (
      rows.length === 0 ||
      !rows[0].resetToken ||
      rows[0].resetToken !== String(code).trim().toUpperCase() ||
      !rows[0].resetExpiresAt ||
      rows[0].resetExpiresAt.getTime() < Date.now()
    ) {
      res.status(400).json({ error: 'Invalid or expired reset verification code.' });
      return;
    }

    const passwordHash = await hashPassword(String(newPassword));
    await db
      .update(users)
      .set({
        passwordHash,
        resetToken: null,
        resetExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, rows[0].id));

    res.json({ message: 'Password updated successfully. You may now sign in.' });
  } catch (error) {
    console.error('POST /api/auth/reset-password error:', error);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

apiRouter.post('/auth/logout', (_req, res) => {
  res.clearCookie('cm_session', { path: '/' });
  res.json({ ok: true });
});

apiRouter.patch('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const {
      fullName,
      preferredLanguage,
      phone,
      bio,
      department,
      semester,
      officeLocation,
      specialization,
    } = req.body ?? {};

    const lang =
      preferredLanguage === 'ta' || preferredLanguage === 'si' || preferredLanguage === 'en'
        ? preferredLanguage
        : user.preferredLanguage;

    const [updated] = await db
      .update(users)
      .set({
        fullName:
          typeof fullName === 'string' && fullName.trim().length >= 2
            ? fullName.trim()
            : user.fullName,
        preferredLanguage: lang,
        phone: typeof phone === 'string' ? phone.trim() : user.phone,
        bio: typeof bio === 'string' ? bio.trim() : user.bio,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    if (user.role === 'student' && (department || semester)) {
      await db
        .update(students)
        .set({
          ...(department ? { department: String(department).trim() } : {}),
          ...(semester ? { semester: String(semester).trim() } : {}),
        })
        .where(eq(students.userId, user.id));
    }

    if (user.role === 'lecturer' && (department || officeLocation || specialization)) {
      await db
        .update(lecturers)
        .set({
          ...(department ? { department: String(department).trim() } : {}),
          ...(officeLocation ? { officeLocation: String(officeLocation).trim() } : {}),
          ...(specialization ? { specialization: String(specialization).trim() } : {}),
        })
        .where(eq(lecturers.userId, user.id));
    }

    const profile = await getExtendedProfile({
      id: updated.id,
      uid: updated.uid,
      email: updated.email,
      fullName: updated.fullName,
      role: updated.role as AuthenticatedUser['role'],
      approvalStatus: normalizeApprovalStatus(updated.approvalStatus),
      rejectionReason: updated.rejectionReason ?? null,
      preferredLanguage: updated.preferredLanguage as AuthenticatedUser['preferredLanguage'],
      avatarUrl: updated.avatarUrl,
      phone: updated.phone,
      bio: updated.bio,
    });

    res.json({ user: profile });
  } catch (error) {
    console.error('PATCH /api/profile error:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

// ---------- DASHBOARD & NOTIFICATIONS ----------

apiRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const profile = await getExtendedProfile(user);
    const allTimetables = await db.select().from(timetables);
    const allAssignments = await db
      .select()
      .from(assignments)
      .where(
        or(eq(assignments.userId, user.id), eq(assignments.isGlobal, true)),
      )
      .orderBy(assignments.dueDate);
    const allAnnouncements = await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt));
    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(20);
    const allCourses = await db.select().from(courses);
    const allDocs = await db
      .select({
        id: uploadedDocuments.id,
        fileName: uploadedDocuments.fileName,
        createdAt: uploadedDocuments.createdAt,
      })
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.userId, user.id))
      .orderBy(desc(uploadedDocuments.createdAt))
      .limit(5);
    const allBookings = await db
      .select()
      .from(consultationBookings)
      .orderBy(desc(consultationBookings.createdAt));
    const allSlots = await db.select().from(consultationSlots);
    const allLocations = await db.select().from(campusLocations);

    const slotById = new Map(allSlots.map((s) => [s.id, s]));
    const visibleBookings = allBookings.filter((b) =>
      user.role === 'student' ? b.studentUserId === user.id : true,
    );
    const upcomingConsultations = visibleBookings
      .filter((b) => b.status === 'pending' || b.status === 'accepted')
      .slice(0, 4)
      .map((b) => {
        const slot = slotById.get(b.slotId);
        return {
          ...b,
          lecturerName: slot?.lecturerName ?? '',
          slotDate: slot?.slotDate ?? '',
          startTime: slot?.startTime ?? '',
          endTime: slot?.endTime ?? '',
          location: slot?.location ?? '',
          mode: slot?.mode ?? 'In-Person',
        };
      });

    const halls = computeHallAvailability(allLocations, allTimetables);
    const enrichedAssignments = await enrichAssignmentsWithFiles(allAssignments, user);

    res.json({
      user: profile,
      timetables: allTimetables,
      assignments: enrichedAssignments,
      announcements: allAnnouncements.filter((a) =>
        isAnnouncementVisibleToUser(a, user),
      ),
      notifications: userNotifications,
      courses: allCourses,
      recentDocuments: allDocs,
      bookingsCount: visibleBookings.length,
      locationsCount: allLocations.length,
      halls,
      upcomingConsultations,
    });
  } catch (error) {
    console.error('GET /api/dashboard error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Unable to load dashboard data.' });
  }
});

apiRouter.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.currentUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /api/notifications/:id/read error:', error);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

apiRouter.post('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.currentUser!.id));
    res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/notifications/read-all error:', error);
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

// ---------- ASSIGNMENTS ----------

apiRouter.get('/assignments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const rows =
      user.role === 'admin'
        ? await db.select().from(assignments).orderBy(assignments.dueDate)
        : await db
            .select()
            .from(assignments)
            .where(
              or(eq(assignments.userId, user.id), eq(assignments.isGlobal, true)),
            )
            .orderBy(assignments.dueDate);
    const enriched = await enrichAssignmentsWithFiles(rows, user);
    res.json({ assignments: enriched });
  } catch (error) {
    console.error('GET /api/assignments error:', error);
    res.status(500).json({ error: 'Failed to load assignments.' });
  }
});

apiRouter.post(
  '/assignments',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const user = req.currentUser!;
      const {
        title = '',
        courseCode = '',
        description = '',
        dueDate = '',
        estimatedHours = 4,
        reminderEnabled = true,
        isGlobal = true,
      } = req.body ?? {};

      const err = validateAssignmentInput({ title, courseCode, dueDate });
      if (err) {
        res.status(400).json({ error: err });
        return;
      }

      const parsedDate = new Date(dueDate);
      const published = Boolean(isGlobal);
      const [created] = await db
        .insert(assignments)
        .values({
          userId: user.id,
          courseCode: String(courseCode).trim().toUpperCase(),
          title: String(title).trim(),
          description: String(description).trim() || 'Course assignment deliverable.',
          dueDate: parsedDate,
          status: 'pending',
          estimatedHours: Math.max(1, Number(estimatedHours) || 4),
          reminderEnabled: Boolean(reminderEnabled),
          isGlobal: published,
        })
        .returning();

      const hoursAway = calculateHoursRemaining(parsedDate);
      if (reminderEnabled && hoursAway <= 48) {
        const urgencyNote =
          hoursAway < 0
            ? 'is overdue'
            : hoursAway < 24
              ? `is due in ${Math.max(1, Math.round(hoursAway))} hour(s) (Critical)`
              : `is due in ${Math.ceil(hoursAway / 24)} day(s) (High Priority)`;
        await db.insert(notifications).values({
          userId: user.id,
          title: hoursAway < 24 ? 'Critical Assignment Deadline' : 'Assignment Reminder Scheduled',
          message: `${created.courseCode}: ${created.title} ${urgencyNote}.`,
          type: 'assignment',
        });
      }

      if (published) {
        const studentUsers = await db
          .select({ id: users.id, approvalStatus: users.approvalStatus })
          .from(users)
          .where(eq(users.role, 'student'));
        const approvedStudents = studentUsers.filter(
          (s) => normalizeApprovalStatus(s.approvalStatus) === 'approved',
        );
        if (approvedStudents.length > 0) {
          await db.insert(notifications).values(
            approvedStudents.map((s) => ({
              userId: s.id,
              title: `New Assignment: ${created.courseCode}`,
              message: `${user.fullName} published "${created.title}".`,
              type: 'assignment',
            })),
          );
        }
      }

      await logUsage(user.id, 'assignments', 'create', user.preferredLanguage);
      res.status(201).json({ assignment: created });
    } catch (error) {
      console.error('POST /api/assignments error:', error);
      res.status(500).json({ error: 'Failed to create assignment.' });
    }
  },
);

apiRouter.patch('/assignments/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid assignment ID.' });
      return;
    }

    const existing = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, id))
      .limit(1);
    if (existing.length === 0) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }

    const item = existing[0];
    const user = req.currentUser!;
    const {
      status,
      title,
      description,
      courseCode,
      estimatedHours,
      dueDate,
      reminderEnabled,
      isGlobal,
      submissionNote,
    } = req.body ?? {};

    if (user.role === 'student') {
      if (item.userId !== user.id && !item.isGlobal) {
        res.status(403).json({ error: 'Not authorized to access this assignment.' });
        return;
      }
      if (
        title !== undefined ||
        description !== undefined ||
        courseCode !== undefined ||
        dueDate !== undefined ||
        estimatedHours !== undefined ||
        isGlobal !== undefined
      ) {
        res.status(403).json({
          error: 'Students can only submit assignments or toggle reminders.',
        });
        return;
      }

      const [updated] = await db
        .update(assignments)
        .set({
          ...(status === 'completed' || status === 'pending' ? { status } : {}),
          ...(typeof reminderEnabled === 'boolean' ? { reminderEnabled } : {}),
        })
        .where(eq(assignments.id, id))
        .returning();

      if (status === 'completed') {
        const cleanNote =
          typeof submissionNote === 'string'
            ? submissionNote.trim().slice(0, 500)
            : '';
        const noteSuffix = cleanNote ? ` Note: ${cleanNote}` : '';
        if (item.userId !== user.id) {
          await db.insert(notifications).values({
            userId: item.userId,
            title: `Assignment Submitted: ${updated.courseCode}`,
            message: `${user.fullName} submitted "${updated.title}".${noteSuffix}`,
            type: 'assignment',
          });
        } else {
          const lecUsers = await db
            .select({ id: users.id, approvalStatus: users.approvalStatus })
            .from(users)
            .where(eq(users.role, 'lecturer'));
          const approvedLecs = lecUsers.filter(
            (l) => normalizeApprovalStatus(l.approvalStatus) === 'approved',
          );
          if (approvedLecs.length > 0) {
            await db.insert(notifications).values(
              approvedLecs.map((l) => ({
                userId: l.id,
                title: `Assignment Submitted: ${updated.courseCode}`,
                message: `${user.fullName} submitted "${updated.title}".${noteSuffix}`,
                type: 'assignment',
              })),
            );
          }
        }
        await logUsage(user.id, 'assignments', 'submit', user.preferredLanguage);
      }

      res.json({ assignment: updated });
      return;
    }

    if (
      item.userId !== user.id &&
      !item.isGlobal &&
      user.role !== 'admin'
    ) {
      res.status(403).json({ error: 'Not authorized to modify this assignment.' });
      return;
    }

    const nextDueDate =
      dueDate && !Number.isNaN(new Date(dueDate).getTime())
        ? new Date(dueDate)
        : undefined;
    const [updated] = await db
      .update(assignments)
      .set({
        ...(status === 'completed' || status === 'pending' ? { status } : {}),
        ...(typeof title === 'string' && title.trim() ? { title: title.trim() } : {}),
        ...(typeof courseCode === 'string' && courseCode.trim()
          ? { courseCode: courseCode.trim().toUpperCase() }
          : {}),
        ...(typeof description === 'string' ? { description: description.trim() } : {}),
        ...(estimatedHours !== undefined
          ? { estimatedHours: Math.max(1, Number(estimatedHours) || 4) }
          : {}),
        ...(nextDueDate ? { dueDate: nextDueDate } : {}),
        ...(typeof reminderEnabled === 'boolean' ? { reminderEnabled } : {}),
        ...(typeof isGlobal === 'boolean' ? { isGlobal } : {}),
      })
      .where(eq(assignments.id, id))
      .returning();

    if (nextDueDate && updated.status !== 'completed' && updated.reminderEnabled) {
      const hoursAway = calculateHoursRemaining(nextDueDate);
      if (hoursAway <= 48) {
        const urgencyNote =
          hoursAway < 0
            ? 'is now overdue'
            : hoursAway < 24
              ? `is now due in ${Math.max(1, Math.round(hoursAway))} hour(s) (Critical)`
              : `is now due in ${Math.ceil(hoursAway / 24)} day(s) (High Priority)`;
        await db.insert(notifications).values({
          userId: user.id,
          title: 'Assignment Priority Updated',
          message: `${updated.courseCode}: ${updated.title} ${urgencyNote}.`,
          type: 'assignment',
        });
      }
    }

    res.json({ assignment: updated });
  } catch (error) {
    console.error('PATCH /api/assignments/:id error:', error);
    res.status(500).json({ error: 'Failed to update assignment.' });
  }
});

apiRouter.delete(
  '/assignments/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid assignment ID.' });
        return;
      }
      const existing = await db
        .select()
        .from(assignments)
        .where(eq(assignments.id, id))
        .limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Assignment not found.' });
        return;
      }
      if (
        existing[0].userId !== req.currentUser!.id &&
        req.currentUser!.role !== 'admin'
      ) {
        res.status(403).json({ error: 'Only the owner or an administrator can delete this assignment.' });
        return;
      }
      await db.delete(assignments).where(eq(assignments.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/assignments/:id error:', error);
      res.status(500).json({ error: 'Failed to delete assignment.' });
    }
  },
);

apiRouter.post('/assignments/:id/files', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid assignment ID.' });
      return;
    }

    const user = req.currentUser!;
    const [item] = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, id))
      .limit(1);
    if (!item) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }

    if (user.role === 'student' && item.userId !== user.id && !item.isGlobal) {
      res.status(403).json({ error: 'Not authorized to submit to this assignment.' });
      return;
    }

    const { fileName = '', contentBase64 = '', note = '', kind } = req.body ?? {};
    const safeName = sanitizeUploadFileName(String(fileName || ''));
    const ext = getFileExtension(safeName);
    const safeMime = ALLOWED_EXTENSION_MIME[ext];
    if (!safeMime) {
      res.status(400).json({
        error:
          'Unsupported file format. Upload PDF, Word (.doc/.docx), Excel, PowerPoint, images (.png/.jpg/.webp/.gif), TXT, CSV, MD, RTF, ODT, or ZIP.',
      });
      return;
    }

    const decoded = decodeBase64Payload(String(contentBase64 || ''));
    if (!decoded) {
      res.status(400).json({ error: 'Invalid or empty file content.' });
      return;
    }
    if (decoded.bytes.length > MAX_ASSIGNMENT_FILE_BYTES) {
      res.status(413).json({
        error: 'File is too large. Maximum allowed size is 3 MB per file.',
      });
      return;
    }

    const resolvedKind: 'prompt' | 'submission' =
      user.role === 'student'
        ? 'submission'
        : kind === 'submission'
          ? 'submission'
          : 'prompt';
    const cleanNote =
      typeof note === 'string' && note.trim() ? note.trim().slice(0, 500) : null;

    const [saved] = await db
      .insert(assignmentFiles)
      .values({
        assignmentId: item.id,
        uploadedByUserId: user.id,
        uploaderName: user.fullName,
        uploaderRole: user.role,
        kind: resolvedKind,
        fileName: safeName,
        mimeType: safeMime,
        fileSize: decoded.bytes.length,
        contentBase64: decoded.base64,
        note: cleanNote,
      })
      .returning({
        id: assignmentFiles.id,
        assignmentId: assignmentFiles.assignmentId,
        uploadedByUserId: assignmentFiles.uploadedByUserId,
        uploaderName: assignmentFiles.uploaderName,
        uploaderRole: assignmentFiles.uploaderRole,
        kind: assignmentFiles.kind,
        fileName: assignmentFiles.fileName,
        mimeType: assignmentFiles.mimeType,
        fileSize: assignmentFiles.fileSize,
        note: assignmentFiles.note,
        createdAt: assignmentFiles.createdAt,
      });

    if (resolvedKind === 'submission' && user.role === 'student') {
      await db
        .update(assignments)
        .set({ status: 'completed' })
        .where(eq(assignments.id, item.id));

      const noteSuffix = cleanNote ? ` Note: ${cleanNote}` : '';
      if (item.userId !== user.id) {
        await db.insert(notifications).values({
          userId: item.userId,
          title: `Submission Uploaded: ${item.courseCode}`,
          message: `${user.fullName} uploaded "${safeName}" for "${item.title}".${noteSuffix}`,
          type: 'assignment',
        });
      } else {
        const lecUsers = await db
          .select({ id: users.id, approvalStatus: users.approvalStatus })
          .from(users)
          .where(eq(users.role, 'lecturer'));
        const approvedLecs = lecUsers.filter(
          (l) => normalizeApprovalStatus(l.approvalStatus) === 'approved',
        );
        if (approvedLecs.length > 0) {
          await db.insert(notifications).values(
            approvedLecs.map((l) => ({
              userId: l.id,
              title: `Submission Uploaded: ${item.courseCode}`,
              message: `${user.fullName} uploaded "${safeName}" for "${item.title}".${noteSuffix}`,
              type: 'assignment',
            })),
          );
        }
      }
      await logUsage(user.id, 'assignments', 'submit_file', user.preferredLanguage);
    } else {
      await logUsage(user.id, 'assignments', 'attach_prompt', user.preferredLanguage);
    }

    res.status(201).json({ file: saved });
  } catch (error) {
    console.error('POST /api/assignments/:id/files error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Failed to upload assignment file.' });
  }
});

apiRouter.get(
  '/assignments/:id/files/:fileId/download',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const assignmentId = Number(req.params.id);
      const fileId = Number(req.params.fileId);
      if (!Number.isInteger(assignmentId) || !Number.isInteger(fileId)) {
        res.status(400).json({ error: 'Invalid file reference.' });
        return;
      }

      const user = req.currentUser!;
      const [item] = await db
        .select()
        .from(assignments)
        .where(eq(assignments.id, assignmentId))
        .limit(1);
      if (!item) {
        res.status(404).json({ error: 'Assignment not found.' });
        return;
      }

      const [fileRow] = await db
        .select()
        .from(assignmentFiles)
        .where(
          and(
            eq(assignmentFiles.id, fileId),
            eq(assignmentFiles.assignmentId, assignmentId),
          ),
        )
        .limit(1);
      if (!fileRow) {
        res.status(404).json({ error: 'File not found.' });
        return;
      }

      if (user.role === 'student') {
        const canSeePrompt =
          fileRow.kind === 'prompt' && (item.isGlobal || item.userId === user.id);
        const isOwnSubmission =
          fileRow.kind === 'submission' && fileRow.uploadedByUserId === user.id;
        if (!canSeePrompt && !isOwnSubmission) {
          res.status(403).json({ error: 'Not authorized to download this file.' });
          return;
        }
      }

      const safeName = sanitizeUploadFileName(fileRow.fileName).replace(/["\\]/g, '_');
      const safeMime =
        ALLOWED_EXTENSION_MIME[getFileExtension(safeName)] ||
        'application/octet-stream';
      const buffer = Buffer.from(fileRow.contentBase64, 'base64');

      res.setHeader('Content-Type', safeMime);
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (error) {
      console.error('GET /api/assignments/:id/files/:fileId/download error:', error);
      const dbErr = classifyDatabaseError(error);
      if (dbErr) {
        res.status(503).json({ error: dbErr.message, code: dbErr.code });
        return;
      }
      res.status(500).json({ error: 'Failed to download file.' });
    }
  },
);

apiRouter.delete(
  '/assignments/:id/files/:fileId',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const assignmentId = Number(req.params.id);
      const fileId = Number(req.params.fileId);
      if (!Number.isInteger(assignmentId) || !Number.isInteger(fileId)) {
        res.status(400).json({ error: 'Invalid file reference.' });
        return;
      }

      const user = req.currentUser!;
      const [fileRow] = await db
        .select({
          id: assignmentFiles.id,
          uploadedByUserId: assignmentFiles.uploadedByUserId,
          kind: assignmentFiles.kind,
        })
        .from(assignmentFiles)
        .where(
          and(
            eq(assignmentFiles.id, fileId),
            eq(assignmentFiles.assignmentId, assignmentId),
          ),
        )
        .limit(1);
      if (!fileRow) {
        res.status(404).json({ error: 'File not found.' });
        return;
      }

      const canDelete =
        user.role === 'admin' ||
        fileRow.uploadedByUserId === user.id ||
        (user.role === 'lecturer' && fileRow.kind === 'prompt');
      if (!canDelete) {
        res.status(403).json({ error: 'Not authorized to remove this file.' });
        return;
      }

      await db.delete(assignmentFiles).where(eq(assignmentFiles.id, fileId));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/assignments/:id/files/:fileId error:', error);
      res.status(500).json({ error: 'Failed to remove file.' });
    }
  },
);

// ---------- TIMETABLE & COURSES ----------

apiRouter.get('/timetable', requireAuth, async (_req, res) => {
  try {
    const entries = await db.select().from(timetables);
    const courseRows = await db.select().from(courses);
    res.json({ timetables: entries, courses: courseRows });
  } catch (error) {
    console.error('GET /api/timetable error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Failed to fetch timetable.' });
  }
});

apiRouter.post(
  '/timetable',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const {
        courseCode = '',
        courseTitle = '',
        lecturerName = '',
        dayOfWeek = 'Monday',
        startTime = '09:00',
        endTime = '11:00',
        hallCode = 'LH-A1',
        hallName = 'Main Lecture Hall A1',
        sessionType = 'Lecture',
        examDate = null,
        semester = 'Semester 5',
      } = req.body ?? {};

      const cleanDay = (TIMETABLE_DAYS as readonly string[]).includes(
        String(dayOfWeek),
      )
        ? String(dayOfWeek)
        : 'Monday';
      const cleanType = (TIMETABLE_SESSION_TYPES as readonly string[]).includes(
        String(sessionType),
      )
        ? String(sessionType)
        : req.currentUser!.role === 'admin'
          ? 'Exam'
          : 'Lecture';
      if (req.currentUser!.role === 'admin' && cleanType !== 'Exam') {
        res.status(403).json({
          error: 'Administrators may only publish Exam timetable entries.',
        });
        return;
      }
      if (req.currentUser!.role === 'lecturer' && cleanType === 'Exam') {
        res.status(403).json({
          error: 'Only administrators may publish Exam timetable entries.',
        });
        return;
      }
      const cleanExamDate =
        cleanType === 'Exam' && examDate ? String(examDate).trim() : null;

      const validationError = validateTimetableInput({
        courseCode: String(courseCode),
        courseTitle: String(courseTitle),
        lecturerName: String(lecturerName),
        dayOfWeek: cleanDay,
        startTime: String(startTime),
        endTime: String(endTime),
        sessionType: cleanType,
        examDate: cleanExamDate,
      });
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }

      const cleanHallCode = String(hallCode).trim().toUpperCase() || 'LH-A1';
      const existingEntries = await db.select().from(timetables);
      const conflict = findTimetableHallOrLecturerConflict(existingEntries, {
        dayOfWeek: cleanDay,
        startTime: String(startTime).trim(),
        endTime: String(endTime).trim(),
        hallCode: cleanHallCode,
        lecturerName: String(lecturerName).trim(),
        sessionType: cleanType,
        examDate: cleanExamDate,
      });
      if (conflict) {
        const reason =
          conflict.kind === 'hall'
            ? `Lecture hall ${conflict.hallCode} is already booked by ${conflict.conflictingCourseCode} (${conflict.conflictingCourseTitle}) during ${conflict.overlapWindow}.`
            : `Lecturer ${conflict.lecturerName} is already teaching ${conflict.conflictingCourseCode} (${conflict.conflictingCourseTitle}) during ${conflict.overlapWindow}.`;
        res.status(409).json({ error: `Schedule conflict: ${reason}` });
        return;
      }

      const [created] = await db
        .insert(timetables)
        .values({
          courseCode: String(courseCode).trim().toUpperCase(),
          courseTitle: String(courseTitle).trim(),
          lecturerName: String(lecturerName).trim(),
          dayOfWeek: cleanDay,
          startTime: String(startTime).trim(),
          endTime: String(endTime).trim(),
          hallCode: cleanHallCode,
          hallName: String(hallName).trim() || 'Main Lecture Hall A1',
          sessionType: cleanType,
          examDate: cleanExamDate,
          semester: String(semester).trim() || 'Semester 5',
        })
        .returning();

      kbContextCache = null;
      res.status(201).json({ entry: created });
    } catch (error) {
      console.error('POST /api/timetable error:', error);
      res.status(500).json({ error: 'Failed to add timetable entry.' });
    }
  },
);

apiRouter.patch(
  '/timetable/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid timetable ID.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(timetables)
        .where(eq(timetables.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Timetable entry not found.' });
        return;
      }

      const body = req.body ?? {};
      const nextCourseCode =
        body.courseCode !== undefined
          ? String(body.courseCode).trim().toUpperCase()
          : existing.courseCode;
      const nextCourseTitle =
        body.courseTitle !== undefined
          ? String(body.courseTitle).trim()
          : existing.courseTitle;
      const nextLecturerName =
        body.lecturerName !== undefined
          ? String(body.lecturerName).trim()
          : existing.lecturerName;
      const nextDay =
        body.dayOfWeek !== undefined ? String(body.dayOfWeek) : existing.dayOfWeek;
      const nextStartTime =
        body.startTime !== undefined
          ? String(body.startTime).trim()
          : existing.startTime;
      const nextEndTime =
        body.endTime !== undefined ? String(body.endTime).trim() : existing.endTime;
      const nextHallCode =
        body.hallCode !== undefined
          ? String(body.hallCode).trim()
          : existing.hallCode;
      const nextHallName =
        body.hallName !== undefined
          ? String(body.hallName).trim()
          : existing.hallName;
      const nextSessionType =
        body.sessionType !== undefined
          ? String(body.sessionType)
          : existing.sessionType;
      if (
        req.currentUser!.role === 'admin' &&
        (existing.sessionType !== 'Exam' || nextSessionType !== 'Exam')
      ) {
        res.status(403).json({
          error: 'Administrators may only manage Exam timetable entries.',
        });
        return;
      }
      if (
        req.currentUser!.role === 'lecturer' &&
        (existing.sessionType === 'Exam' || nextSessionType === 'Exam')
      ) {
        res.status(403).json({
          error: 'Only administrators may manage Exam timetable entries.',
        });
        return;
      }
      const nextExamDate =
        nextSessionType === 'Exam'
          ? body.examDate !== undefined
            ? body.examDate
              ? String(body.examDate).trim()
              : null
            : existing.examDate
          : null;
      const nextSemester =
        body.semester !== undefined
          ? String(body.semester).trim() || 'Semester 5'
          : existing.semester;

      const validationError = validateTimetableInput({
        courseCode: nextCourseCode,
        courseTitle: nextCourseTitle,
        lecturerName: nextLecturerName,
        dayOfWeek: nextDay,
        startTime: nextStartTime,
        endTime: nextEndTime,
        sessionType: nextSessionType,
        examDate: nextExamDate,
      });
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }

      const cleanNextHallCode = (nextHallCode || 'LH-A1').toUpperCase();
      const allEntries = await db.select().from(timetables);
      const conflict = findTimetableHallOrLecturerConflict(
        allEntries,
        {
          dayOfWeek: nextDay,
          startTime: nextStartTime,
          endTime: nextEndTime,
          hallCode: cleanNextHallCode,
          lecturerName: nextLecturerName,
          sessionType: nextSessionType,
          examDate: nextExamDate,
        },
        id,
      );
      if (conflict) {
        const reason =
          conflict.kind === 'hall'
            ? `Lecture hall ${conflict.hallCode} is already booked by ${conflict.conflictingCourseCode} (${conflict.conflictingCourseTitle}) during ${conflict.overlapWindow}.`
            : `Lecturer ${conflict.lecturerName} is already teaching ${conflict.conflictingCourseCode} (${conflict.conflictingCourseTitle}) during ${conflict.overlapWindow}.`;
        res.status(409).json({ error: `Schedule conflict: ${reason}` });
        return;
      }

      const [updated] = await db
        .update(timetables)
        .set({
          courseCode: nextCourseCode,
          courseTitle: nextCourseTitle,
          lecturerName: nextLecturerName,
          dayOfWeek: nextDay,
          startTime: nextStartTime,
          endTime: nextEndTime,
          hallCode: cleanNextHallCode,
          hallName: nextHallName || 'Main Lecture Hall A1',
          sessionType: nextSessionType,
          examDate: nextExamDate,
          semester: nextSemester,
        })
        .where(eq(timetables.id, id))
        .returning();

      kbContextCache = null;
      res.json({ entry: updated });
    } catch (error) {
      console.error('PATCH /api/timetable/:id error:', error);
      res.status(500).json({ error: 'Failed to update timetable entry.' });
    }
  },
);

apiRouter.delete(
  '/timetable/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid timetable ID.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(timetables)
        .where(eq(timetables.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Timetable entry not found.' });
        return;
      }
      if (req.currentUser!.role === 'admin' && existing.sessionType !== 'Exam') {
        res.status(403).json({
          error: 'Administrators may only delete Exam timetable entries.',
        });
        return;
      }
      if (req.currentUser!.role === 'lecturer' && existing.sessionType === 'Exam') {
        res.status(403).json({
          error: 'Only administrators may delete Exam timetable entries.',
        });
        return;
      }
      await db.delete(timetables).where(eq(timetables.id, id));
      kbContextCache = null;
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/timetable/:id error:', error);
      res.status(500).json({ error: 'Failed to delete timetable entry.' });
    }
  },
);

// ---------- ANNOUNCEMENTS & CAMPUS INFORMATION ----------

apiRouter.get('/announcements', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const rows = await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt));
    res.json({
      announcements: rows.filter((a) => isAnnouncementVisibleToUser(a, user)),
    });
  } catch (error) {
    console.error('GET /api/announcements error:', error);
    res.status(500).json({ error: 'Failed to load announcements.' });
  }
});

apiRouter.post(
  '/announcements',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const user = req.currentUser!;
      const {
        title = '',
        content = '',
        category = 'Academic',
        language = 'en',
        priority = 'normal',
        targetAudience = 'everyone',
        isPinned = false,
      } = req.body ?? {};

      const cleanTitle = String(title).trim();
      const cleanContent = String(content).trim();
      const cleanLanguage = ['en', 'ta', 'si'].includes(String(language))
        ? String(language)
        : 'en';
      const cleanAudience = (ANNOUNCEMENT_AUDIENCES as readonly string[]).includes(
        String(targetAudience),
      )
        ? String(targetAudience)
        : null;
      if (!cleanAudience) {
        res.status(400).json({
          error: 'Publish target must be everyone, student, or lecturer.',
        });
        return;
      }

      const validationError = validateAnnouncementInput({
        title: cleanTitle,
        content: cleanContent,
        language: cleanLanguage,
        targetAudience: cleanAudience,
      });
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }

      const cleanCategory = (ANNOUNCEMENT_CATEGORIES as readonly string[]).includes(
        String(category),
      )
        ? String(category)
        : 'Academic';
      const cleanPriority = priority === 'urgent' ? 'urgent' : 'normal';

      const [created] = await db
        .insert(announcements)
        .values({
          authorId: user.id,
          authorName: user.fullName,
          title: cleanTitle,
          content: cleanContent,
          category: cleanCategory,
          language: cleanLanguage,
          priority: cleanPriority,
          targetAudience: cleanAudience,
          isPinned: Boolean(isPinned),
        })
        .returning();

      // Notify only users matching the chosen target audience (excluding the author)
      const recipientCondition =
        cleanAudience === 'everyone'
          ? ne(users.id, user.id)
          : and(ne(users.id, user.id), eq(users.role, cleanAudience));

      const recipients = await db
        .select({ id: users.id })
        .from(users)
        .where(recipientCondition);

      if (recipients.length > 0) {
        const preview =
          cleanContent.length > 140
            ? `${cleanContent.slice(0, 137)}...`
            : cleanContent;
        await db.insert(notifications).values(
          recipients.map((r) => ({
            userId: r.id,
            title:
              cleanPriority === 'urgent'
                ? `[Urgent] ${cleanTitle}`
                : cleanTitle,
            message: `${user.fullName}: ${preview}`,
            type: 'announcement',
          })),
        );
      }

      kbContextCache = null;
      await logUsage(user.id, 'announcements', 'publish', created.language);
      res.status(201).json({ announcement: created });
    } catch (error) {
      console.error('POST /api/announcements error:', error);
      res.status(500).json({ error: 'Failed to publish announcement.' });
    }
  },
);

apiRouter.patch(
  '/announcements/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid announcement ID.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(announcements)
        .where(eq(announcements.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Announcement not found.' });
        return;
      }

      if (
        req.currentUser!.role !== 'admin' &&
        existing.authorId !== req.currentUser!.id
      ) {
        res.status(403).json({
          error: 'Only the author or admin can edit this announcement.',
        });
        return;
      }

      const body = req.body ?? {};
      const nextTitle =
        body.title !== undefined ? String(body.title).trim() : existing.title;
      const nextContent =
        body.content !== undefined
          ? String(body.content).trim()
          : existing.content;
      const nextLanguage =
        body.language !== undefined
          ? String(body.language)
          : existing.language;

      const nextAudience =
        body.targetAudience !== undefined
          ? String(body.targetAudience)
          : existing.targetAudience;

      const validationError = validateAnnouncementInput({
        title: nextTitle,
        content: nextContent,
        language: nextLanguage,
        targetAudience: nextAudience,
      });
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }

      const nextCategory =
        body.category !== undefined &&
        (ANNOUNCEMENT_CATEGORIES as readonly string[]).includes(
          String(body.category),
        )
          ? String(body.category)
          : existing.category;
      const nextPriority =
        body.priority !== undefined
          ? body.priority === 'urgent'
            ? 'urgent'
            : 'normal'
          : existing.priority;
      const nextPinned =
        body.isPinned !== undefined
          ? Boolean(body.isPinned)
          : existing.isPinned;

      const [updated] = await db
        .update(announcements)
        .set({
          title: nextTitle,
          content: nextContent,
          category: nextCategory,
          language: nextLanguage,
          priority: nextPriority,
          targetAudience: nextAudience,
          isPinned: nextPinned,
        })
        .where(eq(announcements.id, id))
        .returning();

      kbContextCache = null;
      await logUsage(
        req.currentUser!.id,
        'announcements',
        'update',
        updated.language,
      );
      res.json({ announcement: updated });
    } catch (error) {
      console.error('PATCH /api/announcements/:id error:', error);
      res.status(500).json({ error: 'Failed to update announcement.' });
    }
  },
);

apiRouter.delete(
  '/announcements/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid announcement ID.' });
        return;
      }
      const existing = await db
        .select()
        .from(announcements)
        .where(eq(announcements.id, id))
        .limit(1);
      if (existing.length === 0) {
        res.status(404).json({ error: 'Announcement not found.' });
        return;
      }
      if (
        req.currentUser!.role !== 'admin' &&
        existing[0].authorId !== req.currentUser!.id
      ) {
        res.status(403).json({ error: 'Only the author or admin can delete this announcement.' });
        return;
      }
      await db.delete(announcements).where(eq(announcements.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/announcements/:id error:', error);
      res.status(500).json({ error: 'Failed to delete announcement.' });
    }
  },
);

apiRouter.get('/campus-info', requireAuth, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(campusInfo)
      .orderBy(desc(campusInfo.updatedAt));
    res.json({ items: rows });
  } catch (error) {
    console.error('GET /api/campus-info error:', error);
    res.status(500).json({ error: 'Failed to load campus information.' });
  }
});

apiRouter.post(
  '/campus-info',
  requireAuth,
  requireRole('admin'),
  async (req: AuthRequest, res) => {
    try {
      const {
        title = '',
        content = '',
        category = 'Academic',
        language = 'en',
        contactInfo = '',
        locationRef = '',
        isKnowledgeBase = true,
      } = req.body ?? {};
      if (!title.trim() || !content.trim()) {
        res.status(400).json({ error: 'Title and content are required.' });
        return;
      }
      const [created] = await db
        .insert(campusInfo)
        .values({
          title: String(title).trim(),
          content: String(content).trim(),
          category: String(category),
          language: ['en', 'ta', 'si'].includes(language) ? language : 'en',
          contactInfo: contactInfo ? String(contactInfo).trim() : null,
          locationRef: locationRef ? String(locationRef).trim() : null,
          isKnowledgeBase: Boolean(isKnowledgeBase),
        })
        .returning();
      res.status(201).json({ item: created });
    } catch (error) {
      console.error('POST /api/campus-info error:', error);
      res.status(500).json({ error: 'Failed to save campus information.' });
    }
  },
);

apiRouter.patch(
  '/campus-info/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid ID.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(campusInfo)
        .where(eq(campusInfo.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Knowledge base entry not found.' });
        return;
      }
      const { title, content, category, language, contactInfo, locationRef, isKnowledgeBase } =
        req.body ?? {};
      const nextTitle = typeof title === 'string' && title.trim() ? title.trim() : existing.title;
      const nextContent =
        typeof content === 'string' && content.trim() ? content.trim() : existing.content;
      const [updated] = await db
        .update(campusInfo)
        .set({
          title: nextTitle,
          content: nextContent,
          category: typeof category === 'string' && category.trim() ? category.trim() : existing.category,
          language:
            typeof language === 'string' && ['en', 'ta', 'si'].includes(language)
              ? language
              : existing.language,
          contactInfo: contactInfo !== undefined ? (String(contactInfo).trim() || null) : existing.contactInfo,
          locationRef: locationRef !== undefined ? (String(locationRef).trim() || null) : existing.locationRef,
          isKnowledgeBase:
            typeof isKnowledgeBase === 'boolean' ? isKnowledgeBase : existing.isKnowledgeBase,
          updatedAt: new Date(),
        })
        .where(eq(campusInfo.id, id))
        .returning();
      kbContextCache = null;
      res.json({ item: updated });
    } catch (error) {
      console.error('PATCH /api/campus-info/:id error:', error);
      res.status(500).json({ error: 'Failed to update campus info entry.' });
    }
  },
);

apiRouter.delete(
  '/campus-info/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid ID.' });
        return;
      }
      await db.delete(campusInfo).where(eq(campusInfo.id, id));
      kbContextCache = null;
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/campus-info/:id error:', error);
      res.status(500).json({ error: 'Failed to delete campus info entry.' });
    }
  },
);

// ---------- LECTURER CONSULTATION BOOKING ----------

apiRouter.get('/consultations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const allLecturers = await db.select().from(lecturers);
    const allSlots = await db.select().from(consultationSlots).orderBy(consultationSlots.slotDate);
    const allBookings = await db
      .select()
      .from(consultationBookings)
      .orderBy(desc(consultationBookings.createdAt));
    const lecUsers = await db
      .select({ id: users.id, fullName: users.fullName, email: users.email })
      .from(users);

    const userById = Object.fromEntries(lecUsers.map((u) => [u.id, u]));
    const enrichedLecturers = allLecturers.map((l) => ({
      ...l,
      fullName: userById[l.userId]?.fullName ?? l.staffNumber,
      email: userById[l.userId]?.email ?? '',
    }));

    let visibleBookings = allBookings;
    if (user.role === 'student') {
      visibleBookings = allBookings.filter((b) => b.studentUserId === user.id);
    } else if (user.role === 'lecturer') {
      const myLec = allLecturers.find((l) => l.userId === user.id);
      const mySlotIds = new Set(
        allSlots
          .filter((s) => myLec && s.lecturerId === myLec.id)
          .map((s) => s.id),
      );
      visibleBookings = allBookings.filter((b) => mySlotIds.has(b.slotId));
    }

    res.json({
      lecturers: enrichedLecturers,
      slots: allSlots,
      bookings: visibleBookings,
    });
  } catch (error) {
    console.error('GET /api/consultations error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Failed to load consultation schedules.' });
  }
});

apiRouter.post(
  '/consultations/slots',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const user = req.currentUser!;
      const {
        lecturerId,
        slotDate = '',
        startTime = '',
        endTime = '',
        location = '',
        mode = 'In-Person',
      } = req.body ?? {};

      if (!slotDate || !startTime || !endTime || !location.trim()) {
        res.status(400).json({ error: 'Date, start time, end time, and location are required.' });
        return;
      }
      if (!/^\d{2}:\d{2}$/.test(String(startTime)) || !/^\d{2}:\d{2}$/.test(String(endTime))) {
        res.status(400).json({ error: 'Start and end times must use HH:MM format.' });
        return;
      }
      if (String(endTime) <= String(startTime)) {
        res.status(400).json({ error: 'End time must be after start time.' });
        return;
      }

      let targetLec;
      if (user.role === 'lecturer') {
        const rows = await db
          .select()
          .from(lecturers)
          .where(eq(lecturers.userId, user.id))
          .limit(1);
        targetLec = rows[0];
      } else if (lecturerId) {
        const rows = await db
          .select()
          .from(lecturers)
          .where(eq(lecturers.id, Number(lecturerId)))
          .limit(1);
        targetLec = rows[0];
      } else {
        const rows = await db.select().from(lecturers).limit(1);
        targetLec = rows[0];
      }

      if (!targetLec) {
        res.status(404).json({ error: 'Lecturer profile not found.' });
        return;
      }

      const existingSlots = await db
        .select()
        .from(consultationSlots)
        .where(eq(consultationSlots.lecturerId, targetLec.id));
      if (
        findConsultationSlotOverlap(existingSlots, {
          lecturerId: targetLec.id,
          slotDate: String(slotDate),
          startTime: String(startTime),
          endTime: String(endTime),
        })
      ) {
        res.status(409).json({
          error: 'This consultation slot overlaps with an existing slot on the same date.',
        });
        return;
      }

      const [lecUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, targetLec.userId))
        .limit(1);

      const [created] = await db
        .insert(consultationSlots)
        .values({
          lecturerId: targetLec.id,
          lecturerName: lecUser?.fullName ?? targetLec.staffNumber,
          department: targetLec.department,
          slotDate: String(slotDate),
          startTime: String(startTime),
          endTime: String(endTime),
          location: String(location).trim(),
          mode: mode === 'Online' ? 'Online' : 'In-Person',
          isAvailable: true,
        })
        .returning();

      res.status(201).json({ slot: created });
    } catch (error) {
      console.error('POST /api/consultations/slots error:', error);
      res.status(500).json({ error: 'Failed to create consultation slot.' });
    }
  },
);

apiRouter.delete(
  '/consultations/slots/:id',
  requireAuth,
  requireRole('lecturer', 'admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid slot ID.' });
        return;
      }
      const [slot] = await db
        .select()
        .from(consultationSlots)
        .where(eq(consultationSlots.id, id))
        .limit(1);
      if (!slot) {
        res.status(404).json({ error: 'Consultation slot not found.' });
        return;
      }
      if (req.currentUser!.role === 'lecturer') {
        const [lec] = await db
          .select()
          .from(lecturers)
          .where(eq(lecturers.userId, req.currentUser!.id))
          .limit(1);
        if (!lec || slot.lecturerId !== lec.id) {
          res.status(403).json({ error: 'Lecturers may only remove their own consultation slots.' });
          return;
        }
      }
      await db.delete(consultationSlots).where(eq(consultationSlots.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/consultations/slots/:id error:', error);
      res.status(500).json({ error: 'Failed to remove consultation slot.' });
    }
  },
);

apiRouter.post('/consultations/book', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const { slotId, topic = '', notes = '' } = req.body ?? {};
    const parsedSlotId = Number(slotId);
    if (!Number.isInteger(parsedSlotId) || !String(topic).trim()) {
      res.status(400).json({ error: 'A valid slot and consultation topic are required.' });
      return;
    }

    // Atomic reservation inside transaction prevents race-condition double bookings
    const txResult = await db.transaction(async (tx) => {
      const [claimedSlot] = await tx
        .update(consultationSlots)
        .set({ isAvailable: false })
        .where(
          and(
            eq(consultationSlots.id, parsedSlotId),
            eq(consultationSlots.isAvailable, true),
          ),
        )
        .returning();

      if (!claimedSlot) {
        return null;
      }

      const [booking] = await tx
        .insert(consultationBookings)
        .values({
          slotId: claimedSlot.id,
          studentUserId: user.id,
          studentName: user.fullName,
          studentEmail: user.email,
          topic: String(topic).trim().slice(0, 180),
          notes: String(notes).trim().slice(0, 1000),
          status: 'pending',
        })
        .returning();

      return { slot: claimedSlot, booking };
    });

    if (!txResult) {
      res.status(409).json({
        error: 'This consultation slot has already been booked or is no longer available.',
      });
      return;
    }

    const { slot, booking } = txResult;
    const [lec] = await db
      .select()
      .from(lecturers)
      .where(eq(lecturers.id, slot.lecturerId))
      .limit(1);
    if (lec) {
      await db.insert(notifications).values({
        userId: lec.userId,
        title: 'New Consultation Booking Request',
        message: `${user.fullName} requested ${slot.slotDate} (${slot.startTime}) for "${booking.topic}".`,
        type: 'consultation',
      });
    }

    await logUsage(user.id, 'consultations', 'book', user.preferredLanguage);
    res.status(201).json({ booking });
  } catch (error) {
    console.error('POST /api/consultations/book error:', error);
    res.status(500).json({ error: 'Failed to submit booking request.' });
  }
});

apiRouter.patch('/consultations/bookings/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const id = Number(req.params.id);
    const { status, lecturerNote } = req.body ?? {};

    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid booking ID.' });
      return;
    }

    const [booking] = await db
      .select()
      .from(consultationBookings)
      .where(eq(consultationBookings.id, id))
      .limit(1);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }

    const [slot] = await db
      .select()
      .from(consultationSlots)
      .where(eq(consultationSlots.id, booking.slotId))
      .limit(1);

    if (user.role === 'student') {
      if (booking.studentUserId !== user.id || status !== 'cancelled' || booking.status !== 'pending') {
        res.status(403).json({ error: 'Students may only cancel their own pending bookings.' });
        return;
      }
    } else if (!['accepted', 'rejected', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid booking status.' });
      return;
    } else if (user.role === 'lecturer' && slot) {
      const [lec] = await db
        .select()
        .from(lecturers)
        .where(eq(lecturers.userId, user.id))
        .limit(1);
      if (!lec || slot.lecturerId !== lec.id) {
        res.status(403).json({ error: 'Lecturers may only manage bookings for their own consultation slots.' });
        return;
      }
    }

    const [updated] = await db
      .update(consultationBookings)
      .set({
        status,
        ...(typeof lecturerNote === 'string'
          ? { lecturerNote: lecturerNote.trim().slice(0, 500) }
          : {}),
      })
      .where(eq(consultationBookings.id, id))
      .returning();

    if (status === 'rejected' || status === 'cancelled') {
      await db
        .update(consultationSlots)
        .set({ isAvailable: true })
        .where(eq(consultationSlots.id, booking.slotId));
    }

    if (user.role !== 'student') {
      await db.insert(notifications).values({
        userId: booking.studentUserId,
        title: `Consultation ${status === 'accepted' ? 'Accepted' : status === 'rejected' ? 'Rejected' : 'Cancelled'}`,
        message: `Your request for "${booking.topic}" has been marked ${status}.${lecturerNote ? ` Note: ${lecturerNote}` : ''}`,
        type: 'consultation',
      });
    } else if (status === 'cancelled' && slot) {
      const [lec] = await db
        .select()
        .from(lecturers)
        .where(eq(lecturers.id, slot.lecturerId))
        .limit(1);
      if (lec) {
        await db.insert(notifications).values({
          userId: lec.userId,
          title: 'Consultation Request Cancelled',
          message: `${user.fullName} cancelled their pending consultation on ${slot.slotDate} (${slot.startTime}).`,
          type: 'consultation',
        });
      }
    }

    await logUsage(user.id, 'consultations', `booking_${status}`, user.preferredLanguage);
    res.json({ booking: updated });
  } catch (error) {
    console.error('PATCH /api/consultations/bookings/:id error:', error);
    res.status(500).json({ error: 'Failed to update consultation booking.' });
  }
});

// ---------- CAMPUS NAVIGATOR LOCATIONS ----------

apiRouter.get('/locations', requireAuth, async (_req, res) => {
  try {
    const rows = await db.select().from(campusLocations);
    res.json({ locations: rows });
  } catch (error) {
    console.error('GET /api/locations error:', error);
    res.status(500).json({ error: 'Failed to load campus locations.' });
  }
});

apiRouter.get('/halls/availability', requireAuth, async (req, res) => {
  try {
    const day = typeof req.query.day === 'string' ? req.query.day : undefined;
    const time = typeof req.query.time === 'string' ? req.query.time : undefined;
    const locationsRows = await db.select().from(campusLocations);
    const timetableRows = await db.select().from(timetables);
    const halls = computeHallAvailability(
      locationsRows,
      timetableRows,
      new Date(),
      day,
      time,
    );
    res.json({ halls });
  } catch (error) {
    console.error('GET /api/halls/availability error:', error);
    const dbErr = classifyDatabaseError(error);
    if (dbErr) {
      res.status(503).json({ error: dbErr.message, code: dbErr.code });
      return;
    }
    res.status(500).json({ error: 'Failed to calculate lecture hall availability.' });
  }
});

apiRouter.post(
  '/locations',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const {
        name = '',
        code = '',
        category = 'Lecture Hall',
        building = '',
        floor = 'Ground Floor',
        capacity = 60,
        lat = 8.7578,
        lng = 80.3702,
        svgX = 50,
        svgY = 50,
        description = '',
        hours = '08:00 – 16:30',
      } = req.body ?? {};

      if (!String(name).trim() || !String(code).trim() || !String(building).trim()) {
        res.status(400).json({ error: 'Location name, code, and building are required.' });
        return;
      }

      const [created] = await db
        .insert(campusLocations)
        .values({
          name: String(name).trim(),
          code: String(code).trim().toUpperCase(),
          category: String(category),
          building: String(building).trim(),
          floor: String(floor).trim(),
          capacity: Number(capacity) || null,
          lat: Number(lat) || 8.7578,
          lng: Number(lng) || 80.3702,
          svgX: Math.min(92, Math.max(8, Number(svgX) || 50)),
          svgY: Math.min(90, Math.max(10, Number(svgY) || 50)),
          description: String(description).trim() || 'University campus facility.',
          hours: String(hours).trim(),
        })
        .returning();

      kbContextCache = null;
      res.status(201).json({ location: created });
    } catch (error) {
      if (isPgUniqueError(error)) {
        res.status(409).json({ error: 'A campus location or hall with this code already exists.' });
        return;
      }
      console.error('POST /api/locations error:', error);
      res.status(500).json({ error: 'Failed to create campus location.' });
    }
  },
);

apiRouter.patch(
  '/locations/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid location ID.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(campusLocations)
        .where(eq(campusLocations.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Location not found.' });
        return;
      }
      const body = req.body ?? {};
      const [updated] = await db
        .update(campusLocations)
        .set({
          name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
          code: typeof body.code === 'string' && body.code.trim() ? body.code.trim().toUpperCase() : existing.code,
          category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : existing.category,
          building: typeof body.building === 'string' && body.building.trim() ? body.building.trim() : existing.building,
          floor: typeof body.floor === 'string' && body.floor.trim() ? body.floor.trim() : existing.floor,
          capacity: body.capacity !== undefined ? (Number(body.capacity) || null) : existing.capacity,
          description: typeof body.description === 'string' && body.description.trim() ? body.description.trim() : existing.description,
          hours: typeof body.hours === 'string' && body.hours.trim() ? body.hours.trim() : existing.hours,
        })
        .where(eq(campusLocations.id, id))
        .returning();
      kbContextCache = null;
      res.json({ location: updated });
    } catch (error) {
      if (isPgUniqueError(error)) {
        res.status(409).json({ error: 'Another location already uses this code.' });
        return;
      }
      console.error('PATCH /api/locations/:id error:', error);
      res.status(500).json({ error: 'Failed to update campus location.' });
    }
  },
);

apiRouter.delete(
  '/locations/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid location ID.' });
        return;
      }
      await db.delete(campusLocations).where(eq(campusLocations.id, id));
      kbContextCache = null;
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/locations/:id error:', error);
      res.status(500).json({ error: 'Failed to remove campus location.' });
    }
  },
);

// ---------- AI ACADEMIC ASSISTANT (GEMINI INTERACTIONS API) ----------

apiRouter.get('/ai/conversations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const convs = await db
      .select()
      .from(chatbotConversations)
      .where(eq(chatbotConversations.userId, req.currentUser!.id))
      .orderBy(desc(chatbotConversations.updatedAt));

    const msgs =
      convs.length > 0
        ? await db
            .select()
            .from(chatbotMessages)
            .where(eq(chatbotMessages.conversationId, convs[0].id))
            .orderBy(chatbotMessages.createdAt)
        : [];

    res.json({ conversations: convs, activeMessages: msgs });
  } catch (error) {
    console.error('GET /api/ai/conversations error:', error);
    res.status(500).json({ error: 'Failed to load chat conversations.' });
  }
});

apiRouter.get('/ai/conversations/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const [conv] = await db
      .select()
      .from(chatbotConversations)
      .where(
        and(
          eq(chatbotConversations.id, id),
          eq(chatbotConversations.userId, req.currentUser!.id),
        ),
      )
      .limit(1);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const msgs = await db
      .select()
      .from(chatbotMessages)
      .where(eq(chatbotMessages.conversationId, conv.id))
      .orderBy(chatbotMessages.createdAt);
    res.json({ conversation: conv, messages: msgs });
  } catch (error) {
    console.error('GET /api/ai/conversations/:id/messages error:', error);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

apiRouter.delete('/ai/conversations/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    await db
      .delete(chatbotConversations)
      .where(
        and(
          eq(chatbotConversations.id, id),
          eq(chatbotConversations.userId, req.currentUser!.id),
        ),
      );
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/ai/conversations/:id error:', error);
    res.status(500).json({ error: 'Failed to delete conversation.' });
  }
});

// Cached Campus Knowledge Base context (30s TTL) to avoid repeated round-trips per turn
interface KbSnapshot {
  text: string;
  kbItems: Array<{ title: string; content: string; category: string; contactInfo: string | null }>;
  announcements: Array<{ title: string; content: string; category: string }>;
  courses: Array<{ code: string; title: string; department: string }>;
  lecturers: Array<{ fullName: string; department: string; officeLocation: string; specialization: string }>;
  timetables: Array<{ courseCode: string; courseTitle: string; dayOfWeek: string; startTime: string; endTime: string; hallCode: string; sessionType: string }>;
  locations: Array<{ code: string; name: string; category: string; building: string; hours: string }>;
  expiresAt: number;
}
let kbContextCache: KbSnapshot | null = null;

async function getCampusKnowledgeSnapshot(): Promise<KbSnapshot> {
  const now = Date.now();
  if (kbContextCache && kbContextCache.expiresAt > now) {
    return kbContextCache;
  }

  const kbItems = await db
    .select()
    .from(campusInfo)
    .where(eq(campusInfo.isKnowledgeBase, true));
  const recentAnnouncements = await db
    .select()
    .from(announcements)
    .where(eq(announcements.targetAudience, 'everyone'))
    .orderBy(desc(announcements.createdAt))
    .limit(10);
  const courseRows = await db.select().from(courses);
  const locationRows = await db.select().from(campusLocations);
  const timetableRows = await db.select().from(timetables).limit(24);
  const lecRows = await db.select().from(lecturers);
  const allUsers = await db
    .select({ id: users.id, fullName: users.fullName, email: users.email })
    .from(users);

  const userById = new Map(allUsers.map((u) => [u.id, u]));
  const enrichedLecturers = lecRows.map((l) => ({
    fullName: userById.get(l.userId)?.fullName ?? l.staffNumber,
    email: userById.get(l.userId)?.email ?? '',
    title: l.title,
    department: l.department,
    officeLocation: l.officeLocation,
    specialization: l.specialization,
  }));

  const text = [
    '=== OFFICIAL CAMPUS FAQ & KNOWLEDGE BASE ===',
    ...kbItems.map(
      (k) =>
        `[${k.category} · ${k.language.toUpperCase()}] ${k.title}: ${k.content}${
          k.contactInfo ? ` (Contact: ${k.contactInfo})` : ''
        }${k.locationRef ? ` (Location: ${k.locationRef})` : ''}`,
    ),
    '\n=== LECTURERS & ACADEMIC STAFF ===',
    ...enrichedLecturers.map(
      (l) => `${l.fullName} (${l.title}, ${l.department}) — Office: ${l.officeLocation}, Specialization: ${l.specialization}${l.email ? `, Email: ${l.email}` : ''}`,
    ),
    '\n=== RECENT UNIVERSITY ANNOUNCEMENTS ===',
    ...recentAnnouncements.map(
      (a) => `[${a.category} · ${a.priority.toUpperCase()}] ${a.title}: ${a.content}`,
    ),
    '\n=== REGISTERED COURSES ===',
    ...courseRows.map((c) => `${c.code}: ${c.title} (${c.department}, ${c.credits} credits)`),
    '\n=== TIMETABLE & EXAMS ===',
    ...timetableRows.map(
      (t) =>
        `${t.courseCode} ${t.sessionType} · ${t.dayOfWeek} ${t.startTime}-${t.endTime} at ${t.hallName} (${t.hallCode}) by ${t.lecturerName}${
          t.examDate ? ` [Exam Date: ${t.examDate}]` : ''
        }`,
    ),
    '\n=== CAMPUS FACILITIES & HALLS ===',
    ...locationRows.map(
      (l) => `${l.code} ${l.name} (${l.category}, ${l.building} ${l.floor}, Capacity: ${l.capacity ?? 'N/A'}, Hours: ${l.hours})`,
    ),
  ].join('\n');

  kbContextCache = {
    text,
    kbItems,
    announcements: recentAnnouncements,
    courses: courseRows,
    lecturers: enrichedLecturers,
    timetables: timetableRows,
    locations: locationRows,
    expiresAt: now + 30_000,
  };
  return kbContextCache;
}

function buildTutorSystemInstruction(langLabel: string, kbContext: string): string {
  return `You are UNIQORA, a trilingual (Tamil, Sinhala, English) AI Campus Assistant built for University of Vavuniya students (Pampaimadu, Mannar Road, Vavuniya, Sri Lanka — official site: vau.ac.lk).
Respond strictly in ${langLabel}.
Rules:
1. For academic concepts (ICT, Applied Sciences, Business Studies, math, writing, study tips), give clear, concise, well-structured explanations with concrete examples.
2. For ANY University of Vavuniya-specific question (faculties, departments, library contacts, schedules, administration offices, exam rules, policies, fees, halls, announcements), ONLY use facts present in the OFFICIAL CAMPUS KNOWLEDGE BASE provided below.
3. CRITICAL ANTI-HALLUCINATION RULE: If a student asks for official University of Vavuniya details (exact opening hours, exam dates, tuition/hostel fees, medical rules, results) that are NOT present in the provided knowledge base, clearly state that UNIQORA's knowledge base does not currently contain that specific record, and advise them to check vau.ac.lk or contact the relevant office from the knowledge base. Never invent fake deadlines, phone numbers, fees, or university policies.

${kbContext}`;
}

apiRouter.post('/ai/chat/stream', requireAuth, async (req: AuthRequest, res) => {
  let sseStarted = false;
  try {
    const user = req.currentUser!;
    const { conversationId, message = '', language = 'en' } = req.body ?? {};
    const cleanMsg = String(message).trim();
    if (!cleanMsg) {
      res.status(400).json({ error: 'Please enter a question or topic.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI academic assistant service is currently unavailable. Please try again later.',
      });
      return;
    }

    const fallbackLang = ['en', 'ta', 'si'].includes(language) ? language : 'en';
    const langCode = detectInputLanguage(cleanMsg, fallbackLang as 'en' | 'ta' | 'si');
    const langLabel = getLanguageDisplayName(langCode);

    const kbSnapshot = await getCampusKnowledgeSnapshot();
    const foundConv = conversationId
      ? (
          await db
            .select()
            .from(chatbotConversations)
            .where(
              and(
                eq(chatbotConversations.id, Number(conversationId)),
                eq(chatbotConversations.userId, user.id),
              ),
            )
            .limit(1)
        )[0]
      : undefined;
    const kbContext = kbSnapshot.text;
    const matchedSources = retrieveRelevantKnowledgeSources(cleanMsg, kbSnapshot, 4);
    const sourcesLabel =
      matchedSources.length > 0
        ? matchedSources.map((s) => `[${s.type}] ${s.title}`).join(' · ')
        : 'University of Vavuniya FAQ & Gemini Academic Engine';

    let conv = foundConv;
    if (!conv) {
      const title = cleanMsg.length > 48 ? `${cleanMsg.slice(0, 48)}...` : cleanMsg;
      const [created] = await db
        .insert(chatbotConversations)
        .values({
          userId: user.id,
          title,
          language: langCode,
        })
        .returning();
      conv = created;
    }

    // Persist user message + fetch prior history (only if needed) sequentially for pooler safety
    const [savedUserMsg] = await db
      .insert(chatbotMessages)
      .values({
        conversationId: conv.id,
        role: 'user',
        content: cleanMsg,
      })
      .returning();
    const initialPriorMessages = conv.lastInteractionId
      ? null
      : await db
          .select()
          .from(chatbotMessages)
          .where(eq(chatbotMessages.conversationId, conv.id))
          .orderBy(chatbotMessages.createdAt);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    sseStarted = true;

    const sendEvent = (payload: unknown) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent({
      type: 'meta',
      conversation: conv,
      userMessage: savedUserMsg,
    });

    const systemInstruction = buildTutorSystemInstruction(langLabel, kbContext);
    let replyText = '';
    let nextInteractionId: string | null = null;
    let emittedDelta = false;

    const consumeStream = async (usePreviousId: boolean) => {
      let stream;
      if (usePreviousId && conv.lastInteractionId) {
        stream = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: cleanMsg,
          previous_interaction_id: conv.lastInteractionId,
          system_instruction: systemInstruction,
          stream: true,
        });
      } else {
        const prior =
          initialPriorMessages ??
          (await db
            .select()
            .from(chatbotMessages)
            .where(eq(chatbotMessages.conversationId, conv.id))
            .orderBy(chatbotMessages.createdAt));
        const priorWithoutCurrent = prior.filter((m) => m.id !== savedUserMsg.id);
        const historySteps = [
          ...priorWithoutCurrent.map((m) => ({
            type: (m.role === 'user' ? 'user_input' : 'model_output') as
              | 'user_input'
              | 'model_output',
            content: [{ type: 'text' as const, text: m.content }],
          })),
          {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: cleanMsg }],
          },
        ];
        stream = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: historySteps,
          system_instruction: systemInstruction,
          stream: true,
          store: conv.lastInteractionId ? false : true,
        });
      }

      for await (const event of stream) {
        if (
          (event.event_type === 'interaction.created' ||
            event.event_type === 'interaction.completed') &&
          event.interaction?.id
        ) {
          nextInteractionId = event.interaction.id;
        } else if (
          event.event_type === 'step.delta' &&
          event.delta?.type === 'text' &&
          event.delta.text
        ) {
          emittedDelta = true;
          replyText += event.delta.text;
          sendEvent({ type: 'delta', text: event.delta.text });
        }
      }
    };

    try {
      await consumeStream(Boolean(conv.lastInteractionId));
    } catch (streamErr) {
      if (!emittedDelta && conv.lastInteractionId) {
        // Fallback to stateless turn replay if previous_interaction_id expired
        await consumeStream(false);
      } else {
        throw streamErr;
      }
    }

    const finalReply =
      replyText.trim() ||
      'I could not generate a response right now. Please try rephrasing your question.';

    const [savedAssistantMsg] = await Promise.all([
      db
        .insert(chatbotMessages)
        .values({
          conversationId: conv.id,
          role: 'assistant',
          content: finalReply,
          groundedSources: sourcesLabel,
        })
        .returning()
        .then((rows) => rows[0]),
      db
        .update(chatbotConversations)
        .set({
          lastInteractionId: nextInteractionId ?? null,
          language: langCode,
          updatedAt: new Date(),
        })
        .where(eq(chatbotConversations.id, conv.id)),
      logUsage(user.id, 'ai_assistant', 'chat_turn', langCode),
    ]);

    sendEvent({
      type: 'done',
      conversation: { ...conv, language: langCode, lastInteractionId: nextInteractionId },
      userMessage: savedUserMsg,
      assistantMessage: savedAssistantMsg,
      detectedLanguage: langCode,
      sources: matchedSources,
    });
    res.end();
  } catch (error: unknown) {
    console.error('POST /api/ai/chat/stream error:', error);
    const errMsg =
      error instanceof Error ? error.message : 'Gemini AI service error.';
    if (!sseStarted) {
      res.status(502).json({
        error: `Unable to reach Gemini AI service: ${errMsg}`,
      });
    } else {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          error: `Unable to reach Gemini AI service: ${errMsg}`,
        })}\n\n`,
      );
      res.end();
    }
  }
});

apiRouter.post('/ai/chat', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const { conversationId, message = '', language = 'en' } = req.body ?? {};
    const cleanMsg = String(message).trim();
    if (!cleanMsg) {
      res.status(400).json({ error: 'Please enter a question or topic.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI academic assistant service is currently unavailable. Please try again later.',
      });
      return;
    }

    const fallbackLang = ['en', 'ta', 'si'].includes(language) ? language : 'en';
    const langCode = detectInputLanguage(cleanMsg, fallbackLang as 'en' | 'ta' | 'si');
    const langLabel = getLanguageDisplayName(langCode);

    const kbSnapshot = await getCampusKnowledgeSnapshot();
    const kbContext = kbSnapshot.text;
    const matchedSources = retrieveRelevantKnowledgeSources(cleanMsg, kbSnapshot, 4);
    const sourcesLabel =
      matchedSources.length > 0
        ? matchedSources.map((s) => `[${s.type}] ${s.title}`).join(' · ')
        : 'University of Vavuniya FAQ & Gemini Academic Engine';

    let conv;
    if (conversationId) {
      const [found] = await db
        .select()
        .from(chatbotConversations)
        .where(
          and(
            eq(chatbotConversations.id, Number(conversationId)),
            eq(chatbotConversations.userId, user.id),
          ),
        )
        .limit(1);
      conv = found;
    }

    if (!conv) {
      const title = cleanMsg.length > 48 ? `${cleanMsg.slice(0, 48)}...` : cleanMsg;
      const [created] = await db
        .insert(chatbotConversations)
        .values({
          userId: user.id,
          title,
          language: langCode,
        })
        .returning();
      conv = created;
    }

    const systemInstruction = buildTutorSystemInstruction(langLabel, kbContext);

    let interaction;
    try {
      if (conv.lastInteractionId) {
        interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: cleanMsg,
          previous_interaction_id: conv.lastInteractionId,
          system_instruction: systemInstruction,
        });
      } else {
        interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: cleanMsg,
          system_instruction: systemInstruction,
        });
      }
    } catch {
      const priorMessages = await db
        .select()
        .from(chatbotMessages)
        .where(eq(chatbotMessages.conversationId, conv.id))
        .orderBy(chatbotMessages.createdAt);
      const historySteps = [
        ...priorMessages.map((m) => ({
          type: (m.role === 'user' ? 'user_input' : 'model_output') as
            | 'user_input'
            | 'model_output',
          content: [{ type: 'text' as const, text: m.content }],
        })),
        {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: cleanMsg }],
        },
      ];
      interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: historySteps,
        system_instruction: systemInstruction,
        store: false,
      });
    }

    const replyText =
      interaction.output_text?.trim() ||
      'I could not generate a response right now. Please try rephrasing your question.';

    const [savedUserMsg] = await db
      .insert(chatbotMessages)
      .values({
        conversationId: conv.id,
        role: 'user',
        content: cleanMsg,
      })
      .returning();

    const [savedAssistantMsg] = await db
      .insert(chatbotMessages)
      .values({
        conversationId: conv.id,
        role: 'assistant',
        content: replyText,
        groundedSources: sourcesLabel,
      })
      .returning();

    await db
      .update(chatbotConversations)
      .set({
        lastInteractionId: interaction.id ?? null,
        language: langCode,
        updatedAt: new Date(),
      })
      .where(eq(chatbotConversations.id, conv.id));

    await logUsage(user.id, 'ai_assistant', 'chat_turn', langCode);
    res.json({
      conversation: conv,
      userMessage: savedUserMsg,
      assistantMessage: savedAssistantMsg,
      detectedLanguage: langCode,
      sources: matchedSources,
    });
  } catch (error: unknown) {
    console.error('POST /api/ai/chat error:', error);
    const errMsg =
      error instanceof Error ? error.message : 'Gemini AI service error.';
    res.status(502).json({
      error: `Unable to reach Gemini AI service: ${errMsg}`,
    });
  }
});

// ---------- AI DOCUMENT INTELLIGENCE ----------

apiRouter.get('/documents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const docs = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.userId, req.currentUser!.id))
      .orderBy(desc(uploadedDocuments.createdAt));

    const questions = await db
      .select()
      .from(documentQuestions)
      .where(eq(documentQuestions.userId, req.currentUser!.id))
      .orderBy(desc(documentQuestions.createdAt));

    res.json({ documents: docs, analyses: questions });
  } catch (error) {
    console.error('GET /api/documents error:', error);
    res.status(500).json({ error: 'Failed to load uploaded documents.' });
  }
});

apiRouter.post('/documents/upload', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const {
      fileName = 'lecture-notes.pdf',
      mimeType = 'application/pdf',
      base64Data = '',
      plainText = '',
    } = req.body ?? {};

    let extracted = '';
    let byteLength = 0;

    if (plainText && String(plainText).trim().length > 0) {
      extracted = String(plainText).trim();
      byteLength = Buffer.byteLength(extracted, 'utf8');
    } else if (base64Data) {
      const cleanBase64 = String(base64Data).includes(',')
        ? String(base64Data).split(',')[1]
        : String(base64Data);
      const buffer = Buffer.from(cleanBase64, 'base64');
      byteLength = buffer.byteLength;

      if (byteLength > 12 * 1024 * 1024) {
        res.status(400).json({ error: 'File size exceeds the 12 MB upload limit.' });
        return;
      }

      if (
        mimeType === 'application/pdf' ||
        String(fileName).toLowerCase().endsWith('.pdf')
      ) {
        const result = await extractText(new Uint8Array(buffer), {
          mergePages: true,
        });
        extracted =
          typeof result.text === 'string'
            ? result.text.trim()
            : Array.isArray(result.text)
              ? (result.text as string[]).join('\n\n').trim()
              : '';
      } else {
        extracted = buffer.toString('utf8').trim();
      }
    }

    if (!extracted || extracted.length < 10) {
      res.status(400).json({
        error: 'Could not extract readable text from this file. Please upload a text-based PDF or .txt/.md lecture notes.',
      });
      return;
    }

    const [doc] = await db
      .insert(uploadedDocuments)
      .values({
        userId: user.id,
        fileName: String(fileName).slice(0, 180),
        fileSize: byteLength,
        mimeType: String(mimeType),
        extractedText: extracted.slice(0, 120000),
      })
      .returning();

    await logUsage(user.id, 'document_intel', 'upload_extract', user.preferredLanguage);
    res.status(201).json({ document: doc });
  } catch (error: unknown) {
    console.error('POST /api/documents/upload error:', error);
    res.status(500).json({
      error: 'Failed to process and extract text from document.',
    });
  }
});

apiRouter.post('/documents/:id/analyze', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const docId = Number(req.params.id);
    const { actionType = 'summary', language = 'en', prompt = '' } = req.body ?? {};

    if (!Number.isInteger(docId)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }

    const [doc] = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.id, docId),
          eq(uploadedDocuments.userId, user.id),
        ),
      )
      .limit(1);

    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI document analysis service is currently unavailable. Please try again later.',
      });
      return;
    }

    const langCode = ['en', 'ta', 'si'].includes(language) ? language : 'en';
    const langLabel = getLanguageDisplayName(langCode);
    const sourceSlice = doc.extractedText.slice(0, 36000);

    const baseInstruction = `You are an expert university study assistant analyzing a student's uploaded lecture document ("${doc.fileName}").
CRITICAL SOURCE RULE: Use ONLY the uploaded document text below as your primary source. If a question asks for details absent from the document, clearly state that the uploaded document does not cover it.
Write your output in ${langLabel}.

=== UPLOADED DOCUMENT TEXT ===
${sourceSlice}`;

    let responseContent = '';
    let promptLabel = String(prompt).trim();

    if (actionType === 'mcq') {
      promptLabel = promptLabel || 'Generate 5 Multiple-Choice Questions from this document';
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: `Generate 5 university-level multiple-choice questions strictly based on the uploaded document. Include 4 options per question, the zero-based correctIndex, and a concise explanation grounded in the document. Language: ${langLabel}.`,
        system_instruction: baseInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });
      responseContent = interaction.output_text?.trim() || '{"questions":[]}';
    } else if (actionType === 'short_answer') {
      promptLabel = promptLabel || 'Generate 5 Short-Answer Practice Questions';
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: `Generate 5 short-answer examination questions with model answers and key marking points strictly from the uploaded document. Language: ${langLabel}.`,
        system_instruction: baseInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    modelAnswer: { type: 'string' },
                    keyPoints: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['question', 'modelAnswer', 'keyPoints'],
                },
              },
            },
            required: ['items'],
          },
        },
      });
      responseContent = interaction.output_text?.trim() || '{"items":[]}';
    } else {
      let taskPrompt = '';
      if (actionType === 'summary') {
        promptLabel = 'Structured Document Summary';
        taskPrompt = `Provide a clear, structured academic summary of the uploaded document in ${langLabel}: include Core Thesis, Key Concepts (bulleted), Important Formulas/Definitions, and Exam Takeaways.`;
      } else if (actionType === 'explain') {
        promptLabel = promptLabel || 'Explain difficult concepts simply';
        taskPrompt = `Identify the most challenging topics in this document (or focus on: "${promptLabel}") and explain them simply with step-by-step intuition and analogies in ${langLabel}, grounded strictly in the document.`;
      } else if (actionType === 'translate') {
        promptLabel = `Translate key explanations to ${langLabel}`;
        taskPrompt = `Translate and clearly explain the main concepts and key points from this document into natural, academic ${langLabel}, staying faithful to the uploaded text.`;
      } else {
        if (!promptLabel) {
          res.status(400).json({ error: 'Please enter a question about the document.' });
          return;
        }
        taskPrompt = `Answer the student's question based strictly on the uploaded document in ${langLabel}: "${promptLabel}"`;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: taskPrompt,
        system_instruction: baseInstruction,
        store: false,
      });
      responseContent =
        interaction.output_text?.trim() || 'No analysis generated.';
    }

    if (actionType === 'summary') {
      await db
        .update(uploadedDocuments)
        .set({ summary: responseContent })
        .where(eq(uploadedDocuments.id, doc.id));
    }

    const [saved] = await db
      .insert(documentQuestions)
      .values({
        documentId: doc.id,
        userId: user.id,
        actionType: String(actionType),
        language: langCode,
        prompt: promptLabel,
        response: responseContent,
      })
      .returning();

    await logUsage(user.id, 'document_intel', actionType, langCode);
    res.json({ analysis: saved });
  } catch (error: unknown) {
    console.error('POST /api/documents/:id/analyze error:', error);
    const errMsg =
      error instanceof Error ? error.message : 'Document analysis failed.';
    res.status(502).json({ error: `Gemini AI error: ${errMsg}` });
  }
});

apiRouter.post('/documents/:id/analyze/stream', requireAuth, async (req: AuthRequest, res) => {
  let sseStarted = false;
  try {
    const user = req.currentUser!;
    const docId = Number(req.params.id);
    const { actionType = 'summary', language = 'en', prompt = '' } = req.body ?? {};

    if (!Number.isInteger(docId)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }

    const [doc] = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.id, docId),
          eq(uploadedDocuments.userId, user.id),
        ),
      )
      .limit(1);

    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI document analysis service is currently unavailable. Please try again later.',
      });
      return;
    }

    const langCode = ['en', 'ta', 'si'].includes(language) ? language : 'en';
    const langLabel = getLanguageDisplayName(langCode);
    const sourceSlice = doc.extractedText.slice(0, 36000);

    const baseInstruction = `You are an expert university study assistant analyzing a student's uploaded lecture document ("${doc.fileName}").
CRITICAL SOURCE RULE: Use ONLY the uploaded document text below as your primary source. If a question asks for details absent from the document, clearly state that the uploaded document does not cover it.
Write your output in ${langLabel}.

=== UPLOADED DOCUMENT TEXT ===
${sourceSlice}`;

    let promptLabel = String(prompt).trim();
    let taskPrompt = '';
    if (actionType === 'summary') {
      promptLabel = 'Structured Document Summary';
      taskPrompt = `Provide a clear, structured academic summary of the uploaded document in ${langLabel}: include Core Thesis, Key Concepts (bulleted), Important Formulas/Definitions, and Exam Takeaways.`;
    } else if (actionType === 'explain') {
      promptLabel = promptLabel || 'Explain difficult concepts simply';
      taskPrompt = `Identify the most challenging topics in this document (or focus on: "${promptLabel}") and explain them simply with step-by-step intuition and analogies in ${langLabel}, grounded strictly in the document.`;
    } else if (actionType === 'translate') {
      promptLabel = `Translate key explanations to ${langLabel}`;
      taskPrompt = `Translate and clearly explain the main concepts and key points from this document into natural, academic ${langLabel}, staying faithful to the uploaded text.`;
    } else {
      if (!promptLabel) {
        res.status(400).json({ error: 'Please enter a question about the document.' });
        return;
      }
      taskPrompt = `Answer the student's question based strictly on the uploaded document in ${langLabel}: "${promptLabel}"`;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    sseStarted = true;

    const sendEvent = (payload: unknown) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const stream = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: taskPrompt,
      system_instruction: baseInstruction,
      stream: true,
      store: false,
    });

    let responseContent = '';
    for await (const event of stream) {
      if (
        event.event_type === 'step.delta' &&
        event.delta?.type === 'text' &&
        event.delta.text
      ) {
        responseContent += event.delta.text;
        sendEvent({ type: 'delta', text: event.delta.text });
      }
    }

    const finalContent = responseContent.trim() || 'No analysis generated.';

    if (actionType === 'summary') {
      await db
        .update(uploadedDocuments)
        .set({ summary: finalContent })
        .where(eq(uploadedDocuments.id, doc.id));
    }

    const [saved] = await Promise.all([
      db
        .insert(documentQuestions)
        .values({
          documentId: doc.id,
          userId: user.id,
          actionType: String(actionType),
          language: langCode,
          prompt: promptLabel,
          response: finalContent,
        })
        .returning()
        .then((rows) => rows[0]),
      logUsage(user.id, 'document_intel', String(actionType), langCode),
    ]);

    sendEvent({ type: 'done', analysis: saved });
    res.end();
  } catch (error: unknown) {
    console.error('POST /api/documents/:id/analyze/stream error:', error);
    const errMsg =
      error instanceof Error ? error.message : 'Document analysis failed.';
    if (!sseStarted) {
      res.status(502).json({ error: `Gemini AI error: ${errMsg}` });
    } else {
      res.write(
        `data: ${JSON.stringify({ type: 'error', error: `Gemini AI error: ${errMsg}` })}\n\n`,
      );
      res.end();
    }
  }
});

apiRouter.delete('/documents/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }
    await db
      .delete(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.id, id),
          eq(uploadedDocuments.userId, req.currentUser!.id),
        ),
      );
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/documents/:id error:', error);
    res.status(500).json({ error: 'Failed to delete document.' });
  }
});

// ---------- ADMINISTRATOR MANAGEMENT & REPORTS ----------

apiRouter.get(
  '/admin/overview',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    try {
      const allUsers = await db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          role: users.role,
          approvalStatus: users.approvalStatus,
          rejectionReason: users.rejectionReason,
          approvedAt: users.approvedAt,
          preferredLanguage: users.preferredLanguage,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt));
      const allStudents = await db.select().from(students);
      const allLecturers = await db.select().from(lecturers);
      const allAssignments = await db.select().from(assignments);
      const allConsultations = await db.select().from(consultationBookings);
      const allDocs = await db
        .select({ id: uploadedDocuments.id })
        .from(uploadedDocuments);
      const allChats = await db
        .select({ id: chatbotMessages.id })
        .from(chatbotMessages);
      const allLogs = await db
        .select()
        .from(usageLogs)
        .orderBy(desc(usageLogs.createdAt))
        .limit(200);
      const allLocations = await db
        .select({ id: campusLocations.id })
        .from(campusLocations);
      const allKb = await db.select({ id: campusInfo.id }).from(campusInfo);
      const allTimetableRows = await db
        .select({ id: timetables.id })
        .from(timetables);

      const studentByUserId = Object.fromEntries(allStudents.map((s) => [s.userId, s]));
      const lecturerByUserId = Object.fromEntries(allLecturers.map((l) => [l.userId, l]));

      const enrichedUsers = allUsers.map((u) => ({
        ...u,
        approvalStatus: normalizeApprovalStatus(u.approvalStatus),
        student: studentByUserId[u.id] ?? null,
        lecturer: lecturerByUserId[u.id] ?? null,
      }));

      const moduleCounts: Record<string, number> = {};
      const languageCounts: Record<string, number> = { en: 0, ta: 0, si: 0 };
      for (const log of allLogs) {
        moduleCounts[log.module] = (moduleCounts[log.module] ?? 0) + 1;
        languageCounts[log.language] = (languageCounts[log.language] ?? 0) + 1;
      }

      const pendingConsultations = allConsultations.filter((c) => c.status === 'pending').length;
      const acceptedConsultations = allConsultations.filter((c) => c.status === 'accepted').length;
      const overdueAssignments = allAssignments.filter(
        (a) => a.status !== 'completed' && calculateHoursRemaining(a.dueDate) < 0,
      ).length;
      const pendingApprovals = enrichedUsers.filter(
        (u) => u.role !== 'admin' && u.approvalStatus === 'pending',
      ).length;
      const rejectedUsers = enrichedUsers.filter(
        (u) => u.role !== 'admin' && u.approvalStatus === 'rejected',
      ).length;

      res.json({
        users: enrichedUsers,
        stats: {
          totalStudents: allStudents.length,
          totalLecturers: allLecturers.length,
          totalAssignments: allAssignments.length,
          totalConsultations: allConsultations.length,
          totalDocuments: allDocs.length,
          totalAiMessages: allChats.length,
          totalLocations: allLocations.length,
          totalKnowledgeEntries: allKb.length,
          totalTimetableEntries: allTimetableRows.length,
          pendingConsultations,
          acceptedConsultations,
          overdueAssignments,
          pendingApprovals,
          rejectedUsers,
          moduleCounts,
          languageCounts,
        },
        recentLogs: allLogs.slice(0, 30),
      });
    } catch (error) {
      console.error('GET /api/admin/overview error:', error);
      const dbErr = classifyDatabaseError(error);
      if (dbErr) {
        res.status(503).json({ error: dbErr.message, code: dbErr.code });
        return;
      }
      res.status(500).json({ error: 'Failed to load administrative overview.' });
    }
  },
);

apiRouter.post(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const {
        fullName = '',
        email = '',
        password = '',
        role = 'student',
        department = 'Computer Science',
        identifier = '',
        title = 'Lecturer',
        officeLocation = 'Computing Tower',
      } = req.body ?? {};

      if (!fullName.trim() || !validateEmail(String(email)) || String(password).length < 6) {
        res.status(400).json({ error: 'Full name, valid email, and password (min 6 chars) are required.' });
        return;
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);
      if (existing.length > 0) {
        res.status(409).json({ error: 'User with this email already exists.' });
        return;
      }

      const targetRole =
        role === 'lecturer' || role === 'admin' ? role : 'student';
      const passwordHash = await hashPassword(String(password));
      const [created] = await db
        .insert(users)
        .values({
          uid: `local:${crypto.randomUUID()}`,
          email: normalizedEmail,
          passwordHash,
          fullName: String(fullName).trim(),
          role: targetRole,
          approvalStatus: 'approved',
          approvedAt: new Date(),
          preferredLanguage: 'en',
        })
        .returning();

      if (targetRole === 'student') {
        await db.insert(students).values({
          userId: created.id,
          studentNumber:
            identifier.trim() || `STU-${String(created.id).padStart(5, '0')}`,
          department: String(department).trim(),
          faculty: 'Faculty of Computing & Engineering',
          semester: 'Semester 5',
        });
      } else if (targetRole === 'lecturer') {
        await db.insert(lecturers).values({
          userId: created.id,
          staffNumber:
            identifier.trim() || `FAC-${String(created.id).padStart(4, '0')}`,
          department: String(department).trim(),
          title: String(title).trim(),
          officeLocation: String(officeLocation).trim(),
          specialization: String(department).trim(),
        });
      }

      res.status(201).json({
        user: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          role: created.role,
        },
      });
    } catch (error) {
      console.error('POST /api/admin/users error:', error);
      res.status(500).json({ error: 'Failed to create user account.' });
    }
  },
);

apiRouter.patch(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const { fullName, department, identifier } = req.body ?? {};
      const [updated] = await db
        .update(users)
        .set({
          fullName:
            typeof fullName === 'string' && fullName.trim().length >= 2
              ? fullName.trim()
              : existing.fullName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      if (existing.role === 'student' && (department || identifier)) {
        await db
          .update(students)
          .set({
            ...(department ? { department: String(department).trim() } : {}),
            ...(identifier ? { studentNumber: String(identifier).trim() } : {}),
          })
          .where(eq(students.userId, id));
      } else if (existing.role === 'lecturer' && (department || identifier)) {
        await db
          .update(lecturers)
          .set({
            ...(department ? { department: String(department).trim() } : {}),
            ...(identifier ? { staffNumber: String(identifier).trim() } : {}),
          })
          .where(eq(lecturers.userId, id));
      }

      kbContextCache = null;
      res.json({
        user: {
          id: updated.id,
          email: updated.email,
          fullName: updated.fullName,
          role: updated.role,
        },
      });
    } catch (error) {
      if (isPgUniqueError(error)) {
        res.status(409).json({ error: 'That identifier is already assigned to another user.' });
        return;
      }
      console.error('PATCH /api/admin/users/:id error:', error);
      res.status(500).json({ error: 'Failed to update user account.' });
    }
  },
);

apiRouter.patch(
  '/admin/users/:id/approval',
  requireAuth,
  requireRole('admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }

      const rawStatus = String(req.body?.status ?? '').trim().toLowerCase();
      if (
        rawStatus !== 'approved' &&
        rawStatus !== 'rejected' &&
        rawStatus !== 'pending'
      ) {
        res.status(400).json({
          error: 'Approval status must be approved, rejected, or pending.',
        });
        return;
      }

      const cleanReason =
        typeof req.body?.reason === 'string'
          ? req.body.reason.trim().slice(0, 240)
          : '';

      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      if (existing.role === 'admin') {
        res.status(400).json({
          error: 'Administrator accounts cannot be rejected or set to pending.',
        });
        return;
      }

      const [updated] = await db
        .update(users)
        .set({
          approvalStatus: rawStatus,
          rejectionReason:
            rawStatus === 'rejected' ? cleanReason || null : null,
          approvedAt: rawStatus === 'approved' ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      if (rawStatus === 'approved') {
        await db.insert(notifications).values({
          userId: updated.id,
          title: 'Account Approved',
          message:
            'Your UNIQORA account has been accepted by an administrator. You can now sign in and access your workspace.',
          type: 'system',
        });
      } else if (rawStatus === 'rejected') {
        await db.insert(notifications).values({
          userId: updated.id,
          title: 'Account Rejected',
          message: cleanReason
            ? `Your UNIQORA account request was rejected: ${cleanReason}`
            : 'Your UNIQORA account request was rejected by an administrator. Contact the admin office for assistance.',
          type: 'system',
        });
      }

      if (existing.role === 'lecturer') {
        kbContextCache = null;
      }

      await logUsage(
        req.currentUser!.id,
        'admin',
        rawStatus === 'approved'
          ? 'approve_user'
          : rawStatus === 'rejected'
            ? 'reject_user'
            : 'reset_user_approval',
        req.currentUser!.preferredLanguage,
      );

      res.json({
        user: {
          id: updated.id,
          email: updated.email,
          fullName: updated.fullName,
          role: updated.role,
          approvalStatus: normalizeApprovalStatus(updated.approvalStatus),
          rejectionReason: updated.rejectionReason ?? null,
          approvedAt: updated.approvedAt,
        },
      });
    } catch (error) {
      console.error('PATCH /api/admin/users/:id/approval error:', error);
      res.status(500).json({ error: 'Failed to update account approval status.' });
    }
  },
);

apiRouter.delete(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      if (id === req.currentUser!.id) {
        res.status(400).json({ error: 'You cannot delete your own active administrator account.' });
        return;
      }
      await db.delete(users).where(eq(users.id, id));
      kbContextCache = null;
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/users/:id error:', error);
      res.status(500).json({ error: 'Failed to remove user.' });
    }
  },
);

