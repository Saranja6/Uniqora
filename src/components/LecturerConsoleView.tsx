import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from 'lucide-react';
import {
  TRANSLATIONS,
  translateCategory,
  translateStatus,
} from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type {
  AnnouncementItem,
  ConsultationBooking,
  ConsultationSlot,
  UserSession,
} from '../types/campus';
import {
  ANNOUNCEMENT_CATEGORIES,
  sortAnnouncementsByPinned,
  type AnnouncementAudience,
  type AppLanguage,
} from '../utils/academicLogic';

interface LecturerConsoleViewProps {
  user: UserSession;
  language: AppLanguage;
  announcements: AnnouncementItem[];
  onRefreshDashboard: () => Promise<void>;
  onNavigateAnnouncements?: () => void;
  onNavigateTimetable?: () => void;
}

export function LecturerConsoleView({
  user,
  language,
  announcements,
  onRefreshDashboard,
  onNavigateAnnouncements,
  onNavigateTimetable,
}: LecturerConsoleViewProps) {
  const t = TRANSLATIONS[language];
  const [slots, setSlots] = useState<ConsultationSlot[]>([]);
  const [bookings, setBookings] = useState<ConsultationBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Slot Form
  const [slotDate, setSlotDate] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('14:30');
  const [location, setLocation] = useState('Computing Tower · Room 402');
  const [mode, setMode] = useState<'In-Person' | 'Online'>('In-Person');

  // Announcement Form
  const [editingAnnId, setEditingAnnId] = useState<number | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState('Academic');
  const [annLanguage, setAnnLanguage] = useState<AppLanguage>(language);
  const [annPriority, setAnnPriority] = useState<'normal' | 'urgent'>('normal');
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>('everyone');
  const [annPinned, setAnnPinned] = useState(false);

  const audienceLabel = (aud?: string) => {
    if (aud === 'student') return t.announcementsPage.audienceStudent;
    if (aud === 'lecturer') return t.announcementsPage.audienceLecturer;
    return t.announcementsPage.audienceEveryone;
  };

  // Note per booking
  const [notesByBooking, setNotesByBooking] = useState<Record<number, string>>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        slots: ConsultationSlot[];
        bookings: ConsultationBooking[];
      }>('/api/consultations');
      setSlots(res.slots);
      setBookings(res.bookings);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load lecturer schedule.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateSlot = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await apiFetch('/api/consultations/slots', {
        method: 'POST',
        body: JSON.stringify({ slotDate, startTime, endTime, location, mode }),
      });
      setFeedback(t.lecturer.slotPublishedMsg);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create slot.');
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      await apiFetch(`/api/consultations/slots/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove slot.');
    }
  };

  const handleBookingDecision = async (
    id: number,
    status: 'accepted' | 'rejected',
  ) => {
    setError(null);
    try {
      await apiFetch(`/api/consultations/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          lecturerNote: notesByBooking[id] || '',
        }),
      });
      setFeedback(
        `${t.lecturer.appointmentUpdatedPrefix} ${translateStatus(status, language)}`,
      );
      await loadData();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update appointment.',
      );
    }
  };

  const resetAnnouncementForm = () => {
    setEditingAnnId(null);
    setAnnTitle('');
    setAnnContent('');
    setAnnCategory('Academic');
    setAnnLanguage(language);
    setAnnPriority('normal');
    setAnnAudience('everyone');
    setAnnPinned(false);
  };

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      if (editingAnnId !== null) {
        await apiFetch(`/api/announcements/${editingAnnId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            category: annCategory,
            language: annLanguage,
            priority: annPriority,
            targetAudience: annAudience,
            isPinned: annPinned,
          }),
        });
        setFeedback(t.announcementsPage.updatedToast);
      } else {
        await apiFetch('/api/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            category: annCategory,
            language: annLanguage,
            priority: annPriority,
            targetAudience: annAudience,
            isPinned: annPinned,
          }),
        });
        setFeedback(t.announcementsPage.publishedToast);
      }
      resetAnnouncementForm();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to publish announcement.',
      );
    }
  };

  const handleTogglePinAnnouncement = async (item: AnnouncementItem) => {
    setError(null);
    try {
      await apiFetch(`/api/announcements/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !item.isPinned }),
      });
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update announcement.',
      );
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/announcements/${id}`, { method: 'DELETE' });
      if (editingAnnId === id) resetAnnouncementForm();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete announcement.',
      );
    }
  };

  const managedAnnouncements = sortAnnouncementsByPinned(
    user.role === 'admin'
      ? announcements
      : announcements.filter((a) => a.authorId === user.id),
  );

  const pendingBookings = bookings.filter((b) => b.status === 'pending');

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.lecturer.title}
          </h2>
          <p className="text-sm text-slate-400">{t.lecturer.subtitle}</p>
        </div>
        {onNavigateTimetable && (
          <button
            type="button"
            onClick={onNavigateTimetable}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>{t.timetable.manageTimetableBtn}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl bg-[#0D1526] border border-slate-800 p-4">
          <p className="text-xs text-slate-400">{t.lecturer.pendingRequests}</p>
          <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums mt-1">
            {pendingBookings.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#0D1526] border border-slate-800 p-4">
          <p className="text-xs text-slate-400">
            {t.lecturer.totalAppointments}
          </p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {bookings.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#0D1526] border border-slate-800 p-4">
          <p className="text-xs text-slate-400">{t.lecturer.publishedSlots}</p>
          <p className="font-mono text-2xl font-bold text-cyan-300 tabular-nums mt-1">
            {slots.length}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Consultation Booking Requests */}
        <section className="lg:col-span-7 rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            {t.lecturer.requestsHeading} ({bookings.length})
          </h3>

          {loading ? (
            <p className="text-sm text-slate-400">
              {t.lecturer.loadingRequests}
            </p>
          ) : bookings.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              {t.lecturer.noRequests}
            </p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => {
                const slot = slots.find((s) => s.id === b.slotId);
                return (
                  <div
                    key={b.id}
                    className="rounded-xl bg-[#060B18] border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {b.topic}
                        </p>
                        <p className="text-xs text-slate-400">
                          {b.studentName} ({b.studentEmail})
                        </p>
                        {slot && (
                          <p className="font-mono text-xs text-cyan-300 mt-1 tabular-nums">
                            <Clock className="h-3.5 w-3.5 inline mr-1" />
                            {slot.slotDate} · {slot.startTime}–{slot.endTime} ·{' '}
                            {slot.location}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-300">
                        {translateStatus(b.status, language)}
                      </span>
                    </div>

                    {b.notes && (
                      <p className="text-xs text-slate-400">{b.notes}</p>
                    )}

                    {b.status === 'pending' && (
                      <div className="space-y-2 pt-2 border-t border-slate-800/80">
                        <input
                          type="text"
                          value={notesByBooking[b.id] ?? ''}
                          onChange={(e) =>
                            setNotesByBooking((prev) => ({
                              ...prev,
                              [b.id]: e.target.value,
                            }))
                          }
                          placeholder={t.lecturer.notePlaceholder}
                          aria-label={`Lecturer note for ${b.studentName}`}
                          className="w-full rounded-lg bg-[#0D1526] border border-slate-800 px-3 py-2 text-xs text-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingDecision(b.id, 'accepted')
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.lecturer.acceptBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingDecision(b.id, 'rejected')
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{t.lecturer.rejectBtn}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Create Slot + Publish Announcement */}
        <div className="lg:col-span-5 space-y-6">
          {/* Create Consultation Slot */}
          <form
            onSubmit={handleCreateSlot}
            className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <CalendarPlus className="h-4 w-4 text-blue-400" />
              <span>{t.lecturer.createSlotTitle}</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                aria-label="Slot date"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs font-mono text-white"
              />
              <select
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value === 'Online' ? 'Online' : 'In-Person')
                }
                aria-label="Consultation mode"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="In-Person">{t.consultations.modeInPerson}</option>
                <option value="Online">{t.consultations.modeOnline}</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                aria-label="Slot start time"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs font-mono text-white"
              />
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                aria-label="Slot end time"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t.lecturer.locationPlaceholder}
              aria-label={t.lecturer.locationPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              {t.lecturer.publishSlotBtn}
            </button>

            {slots.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2 max-h-40 overflow-y-auto">
                {slots.slice(0, 5).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs text-slate-400"
                  >
                    <span className="font-mono truncate">
                      {s.slotDate} {s.startTime} ·{' '}
                      {s.isAvailable ? t.statuses.open : t.statuses.booked}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(s.id)}
                      aria-label={`Delete slot ${s.slotDate} ${s.startTime}`}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Publish / Manage Announcements */}
          <form
            onSubmit={handlePublishAnnouncement}
            className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-cyan-400" />
                <span>
                  {editingAnnId !== null
                    ? t.announcementsPage.editTitle
                    : t.lecturer.publishNoticeTitle}
                </span>
              </h3>
              {onNavigateAnnouncements && (
                <button
                  type="button"
                  onClick={onNavigateAnnouncements}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                >
                  {t.announcementsPage.viewAllBtn}
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder={t.lecturer.headlinePlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
            />
            <div className="space-y-1">
              <label
                htmlFor="lecturer-ann-audience"
                className="text-[11px] font-medium text-slate-400"
              >
                {t.announcementsPage.audienceLabel}
              </label>
              <select
                id="lecturer-ann-audience"
                value={annAudience}
                onChange={(e) =>
                  setAnnAudience(e.target.value as AnnouncementAudience)
                }
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-2.5 py-2 text-xs text-white"
              >
                <option value="everyone">
                  {t.announcementsPage.audienceEveryone}
                </option>
                <option value="student">
                  {t.announcementsPage.audienceStudent}
                </option>
                <option value="lecturer">
                  {t.announcementsPage.audienceLecturer}
                </option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                aria-label="Announcement category"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-2.5 py-2 text-xs text-white"
              >
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat, language)}
                  </option>
                ))}
              </select>
              <select
                value={annLanguage}
                onChange={(e) => setAnnLanguage(e.target.value as AppLanguage)}
                aria-label="Announcement language"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-2.5 py-2 text-xs text-white"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ்</option>
                <option value="si">සිංහල</option>
              </select>
              <select
                value={annPriority}
                onChange={(e) =>
                  setAnnPriority(
                    e.target.value === 'urgent' ? 'urgent' : 'normal',
                  )
                }
                aria-label="Announcement priority"
                className="rounded-xl bg-[#060B18] border border-slate-800 px-2.5 py-2 text-xs text-white"
              >
                <option value="normal">{t.statuses.normal}</option>
                <option value="urgent">{t.statuses.urgent}</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder={t.lecturer.noticeBodyPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="rounded border-slate-700 accent-[#D9A159]"
              />
              <Pin className="h-3.5 w-3.5 text-cyan-400" />
              <span>{t.announcementsPage.pinLabel}</span>
            </label>
            <div className="flex items-center gap-2">
              {editingAnnId !== null && (
                <button
                  type="button"
                  onClick={resetAnnouncementForm}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white"
                >
                  {t.common.cancel}
                </button>
              )}
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                {editingAnnId !== null
                  ? t.announcementsPage.saveBtn
                  : `${t.lecturer.publishNoticeBtn} (${announcements.length} ${t.lecturer.totalWord})`}
              </button>
            </div>

            {managedAnnouncements.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2 max-h-56 overflow-y-auto">
                {managedAnnouncements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-[#060B18] border border-slate-800 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-blue-400 flex items-center gap-1">
                        {a.isPinned && (
                          <Pin className="h-3 w-3 text-cyan-400 shrink-0" />
                        )}
                        <span>
                          {translateCategory(a.category, language)} ·{' '}
                          {a.language.toUpperCase()} ·{' '}
                          {audienceLabel(a.targetAudience)}
                        </span>
                      </p>
                      <p className="text-xs font-semibold text-white truncate">
                        {a.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePinAnnouncement(a)}
                        aria-label={`Toggle pin ${a.title}`}
                        className="p-1 text-slate-500 hover:text-cyan-300"
                      >
                        {a.isPinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnId(a.id);
                          setAnnTitle(a.title);
                          setAnnContent(a.content);
                          setAnnCategory(a.category);
                          setAnnLanguage(a.language);
                          setAnnPriority(a.priority);
                          setAnnAudience(a.targetAudience || 'everyone');
                          setAnnPinned(a.isPinned);
                        }}
                        aria-label={`Edit ${a.title}`}
                        className="p-1 text-slate-500 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteAnnouncement(a.id)}
                        aria-label={`Delete ${a.title}`}
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
