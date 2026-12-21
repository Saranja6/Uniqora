import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Download,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { EXTRA_UI, localizeText } from '../i18n/localizeContent';
import { TRANSLATIONS, translateDay } from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type { NavTab } from './DashboardHome';
import type { CourseItem, TimetableEntry, UserRole } from '../types/campus';
import {
  buildTimetableIcs,
  detectTimetableConflicts,
  getTimetableSessionHours,
  sortTimetableByTime,
  validateTimetableInput,
  type AppLanguage,
} from '../utils/academicLogic';

interface TimetableViewProps {
  language: AppLanguage;
  timetables: TimetableEntry[];
  courses: CourseItem[];
  userRole: UserRole;
  hallOptions?: Array<{ code: string; name: string }>;
  onRefresh: () => Promise<void>;
  onAskAi?: (prompt: string) => void;
  onNavigate?: (tab: NavTab) => void;
  onToast?: (message: string) => void;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export function TimetableView({
  language,
  timetables,
  courses,
  userRole,
  hallOptions = [],
  onRefresh,
  onAskAi,
  onToast,
}: TimetableViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const isAdmin = userRole === 'admin';
  const canManage = isAdmin || userRole === 'lecturer';
  const canModifySlot = (slot: TimetableEntry) =>
    isAdmin ? slot.sessionType === 'Exam' : userRole === 'lecturer' && slot.sessionType !== 'Exam';
  const [viewMode, setViewMode] = useState<'weekly' | 'daily' | 'exams'>(
    isAdmin ? 'exams' : 'weekly',
  );
  const todayIdx = new Date().getDay();
  const defaultDay = DAYS[Math.max(0, Math.min(4, todayIdx - 1))];
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [selectedSlot, setSelectedSlot] = useState<TimetableEntry | null>(null);

  // Admin / Lecturer add & edit state
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [courseCode, setCourseCode] = useState('CS304');
  const [courseTitle, setCourseTitle] = useState('');
  const [lecturerName, setLecturerName] = useState('Dr. Kavinda Perera');
  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [hallCode, setHallCode] = useState('LH-A1');
  const [hallName, setHallName] = useState('Main Lecture Hall A1');
  const [sessionType, setSessionType] = useState(isAdmin ? 'Exam' : 'Lecture');
  const [examDate, setExamDate] = useState('');
  const [semester, setSemester] = useState('Semester 5');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<
    'All' | 'Lecture' | 'Lab' | 'Tutorial' | 'Exam'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesFilters = (item: TimetableEntry) => {
    if (typeFilter !== 'All' && item.sessionType !== typeFilter) return false;
    if (!normalizedQuery) return true;
    return (
      item.courseCode.toLowerCase().includes(normalizedQuery) ||
      item.courseTitle.toLowerCase().includes(normalizedQuery) ||
      item.lecturerName.toLowerCase().includes(normalizedQuery) ||
      item.hallCode.toLowerCase().includes(normalizedQuery) ||
      item.hallName.toLowerCase().includes(normalizedQuery)
    );
  };

  const allExamCount = timetables.filter((item) => item.sessionType === 'Exam').length;
  const sessionHours = getTimetableSessionHours(timetables);
  const regularSessions = sortTimetableByTime(
    timetables.filter((item) => item.sessionType !== 'Exam' && matchesFilters(item)),
  );
  const examSessions = sortTimetableByTime(
    timetables.filter((item) => item.sessionType === 'Exam' && matchesFilters(item)),
  );
  const activeConflicts = detectTimetableConflicts(timetables);
  const previewDraftConflicts =
    showAdd && sessionType !== 'Exam' && startTime && endTime && endTime > startTime
      ? detectTimetableConflicts([
          ...timetables.filter((item) => item.id !== editingId),
          {
            id: -1,
            courseCode: courseCode.trim().toUpperCase() || 'NEW',
            dayOfWeek,
            startTime,
            endTime,
            sessionType,
          },
        ]).filter((c) => c.firstId === -1 || c.secondId === -1)
      : [];

  const handleExportIcs = () => {
    const ics = buildTimetableIcs(timetables);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uniqora-uov-timetable.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onToast?.(t.timetable.exportedToast);
  };

  const sessionTypeLabel = (type: string) => {
    const map = t.timetable.sessionTypes as Record<string, string>;
    return map[type] || type;
  };

  const resetForm = () => {
    setEditingId(null);
    setCourseCode('CS304');
    setCourseTitle('');
    setLecturerName('Dr. Kavinda Perera');
    setDayOfWeek('Monday');
    setStartTime('09:00');
    setEndTime('11:00');
    setHallCode('LH-A1');
    setHallName('Main Lecture Hall A1');
    setSessionType(isAdmin ? 'Exam' : 'Lecture');
    setExamDate('');
    setSemester('Semester 5');
    setError(null);
  };

  const openEditSlot = (slot: TimetableEntry) => {
    setEditingId(slot.id);
    setCourseCode(slot.courseCode);
    setCourseTitle(slot.courseTitle);
    setLecturerName(slot.lecturerName);
    setDayOfWeek(slot.dayOfWeek);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setHallCode(slot.hallCode);
    setHallName(slot.hallName);
    setSessionType(slot.sessionType);
    setExamDate(slot.examDate || '');
    setSemester(slot.semester || 'Semester 5');
    setError(null);
    setSelectedSlot(null);
    setShowAdd(true);
  };

  const handleQuickFillCourse = (code: string) => {
    const found = courses.find((c) => c.code === code);
    if (!found) return;
    setCourseCode(found.code);
    setCourseTitle(found.title);
    setSemester(found.semester || 'Semester 5');
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanTitle = courseTitle.trim() || `${courseCode.trim()} Academic Session`;
    const validationErr = validateTimetableInput({
      courseCode,
      courseTitle: cleanTitle,
      lecturerName,
      dayOfWeek,
      startTime,
      endTime,
      sessionType,
      examDate: sessionType === 'Exam' ? examDate : null,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        courseCode: courseCode.trim().toUpperCase(),
        courseTitle: cleanTitle,
        lecturerName: lecturerName.trim(),
        dayOfWeek,
        startTime,
        endTime,
        hallCode: hallCode.trim() || 'LH-A1',
        hallName: hallName.trim() || 'Main Lecture Hall A1',
        sessionType,
        examDate: sessionType === 'Exam' ? examDate || null : null,
        semester: semester.trim() || 'Semester 5',
      };

      if (editingId !== null) {
        await apiFetch(`/api/timetable/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onToast?.(t.timetable.updatedToast);
      } else {
        await apiFetch('/api/timetable', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast?.(t.timetable.addedToast);
      }
      resetForm();
      setShowAdd(false);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/timetable/${id}`, { method: 'DELETE' });
      if (editingId === id) {
        resetForm();
        setShowAdd(false);
      }
      if (selectedSlot?.id === id) setSelectedSlot(null);
      onToast?.(t.timetable.deletedToast);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove entry.');
    }
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.timetable.title}
          </h2>
          <p className="text-sm text-slate-400">{t.timetable.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800">
            {(
              [
                { id: 'weekly', label: t.timetable.weeklyTab },
                { id: 'daily', label: t.timetable.dailyTab },
                {
                  id: 'exams',
                  label: `${t.timetable.examsTab} (${allExamCount})`,
                },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  viewMode === m.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="timetable-export-ics-btn"
            onClick={handleExportIcs}
            disabled={timetables.length === 0}
            className="px-3 py-2 rounded-xl bg-[#0D1526] border border-slate-800 hover:border-blue-500/40 disabled:opacity-50 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            <span>{t.timetable.exportIcsBtn}</span>
          </button>

          <button
            type="button"
            data-testid="timetable-print-btn"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-[#0D1526] border border-slate-800 hover:border-blue-500/40 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-blue-400" />
            <span>{t.timetable.printBtn}</span>
          </button>

          {canManage && (
            <button
              type="button"
              data-testid="timetable-add-btn"
              onClick={() => {
                if (showAdd && editingId === null) {
                  setShowAdd(false);
                } else {
                  resetForm();
                  setShowAdd(true);
                }
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              {showAdd && editingId === null ? (
                <>
                  <X className="h-4 w-4" />
                  <span>{t.common.cancel}</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>
                    {isAdmin ? ui.publishExamBtn : t.timetable.addScheduleBtn}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {activeConflicts.length > 0 && (
        <div
          role="alert"
          data-testid="timetable-conflict-banner"
          className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              {t.timetable.conflictWarning} ({activeConflicts.length})
            </p>
            <p>
              {activeConflicts
                .map(
                  (c) =>
                    `${translateDay(c.dayOfWeek, language)}: ${c.firstCode} & ${c.secondCode} (${c.overlapWindow})`,
                )
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {showAdd && canManage && (
        <form
          onSubmit={handleAdd}
          data-testid="timetable-form"
          className="rounded-2xl bg-[#0D1526] border border-blue-500/40 p-6 space-y-4 shadow-xl animate-enter"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                {editingId !== null
                  ? isAdmin
                    ? ui.editExamTitle
                    : t.timetable.editFormTitle
                  : isAdmin
                    ? ui.publishExamBtn
                    : t.timetable.formTitle}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isAdmin ? ui.adminExamOnlyHint : ui.lecturerClassOnlyHint}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAdd(false);
              }}
              aria-label={t.common.cancel}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {courses.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label
                htmlFor="tt-quick-course"
                className="text-xs font-medium text-slate-400 shrink-0"
              >
                {t.timetable.quickCourseLabel}:
              </label>
              <select
                id="tt-quick-course"
                defaultValue=""
                onChange={(e) => handleQuickFillCourse(e.target.value)}
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white max-w-sm"
              >
                <option value="">—</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid sm:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder={t.timetable.courseCodePlaceholder}
              aria-label={t.timetable.courseCodePlaceholder}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white"
            />
            <input
              type="text"
              required
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder={t.timetable.courseTitlePlaceholder}
              aria-label={t.timetable.courseTitlePlaceholder}
              className="sm:col-span-2 rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              placeholder={t.timetable.semesterPlaceholder}
              aria-label={t.timetable.semesterPlaceholder}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div className="grid sm:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={lecturerName}
              onChange={(e) => setLecturerName(e.target.value)}
              placeholder={t.timetable.lecturerPlaceholder}
              aria-label={t.timetable.lecturerPlaceholder}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
              aria-label={ui.ariaDayOfWeek}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm text-white"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {translateDay(d, language)}
                </option>
              ))}
            </select>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              aria-label={ui.ariaStartTime}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm font-mono text-white"
            />
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              aria-label={ui.ariaEndTime}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm font-mono text-white"
            />
          </div>
          <div className="grid sm:grid-cols-4 gap-4">
            <input
              type="text"
              required
              list="uniqora-hall-codes"
              value={hallCode}
              onChange={(e) => {
                const nextCode = e.target.value;
                setHallCode(nextCode);
                const found = hallOptions.find(
                  (h) => h.code.toLowerCase() === nextCode.trim().toLowerCase(),
                );
                if (found) setHallName(found.name);
              }}
              placeholder={t.timetable.hallCodePlaceholder}
              aria-label={t.timetable.hallCodePlaceholder}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white"
            />
            {hallOptions.length > 0 && (
              <datalist id="uniqora-hall-codes">
                {hallOptions.map((h) => (
                  <option key={h.code} value={h.code}>
                    {h.name}
                  </option>
                ))}
              </datalist>
            )}
            <input
              type="text"
              required
              value={hallName}
              onChange={(e) => setHallName(e.target.value)}
              placeholder={t.timetable.hallNamePlaceholder}
              aria-label={t.timetable.hallNamePlaceholder}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
            <select
              value={isAdmin ? 'Exam' : sessionType}
              disabled={isAdmin}
              onChange={(e) => setSessionType(e.target.value)}
              aria-label={ui.ariaSessionType}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm text-white disabled:opacity-75"
            >
              {isAdmin ? (
                <option value="Exam">{t.timetable.sessionTypes.Exam}</option>
              ) : (
                <>
                  <option value="Lecture">{t.timetable.sessionTypes.Lecture}</option>
                  <option value="Lab">{t.timetable.sessionTypes.Lab}</option>
                  <option value="Tutorial">{t.timetable.sessionTypes.Tutorial}</option>
                </>
              )}
            </select>
            {(isAdmin || sessionType === 'Exam') && (
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                aria-label={ui.ariaExamDate}
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm font-mono text-white"
              />
            )}
          </div>
          {previewDraftConflicts.length > 0 && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>
                {t.timetable.formClashWarning}:{' '}
                {previewDraftConflicts
                  .map(
                    (c) =>
                      `${c.firstId === -1 ? c.secondCode : c.firstCode} (${c.overlapWindow})`,
                  )
                  .join(', ')}
              </span>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAdd(false);
              }}
              className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="timetable-submit-btn"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {editingId !== null
                ? t.timetable.updateEntryBtn
                : t.timetable.saveEntryBtn}
            </button>
          </div>
        </form>
      )}

      {/* Interactive Filter Toolbar, Color Legend & Weekly Hours Summary */}
      <div className="flex flex-col gap-3 print:hidden">
        <div
          data-testid="timetable-color-legend"
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          <button
            type="button"
            data-testid="timetable-filter-All"
            onClick={() => setTypeFilter('All')}
            className={`px-3 py-1.5 rounded-lg border font-medium transition-colors whitespace-nowrap ${
              typeFilter === 'All'
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#0D1526] border-slate-800 text-slate-300 hover:border-blue-500/40'
            }`}
          >
            {ui.allFilter(timetables.length)}
          </button>
          {(['Lecture', 'Lab', 'Tutorial', 'Exam'] as const).map((type) => {
            const active = typeFilter === type;
            return (
              <button
                key={type}
                type="button"
                data-session-type={type}
                data-testid={`timetable-filter-${type}`}
                onClick={() => {
                  const next = active ? 'All' : type;
                  setTypeFilter(next);
                  if (next === 'Exam') setViewMode('exams');
                  else if (viewMode === 'exams') setViewMode('weekly');
                }}
                className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  active
                    ? 'tt-session-card ring-1 ring-blue-400/60'
                    : 'bg-[#0D1526] border-slate-800 hover:border-slate-700'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-sm tt-legend-swatch shrink-0"
                  aria-hidden="true"
                />
                <span className="tt-accent-text font-medium">
                  {sessionTypeLabel(type)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            data-testid="timetable-hours-summary"
            className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap"
          >
            {ui.hoursSummary(
              sessionHours.total,
              sessionHours.lecture,
              sessionHours.lab,
              sessionHours.tutorial,
            )}
          </p>

          <div className="relative min-w-[200px] sm:w-56">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="timetable-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={ui.searchTimetablePlaceholder}
              aria-label={ui.searchTimetableAria}
              className="w-full rounded-xl bg-[#0D1526] border border-slate-800 focus:border-blue-500/50 pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={ui.clearSearchAria}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {viewMode === 'weekly' && (
        <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-4">
          {DAYS.map((day) => {
            const items = regularSessions.filter((s) => s.dayOfWeek === day);
            return (
              <div
                key={day}
                data-day-tone={day}
                className="rounded-2xl tt-day-col p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 tt-day-divider">
                  <h3 className="font-display text-sm font-semibold tt-day-heading">
                    {translateDay(day, language)}
                  </h3>
                  <span className="font-mono text-xs tt-day-heading font-semibold tabular-nums">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    {t.timetable.noSessions}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((slot) => (
                      <div
                        key={slot.id}
                        data-session-type={slot.sessionType}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedSlot(slot)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedSlot(slot);
                          }
                        }}
                        className="rounded-xl tt-session-card p-3 space-y-1.5 cursor-pointer card-interactive"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold tt-accent-text">
                            {slot.courseCode} · {sessionTypeLabel(slot.sessionType)}
                          </span>
                          {canManage && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditSlot(slot);
                                }}
                                aria-label={`Edit ${slot.courseCode} ${slot.dayOfWeek}`}
                                className="text-slate-400 hover:text-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDelete(slot.id);
                                }}
                                aria-label={`Delete ${slot.courseCode} ${slot.dayOfWeek}`}
                                className="text-slate-400 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-xs font-medium text-white leading-snug">
                          {localizeText(slot.courseTitle, language)}
                        </p>
                        <p className="font-mono text-[11px] tt-time-text font-medium tabular-nums">
                          {slot.startTime} – {slot.endTime}
                        </p>
                        <p className="text-[11px] text-slate-300">
                          {localizeText(slot.hallName, language)} ({slot.hallCode})
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {slot.lecturerName}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'daily' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                data-day-tone={day}
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  selectedDay === day
                    ? 'tt-day-tab-active'
                    : 'bg-[#0D1526] border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {translateDay(day, language)}
              </button>
            ))}
          </div>

          <div
            data-day-tone={selectedDay}
            className="rounded-2xl tt-day-col p-6 space-y-3"
          >
            <h3 className="font-display text-lg font-semibold tt-day-heading">
              {translateDay(selectedDay, language)} {t.timetable.scheduleSuffix}
            </h3>
            {regularSessions.filter((s) => s.dayOfWeek === selectedDay).length ===
            0 ? (
              <p className="text-sm text-slate-400 py-4">
                {t.timetable.noLecturesOnDay}
              </p>
            ) : (
              regularSessions
                .filter((s) => s.dayOfWeek === selectedDay)
                .map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    data-session-type={slot.sessionType}
                    onClick={() => setSelectedSlot(slot)}
                    className="w-full text-left rounded-xl tt-session-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 card-interactive"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold tt-accent-text">
                        {slot.courseCode} · {sessionTypeLabel(slot.sessionType)} ·{' '}
                        {localizeText(slot.semester, language)}
                      </p>
                      <h4 className="text-base font-semibold text-white">
                        {localizeText(slot.courseTitle, language)}
                      </h4>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          {slot.lecturerName}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {localizeText(slot.hallName, language)} ({slot.hallCode})
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-semibold tt-time-text tabular-nums flex items-center gap-2 shrink-0">
                      <Clock className="h-4 w-4" />
                      <span>
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>
                  </button>
                ))
            )}
          </div>
        </div>
      )}

      {viewMode === 'exams' && (
        <div
          data-session-type="Exam"
          className="rounded-2xl tt-session-card p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold tt-accent-text flex items-center gap-2">
            <Calendar className="h-5 w-5 tt-accent-text" />
            <span>{t.timetable.examsHeading}</span>
          </h3>
          {examSessions.length === 0 ? (
            <p className="text-sm text-slate-400">{t.timetable.noExams}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3 pr-4">{t.timetable.colCourse}</th>
                    <th className="py-3 pr-4">{t.timetable.colExam}</th>
                    <th className="py-3 pr-4">{t.timetable.colDate}</th>
                    <th className="py-3 pr-4">{t.timetable.colTime}</th>
                    <th className="py-3 pr-4">{t.timetable.colHall}</th>
                    <th className="py-3">{t.timetable.colLecturer}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {examSessions.map((exam) => (
                    <tr
                      key={exam.id}
                      data-session-type="Exam"
                      onClick={() => setSelectedSlot(exam)}
                      className="tt-exam-row cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold tt-accent-text">
                        {exam.courseCode}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-white">
                        {localizeText(exam.courseTitle, language)}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-300 tabular-nums">
                        {exam.examDate || t.dashboard.tbd}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs font-medium tt-time-text tabular-nums">
                        {exam.startTime} – {exam.endTime}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-300">
                        {localizeText(exam.hallName, language)} ({exam.hallCode})
                      </td>
                      <td className="py-3.5 text-xs text-slate-400">
                        {exam.lecturerName}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Enrolled Course Directory */}
      <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-blue-400" />
          <span>
            {t.timetable.registeredCourses} ({courses.length})
          </span>
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {courses.map((c, idx) => (
            <div
              key={c.id}
              data-course-tone={idx % 5}
              className="rounded-xl tt-course-card p-4 space-y-1"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold tt-accent-text">
                  {c.code}
                </span>
                <span className="text-slate-300 tabular-nums font-medium">
                  {c.credits} {t.timetable.creditsWord}
                </span>
              </div>
              <p className="text-sm font-medium text-white">
                {localizeText(c.title, language)}
              </p>
              <p className="text-xs text-slate-400">
                {localizeText(c.department, language)} ·{' '}
                {localizeText(c.semester, language)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {selectedSlot &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            data-testid="timetable-slot-modal"
            onClick={() => setSelectedSlot(null)}
          >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0D1526] border border-slate-700 p-6 space-y-4 shadow-2xl animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              data-session-type={selectedSlot.sessionType}
              className="flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="font-mono text-xs font-semibold tt-accent-text">
                  {selectedSlot.courseCode} ·{' '}
                  {sessionTypeLabel(selectedSlot.sessionType)}
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  {localizeText(selectedSlot.courseTitle, language)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                aria-label={t.interactive.closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              data-session-type={selectedSlot.sessionType}
              className="rounded-xl tt-session-card p-4 space-y-2 text-xs text-slate-300"
            >
              <p className="flex items-center gap-2 font-mono font-medium tt-time-text">
                <Clock className="h-4 w-4 shrink-0" />
                <span>
                  {selectedSlot.sessionType === 'Exam'
                    ? selectedSlot.examDate || t.dashboard.tbd
                    : translateDay(selectedSlot.dayOfWeek, language)}{' '}
                  · {selectedSlot.startTime} – {selectedSlot.endTime}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-400 shrink-0" />
                <span>
                  {localizeText(selectedSlot.hallName, language)} (
                  {selectedSlot.hallCode})
                </span>
              </p>
              <p className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{selectedSlot.lecturerName}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {canModifySlot(selectedSlot) ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditSlot(selectedSlot)}
                    className="px-3 py-2 rounded-xl border border-slate-700 hover:border-slate-600 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{t.timetable.editAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(selectedSlot.id)}
                    className="px-3 py-2 rounded-xl border border-red-500/30 text-xs font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.timetable.deleteAction}</span>
                  </button>
                </div>
              ) : (
                <span />
              )}
              <div className="flex flex-wrap items-center gap-2">
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => {
                      onAskAi(
                        `Summarize the key topics I should review to prepare for "${selectedSlot.courseTitle}" (${selectedSlot.courseCode}).`,
                      );
                      setSelectedSlot(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t.interactive.studyPlanBtn}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
