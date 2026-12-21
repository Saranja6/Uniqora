import type { AppLanguage, UserRole } from '../utils/academicLogic';
export type { AppLanguage, UserRole };

export interface StudentProfile {
  id: number;
  userId: number;
  studentNumber: string;
  department: string;
  faculty: string;
  semester: string;
  gpa: string;
  enrolledCredits: number;
}

export interface LecturerProfile {
  id: number;
  userId: number;
  staffNumber: string;
  department: string;
  title: string;
  officeLocation: string;
  specialization: string;
}

export interface UserSession {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  preferredLanguage: AppLanguage;
  avatarUrl: string | null;
  phone: string | null;
  bio: string | null;
  studentProfile: StudentProfile | null;
  lecturerProfile: LecturerProfile | null;
}

export interface AssignmentFileMeta {
  id: number;
  assignmentId: number;
  uploadedByUserId: number;
  uploaderName: string;
  uploaderRole: UserRole;
  kind: 'prompt' | 'submission';
  fileName: string;
  mimeType: string;
  fileSize: number;
  note: string | null;
  createdAt: string;
}

export interface AssignmentItem {
  id: number;
  userId: number;
  courseId: number | null;
  courseCode: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'pending' | 'completed';
  estimatedHours: number;
  reminderEnabled: boolean;
  isGlobal: boolean;
  createdAt: string;
  promptFiles?: AssignmentFileMeta[];
  submissions?: AssignmentFileMeta[];
}

export interface TimetableEntry {
  id: number;
  courseId: number | null;
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  hallCode: string;
  hallName: string;
  sessionType: string;
  examDate: string | null;
  semester: string;
}

export interface AnnouncementItem {
  id: number;
  authorId: number | null;
  authorName: string;
  title: string;
  content: string;
  category: string;
  language: AppLanguage;
  priority: 'normal' | 'urgent';
  targetAudience: 'everyone' | 'student' | 'lecturer';
  isPinned: boolean;
  createdAt: string;
}

export interface CampusInfoItem {
  id: number;
  title: string;
  content: string;
  category: string;
  language: AppLanguage;
  contactInfo: string | null;
  locationRef: string | null;
  isKnowledgeBase: boolean;
  updatedAt: string;
}

export interface LecturerSummary {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  staffNumber: string;
  department: string;
  title: string;
  officeLocation: string;
  specialization: string;
}

export interface ConsultationSlot {
  id: number;
  lecturerId: number;
  lecturerName: string;
  department: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  location: string;
  mode: string;
  isAvailable: boolean;
}

export interface ConsultationBooking {
  id: number;
  slotId: number;
  studentUserId: number;
  studentName: string;
  studentEmail: string;
  topic: string;
  notes: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  lecturerNote: string | null;
  createdAt: string;
}

export interface CampusLocation {
  id: number;
  name: string;
  code: string;
  category: string;
  building: string;
  floor: string;
  capacity: number | null;
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
  description: string;
  hours: string;
}

export interface UploadedDoc {
  id: number;
  userId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  extractedText: string;
  summary: string | null;
  createdAt: string;
}

export interface DocumentAnalysis {
  id: number;
  documentId: number;
  actionType: string;
  language: AppLanguage;
  prompt: string;
  response: string;
  createdAt: string;
}

export interface ChatConversation {
  id: number;
  title: string;
  language: AppLanguage;
  updatedAt: string;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  role: 'user' | 'assistant';
  content: string;
  groundedSources: string | null;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface CourseItem {
  id: number;
  code: string;
  title: string;
  department: string;
  credits: number;
  semester: string;
}

export interface HallAvailabilitySummary {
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

export interface UpcomingConsultationItem extends ConsultationBooking {
  lecturerName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  location: string;
  mode: string;
}

export interface GroundedSourceItem {
  title: string;
  type: string;
  detail?: string;
}


