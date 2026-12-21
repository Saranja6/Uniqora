import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Brain,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Megaphone,
  MessageSquare,
  Pin,
  Presentation,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { StudyFocusTimer } from './StudyFocusTimer';
import { EXTRA_UI, formatLocalizedDate, localizeText } from '../i18n/localizeContent';
import {
  TRANSLATIONS,
  translateCategory,
  translateDay,
  translatePriority,
  translateRole,
  translateStatus,
} from '../i18n/translations';
import type {
  AnnouncementItem,
  AssignmentItem,
  CourseItem,
  HallAvailabilitySummary,
  NotificationItem,
  TimetableEntry,
  UpcomingConsultationItem,
  UserSession,
} from '../types/campus';
import {
  calculateAssignmentStats,
  sortAssignmentsByUrgency,
  type AppLanguage,
} from '../utils/academicLogic';

export type NavTab =
  | 'dashboard'
  | 'ai-assistant'
  | 'doc-intel'
  | 'assignments'
  | 'timetable'
  | 'campus-info'
  | 'announcements'
  | 'consultations'
  | 'lecturer-console'
  | 'admin-console'
  | 'profile';

interface DashboardHomeProps {
  user: UserSession;
  language: AppLanguage;
  assignments: AssignmentItem[];
  timetables: TimetableEntry[];
  announcements: AnnouncementItem[];
  courses: CourseItem[];
  notifications: NotificationItem[];
  halls?: HallAvailabilitySummary[];
  upcomingConsultations?: UpcomingConsultationItem[];
  onNavigate: (tab: NavTab) => void;
  onToggleAssignment: (item: AssignmentItem) => void;
  onAskAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
  onOpenExpoTour?: () => void;
  onOpenStudyQuiz?: () => void;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function DashboardHome({
  user,
  language,
  assignments,
  timetables,
  announcements,
  courses,
  notifications,
  halls = [],
  upcomingConsultations = [],
  onNavigate,
  onToggleAssignment,
  onAskAi,
  onToast,
  onOpenExpoTour,
  onOpenStudyQuiz,
}: DashboardHomeProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const now = new Date();
  const todayName = WEEKDAYS[now.getDay()];
  const scheduleDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const defaultScheduleDay = scheduleDays.includes(todayName) ? todayName : 'Monday';
  const [activeScheduleDay, setActiveScheduleDay] = useState<string>(defaultScheduleDay);
  const [selectedChartDay, setSelectedChartDay] = useState<string | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] =
    useState<AnnouncementItem | null>(null);

  const sortedAssignments = sortAssignmentsByUrgency(assignments, now);
  const stats = calculateAssignmentStats(assignments, now);
  const isStudent = user.role === 'student';
  const isAdmin = user.role === 'admin';
  const urgentAlerts = isStudent
    ? sortedAssignments.filter(
        (a) =>
          a.status === 'pending' &&
          a.reminderEnabled !== false &&
          (a.isOverdue || a.hoursRemaining < 24),
      )
    : [];
  const availableHalls = halls.filter((h) => h.status === 'available');
  const occupiedHallsCount = halls.length - availableHalls.length;

  const todayLectures = timetables.filter(
    (entry) => entry.sessionType !== 'Exam' && entry.dayOfWeek === todayName,
  );
  const selectedDayLectures = timetables.filter(
    (entry) => entry.sessionType !== 'Exam' && entry.dayOfWeek === activeScheduleDay,
  );
  const upcomingExams = timetables
    .filter((entry) => entry.sessionType === 'Exam')
    .sort((a, b) => (a.examDate || '9999').localeCompare(b.examDate || '9999'));

  const getExamCountdown = (examDate?: string | null) => {
    if (!examDate) return null;
    const examMs = new Date(`${examDate}T00:00:00`).getTime();
    if (Number.isNaN(examMs)) return null;
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();
    return Math.ceil((examMs - todayStart) / 86400000);
  };

  // Weekly workload distribution across Mon-Fri for visual bar chart
  const dayLoad = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(
    (day) => {
      const classes = timetables.filter(
        (item) => item.sessionType !== 'Exam' && item.dayOfWeek === day,
      ).length;
      const localized = translateDay(day, language);
      return {
        key: day,
        day: language === 'en' ? localized.slice(0, 3) : localized,
        sessions: classes,
        hours: classes * 2 + (day === 'Tuesday' || day === 'Thursday' ? 2 : 1),
      };
    },
  );
  const maxDayHours = Math.max(...dayLoad.map((d) => d.hours), 6);

  // Donut progress stroke math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (stats.completionRate / 100) * circumference;

  const priorityBadgeStyle = (priority: string) => {
    switch (priority) {
      case 'Critical':
        return 'text-red-400 border-red-500/30 bg-red-500/10';
      case 'High':
        return 'text-amber-300 border-amber-500/30 bg-amber-500/10';
      case 'Medium':
        return 'text-sky-300 border-sky-500/30 bg-sky-500/10';
      default:
        return 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';
    }
  };

  const sessionTypeLabel = (type: string) => {
    const map = t.timetable.sessionTypes as Record<string, string>;
    return map[type] || type;
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Welcome & Primary CTA Banner */}
      <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 flex flex-col gap-5">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-medium text-blue-400">
            {formatLocalizedDate(now, language)}
            {' · '}
            {user.role === 'student'
              ? localizeText(
                  user.studentProfile?.department || 'Computer Science',
                  language,
                )
              : user.role === 'lecturer'
                ? localizeText(
                    user.lecturerProfile?.department || '',
                    language,
                  ) || t.roles.lecturer
                : t.roles.admin}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.dashboard.welcomeBack}, {user.fullName}
          </h2>
          <p className="text-sm text-slate-400 max-w-3xl">
            {isAdmin
              ? `${ui.adminExamOnlyHint} ${upcomingExams.length} ${ui.upcomingExamsLabel.toLowerCase()}.`
              : urgentAlerts.length > 0
                ? `${t.dashboard.criticalSummaryPrefix} ${urgentAlerts.length} ${t.dashboard.criticalSummaryMid} ${todayLectures.length} ${t.dashboard.criticalSummarySuffix}`
                : `${t.dashboard.onTrackSummaryPrefix} ${stats.pending} ${t.dashboard.onTrackSummaryMid} ${upcomingExams.length} ${t.dashboard.onTrackSummarySuffix}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('ai-assistant')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-sm font-semibold flex items-center gap-2 transition-all whitespace-nowrap shadow-lg shadow-blue-600/20"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{t.dashboard.openAiTutor}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('doc-intel')}
            className="px-4 py-2.5 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-700 text-slate-200 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <FileText className="h-4 w-4 text-cyan-400 shrink-0" />
            <span>{t.nav.docIntel}</span>
          </button>
          {onOpenStudyQuiz && (
            <button
              type="button"
              data-testid="open-study-quiz-btn"
              onClick={onOpenStudyQuiz}
              className="px-4 py-2.5 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-emerald-500/40 text-emerald-300 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Brain className="h-4 w-4 shrink-0" />
              <span>{ui.quickQuizBtn}</span>
            </button>
          )}
          {onOpenExpoTour && (
            <button
              type="button"
              data-testid="open-expo-tour-btn"
              onClick={onOpenExpoTour}
              className="px-4 py-2.5 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-blue-500/40 text-cyan-300 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Presentation className="h-4 w-4 shrink-0" />
              <span>{t.expo.openTourBtn}</span>
            </button>
          )}
        </div>
      </section>

      {/* Urgent Deadline Alerts Banner (Module 2 & 6) */}
      {urgentAlerts.length > 0 && (
        <section
          role="alert"
          data-testid="urgent-deadline-alerts"
          className="rounded-2xl bg-red-500/10 border border-red-500/35 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-semibold text-red-200">
                {ui.urgentAlertHeading} ({urgentAlerts.length})
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-red-100/90">
                {urgentAlerts.slice(0, 3).map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30"
                  >
                    <span className="font-mono font-semibold">{item.courseCode}</span>
                    <span className="truncate max-w-[180px]">
                      {localizeText(item.title, language)}
                    </span>
                    <span className="font-semibold text-red-300">
                      ({item.isOverdue ? ui.overdueWord : ui.dueWithin24h})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-xs font-semibold text-red-100 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            {t.dashboard.viewAll}
          </button>
        </section>
      )}

      {/* 4-Column Interactive KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-blue-500/40 p-5 space-y-2 text-left card-interactive"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {user.role === 'student'
                ? t.dashboard.gpaLabel
                : t.dashboard.portalRole}
            </span>
            <GraduationCap className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-white tabular-nums">
            {user.role === 'student'
              ? user.studentProfile?.gpa || '3.81'
              : translateRole(user.role, language)}
          </p>
          <p className="text-xs text-slate-500">
            {user.role === 'student'
              ? `${localizeText(user.studentProfile?.semester, language) || `${t.dashboard.semesterLabel} 5`} · ${user.studentProfile?.enrolledCredits || 18} ${t.dashboard.creditsWord}`
              : user.email}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('timetable')}
          className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-cyan-500/40 p-5 space-y-2 text-left card-interactive"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{t.dashboard.activeCourses}</span>
            <BookOpen className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-white tabular-nums">
            {courses.length}
          </p>
          <p className="text-xs text-slate-500">
            {todayLectures.length} {t.dashboard.sessionsTodayWord}
          </p>
        </button>

        {isAdmin ? (
          <>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-amber-500/40 p-5 space-y-2 text-left card-interactive"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{ui.upcomingExamsLabel}</span>
                <CalendarClock className="h-4 w-4 text-amber-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-white tabular-nums">
                {upcomingExams.length}
              </p>
              <p className="text-xs text-slate-500">
                {ui.publishExamBtn}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admin-console')}
              className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-emerald-500/40 p-5 space-y-2 text-left card-interactive"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.announcements}</span>
                <Megaphone className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-white tabular-nums">
                {announcements.length}
              </p>
              <p className="text-xs text-slate-500">
                {availableHalls.length} {ui.availableCountLabel}
              </p>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-amber-500/40 p-5 space-y-2 text-left card-interactive"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.pendingTasks}</span>
                <Clock className="h-4 w-4 text-amber-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-white tabular-nums">
                {stats.pending}
              </p>
              <p className="text-xs text-amber-300/90">
                {t.dashboard.criticalHighSummary
                  .replace('{critical}', String(stats.critical))
                  .replace('{high}', String(stats.high))}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="rounded-xl bg-[#0D1526] border border-slate-800/90 hover:border-emerald-500/40 p-5 space-y-2 text-left card-interactive"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.completionRate}</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-white tabular-nums">
                {stats.completionRate}%
              </p>
              <p className="text-xs text-slate-500">
                {stats.completed} {t.dashboard.ofWord} {stats.total}{' '}
                {t.dashboard.deliveredWord}
              </p>
            </button>
          </>
        )}
      </section>

      {/* Main Dashboard 2-Column Workspace */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Priority Assignments + Today's Timetable + Exams */}
        <div className="lg:col-span-7 space-y-6">
          {/* Priority Assignments (hidden for admin) */}
          {!isAdmin && (
          <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                {t.dashboard.urgentAssignments}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t.dashboard.viewAll}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {sortedAssignments.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                {t.dashboard.noAssignmentsYet}
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {sortedAssignments.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {isStudent ? (
                        <button
                          type="button"
                          onClick={() => onToggleAssignment(item)}
                          aria-label={`Submit or toggle ${item.title}`}
                          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            item.status === 'completed'
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                              : 'border-slate-700 hover:border-blue-500'
                          }`}
                        >
                          {item.status === 'completed' && (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <div
                          className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                            item.status === 'completed'
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                              : 'border-slate-700 text-slate-500'
                          }`}
                        >
                          {item.status === 'completed' && (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <p
                          className={`text-sm font-medium truncate ${
                            item.status === 'completed'
                              ? 'line-through text-slate-500'
                              : 'text-slate-100'
                          }`}
                        >
                          {localizeText(item.title, language)}
                        </p>
                        <p className="text-xs text-slate-400">
                          <span className="font-mono text-slate-300">
                            {item.courseCode}
                          </span>
                          {' · '}
                          <span className={item.isOverdue && item.status !== 'completed' ? 'text-red-400 font-semibold' : ''}>
                            {item.status !== 'completed' && item.isOverdue
                              ? ui.overdueWord
                              : item.status !== 'completed' && item.hoursRemaining < 24
                                ? `${Math.max(1, Math.round(item.hoursRemaining))}h · ${ui.dueWithin24h}`
                                : item.daysRemaining < 0
                                  ? `${Math.abs(item.daysRemaining)}${t.dashboard.daysOverdue}`
                                  : item.daysRemaining === 0
                                    ? t.dashboard.dueToday
                                    : `${item.daysRemaining}${t.dashboard.daysRemaining}`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.status !== 'completed' && onAskAi && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Help me plan my study steps for "${item.title}" (${item.courseCode}), due in ${Math.max(0, item.daysRemaining)} day(s).`,
                            )
                          }
                          title={t.interactive.studyPlanBtn}
                          aria-label={`${t.interactive.studyPlanBtn}: ${item.title}`}
                          className="p-1.5 rounded-lg border border-slate-800 text-cyan-400 hover:bg-blue-600/15 hover:border-blue-500/40 transition-colors"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${priorityBadgeStyle(item.priority)}`}
                      >
                        {item.status === 'completed'
                          ? t.priorities.Done
                          : translatePriority(item.priority, language)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          )}

          {/* Interactive Weekday Timetable & Upcoming Examinations */}
          <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-white">
                {t.dashboard.todaySchedule} ({translateDay(activeScheduleDay, language)})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t.dashboard.weeklyGrid}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {scheduleDays.map((day) => {
                const label = translateDay(day, language);
                const shortLabel = language === 'en' ? label.slice(0, 3) : label;
                const active = activeScheduleDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    data-day-tone={day}
                    data-testid={`dash-day-tab-${day}`}
                    onClick={() => setActiveScheduleDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'tt-day-tab-active'
                        : 'bg-[#060B18] border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {shortLabel}
                    {day === todayName ? ' •' : ''}
                  </button>
                );
              })}
            </div>

            {selectedDayLectures.length === 0 ? (
              <div className="rounded-xl bg-[#060B18] border border-slate-800/80 p-4 text-sm text-slate-400">
                {t.dashboard.noClassesToday}
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedDayLectures.map((lecture) => (
                  <div
                    key={lecture.id}
                    data-session-type={lecture.sessionType}
                    className="rounded-xl tt-session-card p-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        <span className="font-mono tt-accent-text mr-2">
                          {lecture.courseCode}
                        </span>{' '}
                        {localizeText(lecture.courseTitle, language)}
                      </p>
                      <p className="text-xs text-slate-300">
                        {lecture.lecturerName} ·{' '}
                        {localizeText(lecture.hallName, language)} (
                        {lecture.hallCode})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-semibold tt-time-text tabular-nums">
                        {lecture.startTime} – {lecture.endTime}
                      </p>
                      <p className="text-[11px] tt-accent-text font-medium">
                        {sessionTypeLabel(lecture.sessionType)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4
                  data-session-type="Exam"
                  className="text-sm font-semibold tt-accent-text flex items-center gap-2"
                >
                  <CalendarClock className="h-4 w-4 tt-accent-text" />
                  <span>{t.dashboard.upcomingExams}</span>
                </h4>
                {upcomingExams[0] && onAskAi && (
                  <button
                    type="button"
                    data-testid="exam-prep-ai-btn"
                    onClick={() =>
                      onAskAi(
                        `Create a focused 5-day revision checklist for my upcoming University of Vavuniya exam: ${upcomingExams[0].courseCode} — ${upcomingExams[0].courseTitle}.`,
                      )
                    }
                    className="text-xs font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{ui.prepWithAi}</span>
                  </button>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {upcomingExams.slice(0, 2).map((exam) => {
                  const daysLeft = getExamCountdown(exam.examDate);
                  return (
                    <div
                      key={exam.id}
                      data-session-type="Exam"
                      className="rounded-xl tt-session-card p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-xs font-semibold tt-accent-text truncate">
                          {exam.courseCode} · {exam.examDate || t.dashboard.tbd}
                        </p>
                        {daysLeft !== null && (
                          <span className="font-mono text-[11px] font-semibold text-white whitespace-nowrap shrink-0 tabular-nums">
                            {daysLeft < 0
                              ? ui.daysAgo(Math.abs(daysLeft))
                              : daysLeft === 0
                                ? ui.todayWord
                                : ui.daysLeft(daysLeft)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-white truncate">
                        {localizeText(exam.courseTitle, language)}
                      </p>
                      <p className="text-[11px] tt-time-text">
                        {exam.startTime}–{exam.endTime} ·{' '}
                        {localizeText(exam.hallName, language)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Available Lecture Halls & Upcoming Consultations (Module 6) */}
          <div className={isAdmin ? 'grid gap-4' : 'grid sm:grid-cols-2 gap-4'}>
            <section
              data-testid="dashboard-available-halls"
              className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{ui.hallsTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('timetable')}
                  className="text-[11px] font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                >
                  {t.dashboard.viewAll}
                </button>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold tabular-nums">
                  {availableHalls.length} {ui.availableCountLabel}
                </span>
                <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-red-300 font-semibold tabular-nums">
                  {occupiedHallsCount} {ui.occupiedCountLabel}
                </span>
              </div>
              {availableHalls.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">{ui.hallNoMatches}</p>
              ) : (
                <div className="space-y-2">
                  {availableHalls.slice(0, 3).map((hall) => (
                    <button
                      key={hall.hallCode}
                      type="button"
                      onClick={() => onNavigate('timetable')}
                      className="w-full text-left rounded-xl bg-[#060B18] border border-slate-800 hover:border-emerald-500/40 px-3 py-2 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-emerald-300">
                          {hall.hallCode}
                        </p>
                        <p className="text-[11px] text-slate-300 truncate">
                          {localizeText(hall.hallName, language)}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                        {hall.nextSessionStart
                          ? `${hall.nextSessionStart}`
                          : ui.hallFreeRestOfDay}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {!isAdmin && (
            <section
              data-testid="dashboard-upcoming-consultations"
              className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-cyan-400 shrink-0" />
                  <span>{ui.upcomingConsultationsTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('consultations')}
                  className="text-[11px] font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                >
                  {t.dashboard.viewAll}
                </button>
              </div>
              {upcomingConsultations.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  {ui.noUpcomingConsultations}
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingConsultations.slice(0, 3).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onNavigate('consultations')}
                      className="w-full text-left rounded-xl bg-[#060B18] border border-slate-800 hover:border-cyan-500/40 px-3 py-2 space-y-0.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-white truncate">
                          {b.topic}
                        </p>
                        <span className="text-[10px] font-semibold text-cyan-300 whitespace-nowrap">
                          {translateStatus(b.status, language)}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-slate-400 truncate tabular-nums">
                        {b.lecturerName ? `${b.lecturerName} · ` : ''}
                        {b.slotDate} {b.startTime}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>
            )}
          </div>
        </div>

        {/* Right 5 cols: Academic Progress Charts + Announcements + Quick Access */}
        <div className="lg:col-span-5 space-y-6">
          {/* Visual Analytics Charts */}
          <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-5">
            <h3 className="font-display text-lg font-semibold text-white">
              {t.dashboard.academicProgress}
            </h3>

            {!isAdmin && (
            <div className="flex items-center gap-5">
              {/* SVG Donut Progress */}
              <div className="relative h-24 w-24 shrink-0">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="var(--svg-track)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="var(--svg-primary)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    {stats.completionRate}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-1 text-xs">
                <div>
                  <p className="text-slate-400">{t.priorities.Critical}</p>
                  <p className="font-mono font-semibold text-red-400 tabular-nums">
                    {stats.byPriority.Critical}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.priorities.High}</p>
                  <p className="font-mono font-semibold text-amber-300 tabular-nums">
                    {stats.byPriority.High}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.priorities.Medium}</p>
                  <p className="font-mono font-semibold text-sky-300 tabular-nums">
                    {stats.byPriority.Medium}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t.dashboard.completedLabel}</p>
                  <p className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {stats.completed}
                  </p>
                </div>
              </div>
            </div>
            )}

            {/* Interactive Weekly Study & Lecture Activity Bar Chart */}
            <div className={isAdmin ? 'space-y-2.5' : 'pt-4 border-t border-slate-800/80 space-y-2.5'}>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.weeklyActivityLabel}</span>
                <span className="text-[11px] text-slate-500">
                  {t.interactive.clickBarHint}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2 items-end h-28 pt-2">
                {dayLoad.map((d) => {
                  const pct = Math.max(
                    18,
                    Math.round((d.hours / maxDayHours) * 100),
                  );
                  const isSelected = selectedChartDay === d.key;
                  return (
                    <button
                      key={d.key}
                      type="button"
                      data-day-tone={d.key}
                      data-testid={`activity-bar-${d.key}`}
                      onClick={() =>
                        setSelectedChartDay((prev) =>
                          prev === d.key ? null : d.key,
                        )
                      }
                      className={`flex flex-col items-center gap-1.5 h-full justify-end rounded-lg p-1 transition-colors ${
                        isSelected ? 'activity-day-selected' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {d.hours}h
                      </span>
                      <div
                        className={`w-full max-w-[32px] rounded-t-md activity-day-bar transition-all ${
                          isSelected ? 'opacity-100' : 'opacity-85 hover:opacity-100'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span
                        className={`text-[11px] truncate max-w-full ${
                          isSelected
                            ? 'activity-day-label-active font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {d.day}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedChartDay && (
                <div
                  data-testid="day-bar-preview"
                  className="mt-2 rounded-xl bg-[#060B18] border border-slate-800/80 p-3 space-y-1.5 animate-enter"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {t.interactive.scheduledOnDay}{' '}
                      {translateDay(selectedChartDay, language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedChartDay(null)}
                      className="text-slate-400 hover:text-white"
                      aria-label={t.interactive.closeModal}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {timetables.filter(
                    (item) =>
                      item.sessionType !== 'Exam' &&
                      item.dayOfWeek === selectedChartDay,
                  ).length === 0 ? (
                    <p className="text-xs text-slate-400">
                      {t.interactive.noClassesDay}
                    </p>
                  ) : (
                    timetables
                      .filter(
                        (item) =>
                          item.sessionType !== 'Exam' &&
                          item.dayOfWeek === selectedChartDay,
                      )
                      .map((cls) => (
                        <div
                          key={cls.id}
                          className="flex items-center justify-between gap-2 text-xs text-slate-300"
                        >
                          <span className="truncate">
                            <span className="font-mono text-blue-400 mr-1.5">
                              {cls.courseCode}
                            </span>
                            {localizeText(cls.courseTitle, language)}
                          </span>
                          <span className="font-mono text-[11px] text-cyan-300 shrink-0 tabular-nums">
                            {cls.startTime}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          </section>

          <StudyFocusTimer
            language={language}
            pendingAssignments={sortedAssignments.filter(
              (a) => a.status !== 'completed',
            )}
            onComplete={(msg) => onToast?.(msg)}
          />

          {/* Important Announcements */}
          <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-cyan-400" />
                <span>{t.dashboard.announcements}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
              >
                {user.role === 'admin' || user.role === 'lecturer'
                  ? t.announcementsPage.manageBtn
                  : t.announcementsPage.viewAllBtn}
              </button>
            </div>

            <div className="space-y-3">
              {(announcements.some((ann) => ann.language === language)
                ? announcements.filter((ann) => ann.language === language)
                : announcements
              )
                .slice(0, 3)
                .map((ann) => (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => setActiveAnnouncement(ann)}
                  className={`w-full text-left rounded-xl bg-[#060B18] border p-3.5 space-y-1 card-interactive ${
                    ann.isPinned
                      ? 'border-blue-500/40'
                      : 'border-slate-800/80 hover:border-blue-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400 inline-flex items-center gap-1.5">
                      {ann.isPinned && (
                        <Pin className="h-3 w-3 text-cyan-400 shrink-0" />
                      )}
                      {translateCategory(ann.category, language)} ·{' '}
                      {ann.language.toUpperCase()}
                      {ann.targetAudience && ann.targetAudience !== 'everyone'
                        ? ` · ${
                            ann.targetAudience === 'student'
                              ? t.announcementsPage.audienceStudent
                              : t.announcementsPage.audienceLecturer
                          }`
                        : ''}
                    </span>
                    {ann.priority === 'urgent' && (
                      <span className="text-[11px] font-semibold text-red-400">
                        {t.dashboard.urgentNotice}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-white">{ann.title}</p>
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {ann.content}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Activities & Quick Shortcuts */}
          <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              {t.dashboard.recentActivity} &amp; {t.dashboard.quickAccess}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('consultations')}
                  className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 text-left space-y-1 transition-colors"
                >
                  <Users className="h-4 w-4 text-blue-400" />
                  <p className="text-xs font-semibold text-white">
                    {t.dashboard.shortcutBook}
                  </p>
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('timetable')}
                  className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 text-left space-y-1 transition-colors"
                >
                  <CalendarClock className="h-4 w-4 text-amber-400" />
                  <p className="text-xs font-semibold text-white">
                    {ui.publishExamBtn}
                  </p>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('ai-assistant')}
                className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 text-left space-y-1 transition-colors"
              >
                <MessageSquare className="h-4 w-4 text-indigo-400" />
                <p className="text-xs font-semibold text-white">
                  {t.dashboard.shortcutChat}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('doc-intel')}
                className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 text-left space-y-1 transition-colors"
              >
                <FileText className="h-4 w-4 text-emerald-400" />
                <p className="text-xs font-semibold text-white">
                  {t.dashboard.shortcutDoc}
                </p>
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                {notifications.slice(0, 2).map((n) => (
                  <div key={n.id} className="text-xs text-slate-400">
                    <span className="font-medium text-slate-200">
                      {localizeText(n.title, language)}:
                    </span>{' '}
                    {localizeText(n.message, language)}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {activeAnnouncement &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            onClick={() => setActiveAnnouncement(null)}
          >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#0D1526] border border-slate-700 p-6 space-y-4 shadow-2xl animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-blue-400">
                  {translateCategory(activeAnnouncement.category, language)} ·{' '}
                  {activeAnnouncement.language.toUpperCase()}
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  {activeAnnouncement.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveAnnouncement(null)}
                aria-label={t.interactive.closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {activeAnnouncement.content}
            </p>
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {activeAnnouncement.authorName}
              </span>
              <div className="flex items-center gap-2">
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => {
                      onAskAi(
                        `Explain this university announcement clearly: "${activeAnnouncement.title}". Details: ${activeAnnouncement.content}`,
                      );
                      setActiveAnnouncement(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t.interactive.askAiAbout}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveAnnouncement(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white"
                >
                  {t.interactive.closeModal}
                </button>
              </div>
            </div>
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
