-- ============================================================================
-- UNIQORA (University of Vavuniya) — Supabase PostgreSQL Schema
-- Run this script once in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Matches src/db/schema.ts (Drizzle ORM) 1:1. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  uid text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  password_hash text,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student',
  approval_status text NOT NULL DEFAULT 'approved',
  rejection_reason text,
  approved_at timestamp,
  preferred_language text NOT NULL DEFAULT 'en',
  avatar_url text,
  phone text,
  bio text,
  reset_token text,
  reset_expires_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id serial PRIMARY KEY,
  user_id integer NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  student_number text NOT NULL UNIQUE,
  department text NOT NULL,
  faculty text NOT NULL,
  semester text NOT NULL DEFAULT 'Semester 5',
  gpa text NOT NULL DEFAULT '3.72',
  enrolled_credits integer NOT NULL DEFAULT 18
);

CREATE TABLE IF NOT EXISTS lecturers (
  id serial PRIMARY KEY,
  user_id integer NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  staff_number text NOT NULL UNIQUE,
  department text NOT NULL,
  title text NOT NULL,
  office_location text NOT NULL,
  specialization text NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  department text NOT NULL,
  credits integer NOT NULL DEFAULT 3,
  semester text NOT NULL DEFAULT 'Semester 5',
  lecturer_id integer REFERENCES lecturers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id integer REFERENCES courses(id) ON DELETE SET NULL,
  course_code text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  due_date timestamp NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  estimated_hours integer NOT NULL DEFAULT 4,
  reminder_enabled boolean NOT NULL DEFAULT true,
  is_global boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assignment_files (
  id serial PRIMARY KEY,
  assignment_id integer NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  uploaded_by_user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  uploader_name text NOT NULL,
  uploader_role text NOT NULL,
  kind text NOT NULL DEFAULT 'submission',
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size integer NOT NULL,
  content_base64 text NOT NULL,
  note text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS timetables (
  id serial PRIMARY KEY,
  course_id integer REFERENCES courses(id) ON DELETE SET NULL,
  course_code text NOT NULL,
  course_title text NOT NULL,
  lecturer_name text NOT NULL,
  day_of_week text NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  hall_code text NOT NULL,
  hall_name text NOT NULL,
  session_type text NOT NULL DEFAULT 'Lecture',
  exam_date text,
  semester text NOT NULL DEFAULT 'Semester 5'
);

CREATE TABLE IF NOT EXISTS announcements (
  id serial PRIMARY KEY,
  author_id integer REFERENCES users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'Academic',
  language text NOT NULL DEFAULT 'en',
  priority text NOT NULL DEFAULT 'normal',
  target_audience text NOT NULL DEFAULT 'everyone',
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS campus_info (
  id serial PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  contact_info text,
  location_ref text,
  is_knowledge_base boolean NOT NULL DEFAULT true,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS consultation_slots (
  id serial PRIMARY KEY,
  lecturer_id integer NOT NULL REFERENCES lecturers(id) ON DELETE CASCADE,
  lecturer_name text NOT NULL,
  department text NOT NULL,
  slot_date text NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  location text NOT NULL,
  mode text NOT NULL DEFAULT 'In-Person',
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS consultation_bookings (
  id serial PRIMARY KEY,
  slot_id integer NOT NULL REFERENCES consultation_slots(id) ON DELETE CASCADE,
  student_user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  student_email text NOT NULL,
  topic text NOT NULL,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  lecturer_note text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS campus_locations (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  category text NOT NULL,
  building text NOT NULL,
  floor text NOT NULL,
  capacity integer,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  svg_x integer NOT NULL DEFAULT 50,
  svg_y integer NOT NULL DEFAULT 50,
  description text NOT NULL,
  hours text NOT NULL DEFAULT '07:30 – 20:00'
);

CREATE TABLE IF NOT EXISTS uploaded_documents (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_size integer NOT NULL,
  mime_type text NOT NULL,
  extracted_text text NOT NULL,
  summary text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS document_questions (
  id serial PRIMARY KEY,
  document_id integer NOT NULL REFERENCES uploaded_documents(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  prompt text NOT NULL,
  response text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chatbot_conversations (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  last_interaction_id text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
  id serial PRIMARY KEY,
  conversation_id integer NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  grounded_sources text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'system',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usage_logs (
  id serial PRIMARY KEY,
  user_id integer REFERENCES users(id) ON DELETE SET NULL,
  module text NOT NULL,
  action text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  created_at timestamp NOT NULL DEFAULT now()
);

-- Note: UNIQORA automatically seeds initial University of Vavuniya data and
-- the permanent Admin account (admin@campusmate.edu / Admin@2026) on the first
-- API request against an empty `users` table.
