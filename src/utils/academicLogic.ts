export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type AppLanguage = 'en' | 'ta' | 'si';
export type UserRole = 'student' | 'lecturer' | 'admin';

export interface AssignmentLike {
  id: number;
  title: string;
  courseCode: string;
  dueDate: string | Date;
  status: string;
  estimatedHours?: number;
}

export interface CampusInfoLike {
  id: number;
  title: string;
  content: string;
  category: string;
  language: string;
  contactInfo?: string | null;
  locationRef?: string | null;
}

/**
 * Calculates calendar days remaining until dueDate relative to reference `now`.
 * Negative values mean overdue.
 */
export function calculateDaysRemaining(
  dueDate: string | Date,
  now: Date = new Date(),
): number {
  const target = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  if (Number.isNaN(target.getTime())) {
    return 0;
  }
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfDue = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  ).getTime();
  return Math.round((startOfDue - startOfToday) / (1000 * 60 * 60 * 24));
}

/**
 * Calculates exact hours remaining until dueDate relative to reference `now`.
 * Negative values mean overdue.
 */
export function calculateHoursRemaining(
  dueDate: string | Date,
  now: Date = new Date(),
): number {
  const target = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  if (Number.isNaN(target.getTime())) {
    return 0;
  }
  return Math.round(((target.getTime() - now.getTime()) / (1000 * 60 * 60)) * 10) / 10;
}

/**
 * Automatically assigns priority based on completion status and deadline proximity:
 * - Completed assignments always return 'Low'
 * - Overdue or < 24 hours remaining -> 'Critical'
 * - 1–2 days remaining (<= 2 calendar days / <= 60h) -> 'High'
 * - 3–5 days remaining -> 'Medium'
 * - > 5 days remaining -> 'Low'
 */
export function computeAssignmentPriority(
  dueDate: string | Date,
  status: string,
  now: Date = new Date(),
): PriorityLevel {
  if (status === 'completed') {
    return 'Low';
  }
  const target = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  if (Number.isNaN(target.getTime())) {
    return 'Low';
  }
  const hours = calculateHoursRemaining(target, now);
  if (hours < 24) return 'Critical';
  const days = calculateDaysRemaining(target, now);
  if (days <= 2) return 'High';
  if (days <= 5) return 'Medium';
  return 'Low';
}

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

/**
 * Sorts assignments so pending urgent tasks appear first, completed tasks last.
 */
export function sortAssignmentsByUrgency<T extends AssignmentLike>(
  items: T[],
  now: Date = new Date(),
): Array<
  T & {
    daysRemaining: number;
    hoursRemaining: number;
    priority: PriorityLevel;
    isUrgent: boolean;
    isOverdue: boolean;
  }
> {
  return items
    .map((item) => {
      const daysRemaining = calculateDaysRemaining(item.dueDate, now);
      const hoursRemaining = calculateHoursRemaining(item.dueDate, now);
      const priority = computeAssignmentPriority(item.dueDate, item.status, now);
      const isOverdue = item.status !== 'completed' && hoursRemaining < 0;
      const isUrgent =
        item.status !== 'completed' &&
        (priority === 'Critical' || priority === 'High');
      return {
        ...item,
        daysRemaining,
        hoursRemaining,
        priority,
        isUrgent,
        isOverdue,
      };
    })
    .sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      const weightDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (weightDiff !== 0) return weightDiff;
      return a.hoursRemaining - b.hoursRemaining;
    });
}

export function calculateAssignmentStats(
  items: AssignmentLike[],
  now: Date = new Date(),
) {
  const enriched = sortAssignmentsByUrgency(items, now);
  const total = enriched.length;
  const completed = enriched.filter((a) => a.status === 'completed').length;
  const pending = total - completed;
  const critical = enriched.filter(
    (a) => a.status !== 'completed' && a.priority === 'Critical',
  ).length;
  const high = enriched.filter(
    (a) => a.status !== 'completed' && a.priority === 'High',
  ).length;
  const overdue = enriched.filter(
    (a) => a.status !== 'completed' && a.daysRemaining < 0,
  ).length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  const byPriority: Record<PriorityLevel, number> = {
    Critical: enriched.filter((a) => a.status !== 'completed' && a.priority === 'Critical').length,
    High: enriched.filter((a) => a.status !== 'completed' && a.priority === 'High').length,
    Medium: enriched.filter((a) => a.status !== 'completed' && a.priority === 'Medium').length,
    Low: enriched.filter((a) => a.status !== 'completed' && a.priority === 'Low').length,
  };

  return {
    total,
    completed,
    pending,
    critical,
    high,
    overdue,
    completionRate,
    byPriority,
  };
}

export function filterCampusInfo<T extends CampusInfoLike>(
  items: T[],
  query: string,
  category: string,
  language: string,
): T[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCategory =
      !category || category === 'All' || item.category === category;
    const matchesLanguage =
      !language || language === 'all' || item.language === language;
    const matchesQuery =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.content.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      (item.contactInfo && item.contactInfo.toLowerCase().includes(normalizedQuery)) ||
      (item.locationRef && item.locationRef.toLowerCase().includes(normalizedQuery));
    return matchesCategory && matchesLanguage && matchesQuery;
  });
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  password: string;
  studentNumber?: string;
  staffNumber?: string;
  role?: 'student' | 'lecturer';
  department: string;
}): string | null {
  if (!input.fullName || input.fullName.trim().length < 2) {
    return 'Full name must be at least 2 characters.';
  }
  if (!validateEmail(input.email)) {
    return 'Please enter a valid university email address.';
  }
  if (!input.password || input.password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  if (input.role === 'lecturer') {
    const idValue = (input.staffNumber ?? input.studentNumber ?? '').trim();
    if (idValue.length < 3) {
      return 'Staff ID number is required.';
    }
  } else if (!input.studentNumber || input.studentNumber.trim().length < 3) {
    return 'Student registration number is required.';
  }
  if (!input.department || input.department.trim().length < 2) {
    return 'Department is required.';
  }
  return null;
}

export function validateAssignmentInput(input: {
  title: string;
  courseCode: string;
  dueDate: string;
}): string | null {
  if (!input.title || input.title.trim().length < 2) {
    return 'Assignment title must be at least 2 characters.';
  }
  if (!input.courseCode || input.courseCode.trim().length < 2) {
    return 'Course code is required.';
  }
  if (!input.dueDate || Number.isNaN(new Date(input.dueDate).getTime())) {
    return 'A valid due date is required.';
  }
  return null;
}

export const ANNOUNCEMENT_CATEGORIES = [
  'Academic',
  'Examination',
  'Department',
  'Announcement',
  'Events',
  'Student Services',
] as const;

export const ANNOUNCEMENT_AUDIENCES = ['everyone', 'student', 'lecturer'] as const;
export type AnnouncementAudience = (typeof ANNOUNCEMENT_AUDIENCES)[number];

export interface AnnouncementLike {
  id: number;
  isPinned: boolean;
  priority: string;
  targetAudience?: string;
  authorId?: number | null;
  createdAt: string | Date;
}

/**
 * Determines whether a user can view an announcement based on its targetAudience.
 * - Admin sees all announcements.
 * - Authors always see announcements they published.
 * - Everyone else sees 'everyone' or notices targeting their role.
 */
export function isAnnouncementVisibleToUser(
  announcement: { targetAudience?: string | null; authorId?: number | null },
  user: { id: number; role: string },
): boolean {
  if (user.role === 'admin') return true;
  if (announcement.authorId != null && announcement.authorId === user.id) return true;
  const audience = announcement.targetAudience || 'everyone';
  if (audience === 'everyone') return true;
  return audience === user.role;
}

/**
 * Sorts announcements with pinned items first, then newest createdAt first.
 */
export function sortAnnouncementsByPinned<T extends AnnouncementLike>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    const tA = new Date(a.createdAt).getTime();
    const tB = new Date(b.createdAt).getTime();
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });
}

/**
 * Validates announcement creation or update payloads.
 */
export function validateAnnouncementInput(input: {
  title: string;
  content: string;
  category?: string;
  language?: string;
  targetAudience?: string;
}): string | null {
  const title = (input.title ?? '').trim();
  const content = (input.content ?? '').trim();
  if (title.length < 2) {
    return 'Announcement headline must be at least 2 characters.';
  }
  if (title.length > 160) {
    return 'Announcement headline must be 160 characters or fewer.';
  }
  if (content.length < 3) {
    return 'Announcement content must be at least 3 characters.';
  }
  if (content.length > 2000) {
    return 'Announcement content must be 2000 characters or fewer.';
  }
  if (input.language && !['en', 'ta', 'si'].includes(input.language)) {
    return 'Language must be English (en), Tamil (ta), or Sinhala (si).';
  }
  if (
    input.targetAudience &&
    !(ANNOUNCEMENT_AUDIENCES as readonly string[]).includes(input.targetAudience)
  ) {
    return 'Publish target must be everyone, student, or lecturer.';
  }
  return null;
}

export const TIMETABLE_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
] as const;

export const TIMETABLE_SESSION_TYPES = [
  'Lecture',
  'Lab',
  'Tutorial',
  'Exam',
] as const;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Validates timetable entry payloads including chronological time range.
 */
export function validateTimetableInput(input: {
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  dayOfWeek?: string;
  startTime: string;
  endTime: string;
  sessionType?: string;
  examDate?: string | null;
}): string | null {
  if (!input.courseCode || input.courseCode.trim().length < 2) {
    return 'Course code is required.';
  }
  if (!input.courseTitle || input.courseTitle.trim().length < 2) {
    return 'Course or exam title is required.';
  }
  if (!input.lecturerName || input.lecturerName.trim().length < 2) {
    return 'Lecturer name is required.';
  }
  if (
    input.dayOfWeek &&
    !(TIMETABLE_DAYS as readonly string[]).includes(input.dayOfWeek)
  ) {
    return 'Day of week must be Monday through Friday.';
  }
  if (!TIME_PATTERN.test(input.startTime) || !TIME_PATTERN.test(input.endTime)) {
    return 'Start and end times must use HH:MM format.';
  }
  if (input.endTime <= input.startTime) {
    return 'End time must be after start time.';
  }
  if (
    input.sessionType &&
    !(TIMETABLE_SESSION_TYPES as readonly string[]).includes(input.sessionType)
  ) {
    return 'Session type must be Lecture, Lab, Tutorial, or Exam.';
  }
  if (
    input.sessionType === 'Exam' &&
    input.examDate &&
    Number.isNaN(new Date(input.examDate).getTime())
  ) {
    return 'Exam date must be a valid date.';
  }
  return null;
}

/**
 * Sorts timetable sessions chronologically by startTime (and examDate when present).
 */
export function sortTimetableByTime<
  T extends { startTime: string; examDate?: string | null },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.examDate && b.examDate && a.examDate !== b.examDate) {
      return a.examDate.localeCompare(b.examDate);
    }
    return a.startTime.localeCompare(b.startTime);
  });
}

/**
 * Maps a course code deterministically to a palette tone index (0..4)
 * for consistent visual color-coding across timetable and course cards.
 */
export function getCourseColorTone(courseCode: string): number {
  const clean = (courseCode || '').trim().toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 100000;
  }
  return hash % 5;
}

export function getTimetableSessionHours(
  entries: Array<{ startTime: string; endTime: string; sessionType: string }>,
): { total: number; lecture: number; lab: number; tutorial: number } {
  const totals = { total: 0, lecture: 0, lab: 0, tutorial: 0 };
  for (const item of entries) {
    if (item.sessionType === 'Exam') continue;
    const diff = Math.max(0, toMinutes(item.endTime) - toMinutes(item.startTime)) / 60;
    totals.total += diff;
    if (item.sessionType === 'Lecture') totals.lecture += diff;
    else if (item.sessionType === 'Lab') totals.lab += diff;
    else if (item.sessionType === 'Tutorial') totals.tutorial += diff;
  }
  return {
    total: Math.round(totals.total * 10) / 10,
    lecture: Math.round(totals.lecture * 10) / 10,
    lab: Math.round(totals.lab * 10) / 10,
    tutorial: Math.round(totals.tutorial * 10) / 10,
  };
}

export interface TimetableConflictPair {
  dayOfWeek: string;
  firstId: number;
  secondId: number;
  firstCode: string;
  secondCode: string;
  overlapWindow: string;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/**
 * Detects overlapping regular (non-Exam) sessions on the same day.
 */
export function detectTimetableConflicts(
  entries: Array<{
    id: number;
    courseCode: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    sessionType: string;
  }>,
): TimetableConflictPair[] {
  const regular = entries.filter((e) => e.sessionType !== 'Exam');
  const conflicts: TimetableConflictPair[] = [];

  for (let i = 0; i < regular.length; i += 1) {
    for (let j = i + 1; j < regular.length; j += 1) {
      const a = regular[i];
      const b = regular[j];
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      const startA = toMinutes(a.startTime);
      const endA = toMinutes(a.endTime);
      const startB = toMinutes(b.startTime);
      const endB = toMinutes(b.endTime);
      if (startA < endB && startB < endA) {
        const overlapStart = Math.max(startA, startB);
        const overlapEnd = Math.min(endA, endB);
        const fmt = (mins: number) =>
          `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
        conflicts.push({
          dayOfWeek: a.dayOfWeek,
          firstId: a.id,
          secondId: b.id,
          firstCode: a.courseCode,
          secondCode: b.courseCode,
          overlapWindow: `${fmt(overlapStart)}–${fmt(overlapEnd)}`,
        });
      }
    }
  }
  return conflicts;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const ICS_DAY_MAP: Record<string, string> = {
  Monday: 'MO',
  Tuesday: 'TU',
  Wednesday: 'WE',
  Thursday: 'TH',
  Friday: 'FR',
};

const JS_DAY_MAP: Record<string, number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
};

function formatIcsDateTime(date: Date, time: string): string {
  const [hh, mm] = time.split(':').map((p) => p.padStart(2, '0'));
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

/**
 * Generates an RFC 5545 iCalendar (.ics) file string for timetable & exam entries.
 */
export function buildTimetableIcs(
  entries: Array<{
    id: number;
    courseCode: string;
    courseTitle: string;
    lecturerName: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    hallCode: string;
    hallName: string;
    sessionType: string;
    examDate?: string | null;
  }>,
  referenceDate: Date = new Date(),
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UNIQORA//University of Vavuniya Timetable//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:UNIQORA University of Vavuniya Timetable',
  ];

  const stamp = `${referenceDate.getUTCFullYear()}${String(
    referenceDate.getUTCMonth() + 1,
  ).padStart(2, '0')}${String(referenceDate.getUTCDate()).padStart(2, '0')}T000000Z`;

  for (const item of entries) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:uniqora-${item.id}-${item.courseCode}@vau.ac.lk`);
    lines.push(`DTSTAMP:${stamp}`);

    if (item.sessionType === 'Exam' && item.examDate) {
      const parsed = new Date(`${item.examDate}T00:00:00`);
      const examDay = Number.isNaN(parsed.getTime()) ? referenceDate : parsed;
      lines.push(`DTSTART:${formatIcsDateTime(examDay, item.startTime)}`);
      lines.push(`DTEND:${formatIcsDateTime(examDay, item.endTime)}`);
    } else {
      const targetDow = JS_DAY_MAP[item.dayOfWeek] ?? 1;
      const start = new Date(referenceDate);
      const diff = (targetDow - start.getDay() + 7) % 7;
      start.setDate(start.getDate() + diff);
      lines.push(`DTSTART:${formatIcsDateTime(start, item.startTime)}`);
      lines.push(`DTEND:${formatIcsDateTime(start, item.endTime)}`);
      const rruleDay = ICS_DAY_MAP[item.dayOfWeek] ?? 'MO';
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${rruleDay};COUNT=15`);
    }

    lines.push(
      `SUMMARY:${escapeIcsText(`${item.courseCode} ${item.courseTitle} (${item.sessionType})`)}`,
    );
    lines.push(
      `LOCATION:${escapeIcsText(`${item.hallName} (${item.hallCode}), University of Vavuniya`)}`,
    );
    lines.push(
      `DESCRIPTION:${escapeIcsText(`Lecturer: ${item.lecturerName} | Session: ${item.sessionType}`)}`,
    );
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Calculates straight-line walking distance (meters) and estimated walking time (minutes)
 * between two campus coordinates using Haversine formula.
 */
export function calculateCampusWalkingEstimate(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): { distanceMeters: number; walkingMinutes: number } {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightMeters = R * c;
  // Walking paths on campus average ~1.25x straight-line distance at ~80 m/min
  const distanceMeters = Math.max(20, Math.round(straightMeters * 1.25));
  const walkingMinutes = Math.max(1, Math.ceil(distanceMeters / 80));
  return { distanceMeters, walkingMinutes };
}

/**
 * Incrementally parses Server-Sent Events (`data: ...\n\n`) from a text buffer,
 * returning parsed JSON events plus any trailing incomplete frame remainder.
 */
export function parseSseFrames<T = Record<string, unknown>>(
  buffer: string,
): { events: T[]; remainder: string } {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events: T[] = [];

  for (const block of blocks) {
    const dataLines = block
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());
    if (dataLines.length === 0) continue;
    const rawJson = dataLines.join('\n').trim();
    if (!rawJson || rawJson === '[DONE]') continue;
    try {
      events.push(JSON.parse(rawJson) as T);
    } catch {
      // Ignore malformed/keepalive comment frames
    }
  }

  return { events, remainder };
}

// ---------- MODULE 1: SMART LECTURE HALL AVAILABILITY & CLASH GUARD ----------

export interface HallTimetableLike {
  id: number;
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  hallCode: string;
  hallName: string;
  sessionType: string;
  examDate?: string | null;
}

export interface HallLocationLike {
  id: number;
  name: string;
  code: string;
  category: string;
  building: string;
  floor: string;
  capacity?: number | null;
}

export interface HallAvailabilityInfo {
  hallCode: string;
  hallName: string;
  building: string;
  floor: string;
  category: string;
  capacity: number | null;
  checkedDay: string;
  checkedTime: string;
  isWeekendFallback: boolean;
  status: 'available' | 'occupied';
  currentSession: {
    courseCode: string;
    courseTitle: string;
    lecturerName: string;
    startTime: string;
    endTime: string;
    sessionType: string;
  } | null;
  nextAvailableTime: string;
  nextSessionStart: string | null;
  sessionsCountToday: number;
  utilizationPct: number;
}

function formatMinutesHHMM(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(
    clamped % 60,
  ).padStart(2, '0')}`;
}

export function computeHallAvailability(
  locations: HallLocationLike[],
  entries: HallTimetableLike[],
  referenceDate: Date = new Date(),
  dayOverride?: string,
  timeOverride?: string,
): HallAvailabilityInfo[] {
  const jsDayNames = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const rawDay = jsDayNames[referenceDate.getDay()];
  const isWeekday = (TIMETABLE_DAYS as readonly string[]).includes(rawDay);
  const validOverrideDay =
    dayOverride && (TIMETABLE_DAYS as readonly string[]).includes(dayOverride)
      ? dayOverride
      : undefined;
  const checkedDay = validOverrideDay ?? (isWeekday ? rawDay : 'Monday');
  const isWeekendFallback = !validOverrideDay && !isWeekday;

  const validOverrideTime =
    timeOverride && TIME_PATTERN.test(timeOverride) ? timeOverride : undefined;
  const defaultTime = isWeekday
    ? `${String(referenceDate.getHours()).padStart(2, '0')}:${String(
        referenceDate.getMinutes(),
      ).padStart(2, '0')}`
    : '09:00';
  const checkedTime = validOverrideTime ?? defaultTime;
  const nowMins = toMinutes(checkedTime);

  // Merge teaching halls/labs from campusLocations with any hallCode referenced in timetables
  const hallMap = new Map<string, HallLocationLike>();
  for (const loc of locations) {
    if (loc.category === 'Lecture Hall' || loc.category === 'Laboratory') {
      hallMap.set(loc.code.trim().toUpperCase(), loc);
    }
  }
  for (const entry of entries) {
    const code = entry.hallCode.trim().toUpperCase();
    if (!code) continue;
    if (!hallMap.has(code)) {
      hallMap.set(code, {
        id: -1,
        code,
        name: entry.hallName || code,
        category: entry.sessionType === 'Lab' ? 'Laboratory' : 'Lecture Hall',
        building: 'Academic Block',
        floor: 'Main Floor',
        capacity: null,
      });
    }
  }

  const academicDayMinutes = 9 * 60; // 08:00–17:00
  const results: HallAvailabilityInfo[] = [];

  for (const [code, loc] of hallMap.entries()) {
    const daySessions = entries
      .filter(
        (e) =>
          e.sessionType !== 'Exam' &&
          e.dayOfWeek === checkedDay &&
          e.hallCode.trim().toUpperCase() === code,
      )
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

    const current =
      daySessions.find(
        (e) => toMinutes(e.startTime) <= nowMins && nowMins < toMinutes(e.endTime),
      ) ?? null;

    let nextAvailableTime = 'Now';
    let nextSessionStart: string | null = null;

    if (current) {
      let busyEnd = toMinutes(current.endTime);
      for (const s of daySessions) {
        const sStart = toMinutes(s.startTime);
        const sEnd = toMinutes(s.endTime);
        if (sStart <= busyEnd && sEnd > busyEnd) {
          busyEnd = sEnd;
        }
      }
      nextAvailableTime = formatMinutesHHMM(busyEnd);
    } else {
      const upcoming = daySessions.find((e) => toMinutes(e.startTime) > nowMins);
      nextSessionStart = upcoming ? upcoming.startTime : null;
    }

    const totalBookedMins = daySessions.reduce(
      (sum, s) => sum + Math.max(0, toMinutes(s.endTime) - toMinutes(s.startTime)),
      0,
    );
    const utilizationPct = Math.min(
      100,
      Math.round((totalBookedMins / academicDayMinutes) * 100),
    );

    results.push({
      hallCode: loc.code,
      hallName: loc.name,
      building: loc.building,
      floor: loc.floor,
      category: loc.category,
      capacity: loc.capacity ?? null,
      checkedDay,
      checkedTime,
      isWeekendFallback,
      status: current ? 'occupied' : 'available',
      currentSession: current
        ? {
            courseCode: current.courseCode,
            courseTitle: current.courseTitle,
            lecturerName: current.lecturerName,
            startTime: current.startTime,
            endTime: current.endTime,
            sessionType: current.sessionType,
          }
        : null,
      nextAvailableTime,
      nextSessionStart,
      sessionsCountToday: daySessions.length,
      utilizationPct,
    });
  }

  return results.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'available' ? -1 : 1;
    return a.hallCode.localeCompare(b.hallCode);
  });
}

export interface ScheduleConflictResult {
  kind: 'hall' | 'lecturer';
  conflictingCourseCode: string;
  conflictingCourseTitle: string;
  overlapWindow: string;
  hallCode: string;
  lecturerName: string;
}

/**
 * Checks whether a candidate timetable entry conflicts with an existing session
 * in the same lecture hall OR assigned to the same lecturer during overlapping hours.
 */
export function findTimetableHallOrLecturerConflict(
  existing: HallTimetableLike[],
  candidate: {
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    hallCode: string;
    lecturerName: string;
    sessionType: string;
    examDate?: string | null;
  },
  excludeId?: number | null,
): ScheduleConflictResult | null {
  const candStart = toMinutes(candidate.startTime);
  const candEnd = toMinutes(candidate.endTime);
  const candHall = candidate.hallCode.trim().toUpperCase();
  const candLec = candidate.lecturerName.trim().toLowerCase();

  for (const item of existing) {
    if (excludeId != null && item.id === excludeId) continue;

    // Exams only clash with exams on the same examDate
    if (candidate.sessionType === 'Exam' || item.sessionType === 'Exam') {
      if (
        candidate.sessionType !== 'Exam' ||
        item.sessionType !== 'Exam' ||
        !candidate.examDate ||
        !item.examDate ||
        candidate.examDate !== item.examDate
      ) {
        continue;
      }
    } else if (item.dayOfWeek !== candidate.dayOfWeek) {
      continue;
    }

    const itemStart = toMinutes(item.startTime);
    const itemEnd = toMinutes(item.endTime);
    if (!(candStart < itemEnd && itemStart < candEnd)) continue;

    const overlapStart = Math.max(candStart, itemStart);
    const overlapEnd = Math.min(candEnd, itemEnd);
    const overlapWindow = `${formatMinutesHHMM(overlapStart)}–${formatMinutesHHMM(overlapEnd)}`;

    if (candHall && item.hallCode.trim().toUpperCase() === candHall) {
      return {
        kind: 'hall',
        conflictingCourseCode: item.courseCode,
        conflictingCourseTitle: item.courseTitle,
        overlapWindow,
        hallCode: item.hallCode,
        lecturerName: item.lecturerName,
      };
    }
    if (candLec && item.lecturerName.trim().toLowerCase() === candLec) {
      return {
        kind: 'lecturer',
        conflictingCourseCode: item.courseCode,
        conflictingCourseTitle: item.courseTitle,
        overlapWindow,
        hallCode: item.hallCode,
        lecturerName: item.lecturerName,
      };
    }
  }
  return null;
}

/**
 * Checks if a new consultation slot overlaps an existing slot for the same lecturer & date.
 */
export function findConsultationSlotOverlap(
  existingSlots: Array<{
    id: number;
    lecturerId: number;
    slotDate: string;
    startTime: string;
    endTime: string;
  }>,
  candidate: {
    lecturerId: number;
    slotDate: string;
    startTime: string;
    endTime: string;
  },
  excludeId?: number | null,
): boolean {
  const candStart = toMinutes(candidate.startTime);
  const candEnd = toMinutes(candidate.endTime);
  for (const s of existingSlots) {
    if (excludeId != null && s.id === excludeId) continue;
    if (s.lecturerId !== candidate.lecturerId || s.slotDate !== candidate.slotDate) {
      continue;
    }
    const sStart = toMinutes(s.startTime);
    const sEnd = toMinutes(s.endTime);
    if (candStart < sEnd && sStart < candEnd) return true;
  }
  return false;
}

// ---------- MODULE 3: AUTO LANGUAGE DETECTION & GROUNDED FAQ SOURCES ----------

/**
 * Detects Tamil, Sinhala, or English from Unicode script ranges in a user message.
 */
export function detectInputLanguage(
  text: string,
  fallback: AppLanguage = 'en',
): AppLanguage {
  if (!text || !text.trim()) return fallback;
  const taMatches = text.match(/[\u0B80-\u0BFF]/g)?.length ?? 0;
  const siMatches = text.match(/[\u0D80-\u0DFF]/g)?.length ?? 0;
  const enMatches = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (taMatches >= 2 && taMatches >= siMatches) return 'ta';
  if (siMatches >= 2 && siMatches > taMatches) return 'si';
  if (enMatches >= 2) return 'en';
  return fallback;
}

export interface GroundedSourceItem {
  type: 'FAQ' | 'Announcement' | 'Course' | 'Timetable' | 'Lecturer' | 'Facility';
  title: string;
  detail: string;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'in', 'on', 'of', 'to', 'for', 'and', 'or', 'are', 'can',
  'what', 'where', 'when', 'who', 'how', 'tell', 'me', 'about', 'my', 'does',
  'have', 'has', 'with', 'from', 'university', 'vavuniya', 'please',
]);

/**
 * Scores real database records against a user's question to return verified source citations.
 */
export function retrieveRelevantKnowledgeSources(
  query: string,
  data: {
    kbItems: Array<{ title: string; content: string; category: string; contactInfo?: string | null }>;
    announcements: Array<{ title: string; content: string; category: string }>;
    courses: Array<{ code: string; title: string; department: string }>;
    lecturers: Array<{ fullName: string; department: string; officeLocation: string; specialization: string }>;
    timetables: Array<{ courseCode: string; courseTitle: string; dayOfWeek: string; startTime: string; endTime: string; hallCode: string; sessionType: string }>;
    locations: Array<{ code: string; name: string; category: string; building: string; hours: string }>;
  },
  limit = 4,
): GroundedSourceItem[] {
  const tokens = Array.from(
    new Set(
      query
        .toLowerCase()
        .split(/[\s,?.!;:()/"']+/)
        .filter((w) => w.length >= 2 && !STOP_WORDS.has(w)),
    ),
  );
  if (tokens.length === 0) return [];

  const scoreText = (haystack: string) => {
    const lower = haystack.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) score += tok.length >= 4 ? 2 : 1;
    }
    return score;
  };

  const candidates: Array<{ score: number; item: GroundedSourceItem }> = [];

  for (const k of data.kbItems) {
    const s = scoreText(`${k.title} ${k.category} ${k.content} ${k.contactInfo ?? ''}`);
    if (s > 0) {
      candidates.push({
        score: s + 1,
        item: {
          type: 'FAQ',
          title: k.title,
          detail: k.contactInfo ? `${k.category} · ${k.contactInfo}` : k.category,
        },
      });
    }
  }
  for (const l of data.lecturers) {
    const s = scoreText(`${l.fullName} ${l.department} ${l.officeLocation} ${l.specialization} lecturer office`);
    if (s > 0) {
      candidates.push({
        score: s,
        item: {
          type: 'Lecturer',
          title: l.fullName,
          detail: `${l.department} · ${l.officeLocation}`,
        },
      });
    }
  }
  for (const t of data.timetables) {
    const s = scoreText(`${t.courseCode} ${t.courseTitle} ${t.dayOfWeek} ${t.hallCode} ${t.sessionType} timetable exam schedule`);
    if (s > 0) {
      candidates.push({
        score: s,
        item: {
          type: 'Timetable',
          title: `${t.courseCode} (${t.sessionType})`,
          detail: `${t.dayOfWeek} ${t.startTime}–${t.endTime} · ${t.hallCode}`,
        },
      });
    }
  }
  for (const a of data.announcements) {
    const s = scoreText(`${a.title} ${a.category} ${a.content} announcement notice`);
    if (s > 0) {
      candidates.push({
        score: s,
        item: {
          type: 'Announcement',
          title: a.title,
          detail: a.category,
        },
      });
    }
  }
  for (const loc of data.locations) {
    const s = scoreText(`${loc.code} ${loc.name} ${loc.category} ${loc.building} hall lab library facility`);
    if (s > 0) {
      candidates.push({
        score: s,
        item: {
          type: 'Facility',
          title: `${loc.code} — ${loc.name}`,
          detail: `${loc.building} · ${loc.hours}`,
        },
      });
    }
  }
  for (const c of data.courses) {
    const s = scoreText(`${c.code} ${c.title} ${c.department}`);
    if (s > 0) {
      candidates.push({
        score: s,
        item: {
          type: 'Course',
          title: `${c.code} — ${c.title}`,
          detail: c.department,
        },
      });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((c) => c.item);
}

