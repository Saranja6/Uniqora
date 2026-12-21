import { useEffect, useState, type FormEvent } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { EXTRA_UI, localizeText } from '../i18n/localizeContent';
import { TRANSLATIONS, translateStatus } from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type {
  ConsultationBooking,
  ConsultationSlot,
  LecturerSummary,
} from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface ConsultationsViewProps {
  language: AppLanguage;
  onRefreshDashboard?: () => Promise<void>;
}

export function ConsultationsView({
  language,
  onRefreshDashboard,
}: ConsultationsViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const [lecturers, setLecturers] = useState<LecturerSummary[]>([]);
  const [slots, setSlots] = useState<ConsultationSlot[]>([]);
  const [bookings, setBookings] = useState<ConsultationBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [selectedLecturerId, setSelectedLecturerId] = useState<string>('all');
  const [historyTab, setHistoryTab] = useState<'active' | 'past' | 'all'>('all');
  const [bookingSlot, setBookingSlot] = useState<ConsultationSlot | null>(null);
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        lecturers: LecturerSummary[];
        slots: ConsultationSlot[];
        bookings: ConsultationBooking[];
      }>('/api/consultations');
      setLecturers(res.lecturers);
      setSlots(res.slots);
      setBookings(res.bookings);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load consultations.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const visibleSlots = slots.filter(
    (s) =>
      selectedLecturerId === 'all' ||
      String(s.lecturerId) === selectedLecturerId,
  );
  const visibleBookings = bookings.filter((b) => {
    if (historyTab === 'active') return b.status === 'pending' || b.status === 'accepted';
    if (historyTab === 'past') return b.status === 'rejected' || b.status === 'cancelled';
    return true;
  });

  const handleBookSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingSlot) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/consultations/book', {
        method: 'POST',
        body: JSON.stringify({
          slotId: bookingSlot.id,
          topic,
          notes,
        }),
      });
      setBookingSlot(null);
      setTopic('');
      setNotes('');
      setSuccessMsg(t.consultations.submittedSuccess);
      await loadData();
      if (onRefreshDashboard) await onRefreshDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    setError(null);
    try {
      await apiFetch(`/api/consultations/bookings/${bookingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    }
  };

  const statusStyle = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
      case 'rejected':
        return 'bg-red-500/15 text-red-300 border-red-500/35';
      case 'cancelled':
        return 'bg-slate-800 text-slate-400 border-slate-700';
      default:
        return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    }
  };

  const modeLabel = (m: string) =>
    m === 'Online' ? t.consultations.modeOnline : t.consultations.modeInPerson;

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.consultations.title}
          </h2>
          <p className="text-sm text-slate-400">{t.consultations.subtitle}</p>
        </div>

        <select
          value={selectedLecturerId}
          onChange={(e) => setSelectedLecturerId(e.target.value)}
          aria-label={t.consultations.allLecturers}
          className="rounded-xl bg-[#0D1526] border border-slate-800 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
        >
          <option value="all">
            {t.consultations.allLecturers} ({lecturers.length})
          </option>
          {lecturers.map((lec) => (
            <option key={lec.id} value={String(lec.id)}>
              {lec.fullName} · {localizeText(lec.department, language)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200">
          {successMsg}
        </div>
      )}

      {/* Booking Modal / Inline Drawer */}
      {bookingSlot && (
        <form
          onSubmit={handleBookSubmit}
          className="rounded-2xl bg-[#0D1526] border border-blue-500/40 p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                {t.consultations.requestTitlePrefix} {bookingSlot.lecturerName}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                {bookingSlot.slotDate} · {bookingSlot.startTime}–
                {bookingSlot.endTime} · {bookingSlot.location} (
                {modeLabel(bookingSlot.mode)})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBookingSlot(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              {t.consultations.closeBtn}
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="consult-topic"
              className="text-xs font-medium text-slate-300"
            >
              {t.consultations.topicLabel}
            </label>
            <input
              id="consult-topic"
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t.consultations.topicPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="consult-notes"
              className="text-xs font-medium text-slate-300"
            >
              {t.consultations.notesLabel}
            </label>
            <textarea
              id="consult-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.consultations.notesPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBookingSlot(null)}
              className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              {submitting
                ? t.consultations.submittingBtn
                : t.consultations.confirmBtn}
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Available Slots */}
        <section className="lg:col-span-7 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            {t.consultations.availableSlotsHeading}
          </h3>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-[#0D1526] border border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : visibleSlots.length === 0 ? (
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-8 text-center text-sm text-slate-400">
              {t.consultations.noSlots}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-blue-400 font-medium">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>{slot.lecturerName}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">
                        {localizeText(slot.department, language)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 font-mono tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                        {slot.slotDate}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-cyan-400" />
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      {slot.mode === 'Online' ? (
                        <Video className="h-3.5 w-3.5 text-indigo-400" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                      )}
                      {slot.location} · {modeLabel(slot.mode)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {slot.isAvailable ? (
                      <button
                        type="button"
                        onClick={() => setBookingSlot(slot)}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                      >
                        {t.consultations.requestBtn}
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-slate-800 text-xs text-slate-500 whitespace-nowrap">
                        {t.statuses.reserved}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Booking Requests & History */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-white">
              {t.consultations.yourAppointments} ({visibleBookings.length})
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800">
              {(
                [
                  { id: 'all', label: ui.historyTabAll },
                  { id: 'active', label: ui.historyTabActive },
                  { id: 'past', label: ui.historyTabPast },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`consult-history-${tab.id}`}
                  onClick={() => setHistoryTab(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                    historyTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleBookings.length === 0 ? (
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-8 text-center text-sm text-slate-400">
              {t.consultations.noBookings}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleBookings.map((b) => {
                const slot = slots.find((s) => s.id === b.slotId);
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-white">
                        {b.topic}
                      </h4>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${statusStyle(b.status)}`}
                      >
                        {translateStatus(b.status, language)}
                      </span>
                    </div>

                    {slot && (
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        {slot.lecturerName} · {slot.slotDate} ({slot.startTime})
                      </p>
                    )}

                    {b.notes && (
                      <p className="text-xs text-slate-400">{b.notes}</p>
                    )}
                    {b.lecturerNote && (
                      <p className="text-xs text-cyan-300 bg-[#060B18] border border-slate-800 rounded-lg p-2.5">
                        {t.consultations.lecturerNotePrefix} {b.lecturerNote}
                      </p>
                    )}

                    {b.status === 'pending' && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(b.id)}
                          className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{t.consultations.cancelPending}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
