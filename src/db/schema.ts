import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('student'), // 'student' | 'lecturer' | 'admin'
  approvalStatus: text('approval_status').notNull().default('approved'), // 'pending' | 'approved' | 'rejected'
  rejectionReason: text('rejection_reason'),
  approvedAt: timestamp('approved_at'),
  preferredLanguage: text('preferred_language').notNull().default('en'), // 'en' | 'ta' | 'si'
  avatarUrl: text('avatar_url'),
  phone: text('phone'),
  bio: text('bio'),
  resetToken: text('reset_token'),
  resetExpiresAt: timestamp('reset_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  studentNumber: text('student_number').notNull().unique(),
  department: text('department').notNull(),
  faculty: text('faculty').notNull(),
  semester: text('semester').notNull().default('Semester 5'),
  gpa: text('gpa').notNull().default('3.72'),
  enrolledCredits: integer('enrolled_credits').notNull().default(18),
});

export const lecturers = pgTable('lecturers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  staffNumber: text('staff_number').notNull().unique(),
  department: text('department').notNull(),
  title: text('title').notNull(),
  officeLocation: text('office_location').notNull(),
  specialization: text('specialization').notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  department: text('department').notNull(),
  credits: integer('credits').notNull().default(3),
  semester: text('semester').notNull().default('Semester 5'),
  lecturerId: integer('lecturer_id').references(() => lecturers.id, {
    onDelete: 'set null',
  }),
});

export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id').references(() => courses.id, {
    onDelete: 'set null',
  }),
  courseCode: text('course_code').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  dueDate: timestamp('due_date').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'completed'
  estimatedHours: integer('estimated_hours').notNull().default(4),
  reminderEnabled: boolean('reminder_enabled').notNull().default(true),
  isGlobal: boolean('is_global').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assignmentFiles = pgTable('assignment_files', {
  id: serial('id').primaryKey(),
  assignmentId: integer('assignment_id')
    .references(() => assignments.id, { onDelete: 'cascade' })
    .notNull(),
  uploadedByUserId: integer('uploaded_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  uploaderName: text('uploader_name').notNull(),
  uploaderRole: text('uploader_role').notNull(), // 'lecturer' | 'admin' | 'student'
  kind: text('kind').notNull().default('submission'), // 'prompt' | 'submission'
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  contentBase64: text('content_base64').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const timetables = pgTable('timetables', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').references(() => courses.id, {
    onDelete: 'set null',
  }),
  courseCode: text('course_code').notNull(),
  courseTitle: text('course_title').notNull(),
  lecturerName: text('lecturer_name').notNull(),
  dayOfWeek: text('day_of_week').notNull(), // 'Monday'..'Friday'
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  hallCode: text('hall_code').notNull(),
  hallName: text('hall_name').notNull(),
  sessionType: text('session_type').notNull().default('Lecture'), // 'Lecture' | 'Lab' | 'Tutorial' | 'Exam'
  examDate: text('exam_date'),
  semester: text('semester').notNull().default('Semester 5'),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  authorName: text('author_name').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  category: text('category').notNull().default('Academic'),
  language: text('language').notNull().default('en'),
  priority: text('priority').notNull().default('normal'), // 'normal' | 'urgent'
  targetAudience: text('target_audience').notNull().default('everyone'), // 'everyone' | 'student' | 'lecturer'
  isPinned: boolean('is_pinned').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const campusInfo = pgTable('campus_info', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  category: text('category').notNull(),
  language: text('language').notNull().default('en'),
  contactInfo: text('contact_info'),
  locationRef: text('location_ref'),
  isKnowledgeBase: boolean('is_knowledge_base').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const consultationSlots = pgTable('consultation_slots', {
  id: serial('id').primaryKey(),
  lecturerId: integer('lecturer_id')
    .references(() => lecturers.id, { onDelete: 'cascade' })
    .notNull(),
  lecturerName: text('lecturer_name').notNull(),
  department: text('department').notNull(),
  slotDate: text('slot_date').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  location: text('location').notNull(),
  mode: text('mode').notNull().default('In-Person'), // 'In-Person' | 'Online'
  isAvailable: boolean('is_available').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const consultationBookings = pgTable('consultation_bookings', {
  id: serial('id').primaryKey(),
  slotId: integer('slot_id')
    .references(() => consultationSlots.id, { onDelete: 'cascade' })
    .notNull(),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studentName: text('student_name').notNull(),
  studentEmail: text('student_email').notNull(),
  topic: text('topic').notNull(),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('pending'), // 'pending' | 'accepted' | 'rejected' | 'cancelled'
  lecturerNote: text('lecturer_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const campusLocations = pgTable('campus_locations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  category: text('category').notNull(), // 'Lecture Hall' | 'Library' | 'Laboratory' | 'Admin Office' | 'Student Hub'
  building: text('building').notNull(),
  floor: text('floor').notNull(),
  capacity: integer('capacity'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  svgX: integer('svg_x').notNull().default(50),
  svgY: integer('svg_y').notNull().default(50),
  description: text('description').notNull(),
  hours: text('hours').notNull().default('07:30 – 20:00'),
});

export const uploadedDocuments = pgTable('uploaded_documents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileName: text('file_name').notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: text('mime_type').notNull(),
  extractedText: text('extracted_text').notNull(),
  summary: text('summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const documentQuestions = pgTable('document_questions', {
  id: serial('id').primaryKey(),
  documentId: integer('document_id')
    .references(() => uploadedDocuments.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  actionType: text('action_type').notNull(), // 'qa' | 'mcq' | 'short_answer' | 'explain' | 'translate'
  language: text('language').notNull().default('en'),
  prompt: text('prompt').notNull(),
  response: text('response').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chatbotConversations = pgTable('chatbot_conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  language: text('language').notNull().default('en'),
  lastInteractionId: text('last_interaction_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chatbotMessages = pgTable('chatbot_messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .references(() => chatbotConversations.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  groundedSources: text('grounded_sources'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('system'), // 'assignment' | 'consultation' | 'announcement' | 'system'
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usageLogs = pgTable('usage_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  module: text('module').notNull(),
  action: text('action').notNull(),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  studentProfile: one(students, {
    fields: [users.id],
    references: [students.userId],
  }),
  lecturerProfile: one(lecturers, {
    fields: [users.id],
    references: [lecturers.userId],
  }),
  assignments: many(assignments),
  documents: many(uploadedDocuments),
  conversations: many(chatbotConversations),
  notifications: many(notifications),
}));

export const lecturersRelations = relations(lecturers, ({ one, many }) => ({
  user: one(users, {
    fields: [lecturers.userId],
    references: [users.id],
  }),
  courses: many(courses),
  slots: many(consultationSlots),
}));

export const consultationSlotsRelations = relations(
  consultationSlots,
  ({ one, many }) => ({
    lecturer: one(lecturers, {
      fields: [consultationSlots.lecturerId],
      references: [lecturers.id],
    }),
    bookings: many(consultationBookings),
  }),
);

export const consultationBookingsRelations = relations(
  consultationBookings,
  ({ one }) => ({
    slot: one(consultationSlots, {
      fields: [consultationBookings.slotId],
      references: [consultationSlots.id],
    }),
    studentUser: one(users, {
      fields: [consultationBookings.studentUserId],
      references: [users.id],
    }),
  }),
);

export const uploadedDocumentsRelations = relations(
  uploadedDocuments,
  ({ one, many }) => ({
    user: one(users, {
      fields: [uploadedDocuments.userId],
      references: [users.id],
    }),
    questions: many(documentQuestions),
  }),
);

export const chatbotConversationsRelations = relations(
  chatbotConversations,
  ({ one, many }) => ({
    user: one(users, {
      fields: [chatbotConversations.userId],
      references: [users.id],
    }),
    messages: many(chatbotMessages),
  }),
);
