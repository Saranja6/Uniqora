import { useState, type FormEvent } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EXTRA_UI, localizeText } from '../i18n/localizeContent';
import {
  TRANSLATIONS,
  getDateLocale,
  translatePriority,
} from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type { AssignmentItem } from '../types/campus';
import {
  calculateAssignmentStats,
  sortAssignmentsByUrgency,
  type AppLanguage,
} from '../utils/academicLogic';

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface AssignmentsViewProps {
  language: AppLanguage;
  assignments: AssignmentItem[];
  onRefresh: () => Promise<void>;
  onAskAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
}

export function AssignmentsView({
  language,
  assignments,
  onRefresh,
  onAskAi,
  onToast,
}: AssignmentsViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const dateLocale = getDateLocale(language);

  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'urgent'>(
    'all',
  );
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('CS304');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(
    toDateTimeLocal(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()),
  );
  const [estimatedHours, setEstimatedHours] = useState(4);
  const [reminderEnabled, setReminderEnabled] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCourseCode('CS304');
    setDescription('');
    setDueDate(
      toDateTimeLocal(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()),
    );
    setEstimatedHours(4);
    setReminderEnabled(true);
    setError(null);
  };

  const openEditForm = (item: AssignmentItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCourseCode(item.courseCode);
    setDescription(item.description || '');
    setDueDate(toDateTimeLocal(item.dueDate));
    setEstimatedHours(item.estimatedHours || 4);
    setReminderEnabled(item.reminderEnabled);
    setError(null);
    setShowAddForm(true);
  };

  const now = new Date();
  const enriched = sortAssignmentsByUrgency(assignments, now);
  const stats = calculateAssignmentStats(assignments, now);

  const filtered = enriched.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.courseCode.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'pending') return item.status === 'pending';
    if (filter === 'completed') return item.status === 'completed';
    if (filter === 'urgent')
      return (
        item.status === 'pending' &&
        (item.priority === 'Critical' || item.priority === 'High')
      );
    return true;
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedCode = courseCode.trim().toUpperCase();
    if (trimmedTitle.length < 3 || trimmedCode.length < 2 || !dueDate) {
      setError(t.assignments.titlePlaceholder);
      return;
    }
    const isoDue = new Date(dueDate).toISOString();
    setSubmitting(true);
    try {
      if (editingId !== null) {
        await apiFetch(`/api/assignments/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: trimmedTitle,
            description: description.trim(),
            dueDate: isoDue,
            reminderEnabled,
          }),
        });
        onToast?.(ui.saveChangesBtn);
      } else {
        await apiFetch('/api/assignments', {
          method: 'POST',
          body: JSON.stringify({
            title: trimmedTitle,
            courseCode: trimmedCode,
            description: description.trim(),
            dueDate: isoDue,
            estimatedHours,
            reminderEnabled,
          }),
        });
      }
      resetForm();
      setShowAddForm(false);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: AssignmentItem) => {
    try {
      const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
      await apiFetch(`/api/assignments/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
        }),
      });
      onToast?.(
        nextStatus === 'completed'
          ? t.statuses.completed
          : t.statuses.pending,
      );
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleToggleReminder = async (item: AssignmentItem) => {
    try {
      await apiFetch(`/api/assignments/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ reminderEnabled: !item.reminderEnabled }),
      });
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update reminder.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/assignments/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete assignment.');
    }
  };

  const badgeStyle = (priority: string, status: string) => {
    if (status === 'completed') {
      return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
    }
    switch (priority) {
      case 'Critical':
        return 'bg-red-500/15 text-red-300 border-red-500/40';
      case 'High':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
      case 'Medium':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Header & Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.assignments.title}
          </h2>
          <p className="text-sm text-slate-400">{t.assignments.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showAddForm && editingId === null) {
              setShowAddForm(false);
            } else {
              resetForm();
              setShowAddForm(true);
            }
          }}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>
            {showAddForm && editingId === null
              ? t.assignments.closeFormBtn
              : t.assignments.addBtn}
          </span>
        </button>
      </div>

      {/* Interactive Priority Counts Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setFilter(filter === 'urgent' ? 'all' : 'urgent')}
          className={`rounded-xl bg-[#0D1526] border p-4 text-left card-interactive ${
            filter === 'urgent' ? 'border-red-500/60' : 'border-slate-800'
          }`}
        >
          <p className="text-xs text-slate-400">{t.assignments.criticalCard}</p>
          <p className="font-mono text-xl font-bold text-red-400 tabular-nums mt-1">
            {stats.byPriority.Critical}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setFilter(filter === 'urgent' ? 'all' : 'urgent')}
          className="rounded-xl bg-[#0D1526] border border-slate-800 hover:border-amber-500/40 p-4 text-left card-interactive"
        >
          <p className="text-xs text-slate-400">{t.assignments.highCard}</p>
          <p className="font-mono text-xl font-bold text-amber-300 tabular-nums mt-1">
            {stats.byPriority.High}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setFilter(filter === 'pending' ? 'all' : 'pending')}
          className={`rounded-xl bg-[#0D1526] border p-4 text-left card-interactive ${
            filter === 'pending' ? 'border-sky-500/60' : 'border-slate-800'
          }`}
        >
          <p className="text-xs text-slate-400">{t.assignments.mediumCard}</p>
          <p className="font-mono text-xl font-bold text-sky-300 tabular-nums mt-1">
            {stats.byPriority.Medium}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setFilter(filter === 'completed' ? 'all' : 'completed')}
          className={`rounded-xl bg-[#0D1526] border p-4 text-left card-interactive ${
            filter === 'completed' ? 'border-emerald-500/60' : 'border-slate-800'
          }`}
        >
          <p className="text-xs text-slate-400">{t.assignments.completedCard}</p>
          <p className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
            {stats.completed}
          </p>
        </button>
      </div>

      {/* Completion Progress Bar */}
      <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 px-4 py-3 flex items-center gap-4">
        <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-400 transition-all duration-300"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
        <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums whitespace-nowrap">
          {stats.completionRate}% · {stats.completed}/{stats.total}
        </span>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Add Assignment Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-white">
            {editingId !== null ? ui.editBtn : t.assignments.createTitle}
          </h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label
                htmlFor="assign-title"
                className="text-xs font-medium text-slate-300"
              >
                {t.assignments.titleLabel}
              </label>
              <input
                id="assign-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.assignments.titlePlaceholder}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="assign-course"
                className="text-xs font-medium text-slate-300"
              >
                {t.assignments.courseLabel}
              </label>
              <input
                id="assign-course"
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="CS301"
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="assign-date"
                className="text-xs font-medium text-slate-300"
              >
                {t.assignments.dueDateLabel}
              </label>
              <input
                id="assign-date"
                type="datetime-local"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="assign-hours"
                className="text-xs font-medium text-slate-300"
              >
                {t.assignments.effortLabel}
              </label>
              <input
                id="assign-hours"
                type="number"
                min={1}
                max={100}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="rounded border-slate-700 bg-[#060B18] text-blue-600"
                />
                <span>{t.assignments.reminderLabel}</span>
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="assign-desc"
              className="text-xs font-medium text-slate-300"
            >
              {t.assignments.notesLabel}
            </label>
            <textarea
              id="assign-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.assignments.notesPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddForm(false);
              }}
              className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:text-white"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="assignment-submit-btn"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
            >
              {submitting
                ? t.assignments.savingBtn
                : editingId !== null
                  ? ui.saveChangesBtn
                  : t.assignments.saveBtn}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800">
          {(
            [
              { id: 'all', label: `${t.assignments.filterAll} (${enriched.length})` },
              {
                id: 'pending',
                label: `${t.assignments.filterPending} (${stats.pending})`,
              },
              {
                id: 'urgent',
                label: `${t.assignments.filterUrgent} (${stats.critical + stats.high})`,
              },
              {
                id: 'completed',
                label: `${t.assignments.filterCompleted} (${stats.completed})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800 shrink-0">
            <button
              type="button"
              data-testid="assignments-view-list"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>{t.interactive.viewList}</span>
            </button>
            <button
              type="button"
              data-testid="assignments-view-board"
              onClick={() => setViewMode('board')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                viewMode === 'board'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{t.interactive.viewBoard}</span>
            </button>
          </div>

          <div className="relative flex-1 md:w-64">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.assignments.searchPlaceholder}
              aria-label={t.assignments.searchPlaceholder}
              className="w-full rounded-xl bg-[#0D1526] border border-slate-800 pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Assignments List or Kanban Board */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-10 text-center space-y-2">
          <p className="text-base font-medium text-white">
            {t.assignments.emptyTitle}
          </p>
          <p className="text-sm text-slate-400">{t.assignments.emptyDesc}</p>
        </div>
      ) : viewMode === 'board' ? (
        <div
          data-testid="assignments-board"
          className="grid md:grid-cols-3 gap-4 items-start"
        >
          {(
            [
              {
                key: 'urgent',
                title: t.assignments.filterUrgent,
                accent: 'text-red-400',
                items: filtered.filter(
                  (i) =>
                    i.status !== 'completed' &&
                    (i.priority === 'Critical' || i.priority === 'High'),
                ),
              },
              {
                key: 'pending',
                title: t.assignments.filterPending,
                accent: 'text-sky-300',
                items: filtered.filter(
                  (i) =>
                    i.status !== 'completed' &&
                    i.priority !== 'Critical' &&
                    i.priority !== 'High',
                ),
              },
              {
                key: 'completed',
                title: t.assignments.filterCompleted,
                accent: 'text-emerald-400',
                items: filtered.filter((i) => i.status === 'completed'),
              },
            ] as const
          ).map((col) => (
            <div
              key={col.key}
              className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-4 space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className={`font-display text-sm font-semibold ${col.accent}`}>
                  {col.title}
                </h3>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {col.items.length}
                </span>
              </div>
              {col.items.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">—</p>
              ) : (
                col.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#060B18] border border-slate-800 p-3.5 space-y-2.5 card-interactive"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-400">
                        {item.courseCode}
                      </span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          item.status !== 'completed' && item.isOverdue
                            ? 'text-red-400 font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.status !== 'completed' && item.isOverdue
                          ? ui.overdueWord
                          : item.status !== 'completed' && item.hoursRemaining < 24
                            ? `${Math.max(1, Math.round(item.hoursRemaining))}h · ${ui.dueWithin24h}`
                            : item.daysRemaining < 0
                              ? `${Math.abs(item.daysRemaining)}${t.assignments.daysOverdueSuffix}`
                              : item.daysRemaining === 0
                                ? t.assignments.dueToday
                                : `${item.daysRemaining}${t.assignments.daysLeftSuffix}`}
                      </span>
                    </div>
                    <p
                      className={`text-sm font-semibold ${
                        item.status === 'completed'
                          ? 'line-through text-slate-500'
                          : 'text-white'
                      }`}
                    >
                      {localizeText(item.title, language)}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 text-[11px] font-medium transition-colors"
                      >
                        {item.status === 'completed'
                          ? t.interactive.moveToPending
                          : t.interactive.moveToDone}
                      </button>
                      {onAskAi && item.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Create a concise step-by-step study plan for "${item.title}" (${item.courseCode}), due in ${Math.max(0, item.daysRemaining)} day(s).`,
                            )
                          }
                          aria-label={`${t.interactive.studyPlanBtn}: ${item.title}`}
                          className="p-1.5 rounded-lg border border-slate-800 text-cyan-400 hover:border-blue-500/40"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl bg-[#0D1526] border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                item.isUrgent
                  ? 'border-red-500/35'
                  : 'border-slate-800/90'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(item)}
                  aria-label={`Mark ${item.title} as ${item.status === 'completed' ? 'pending' : 'completed'}`}
                  className={`mt-1 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    item.status === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                      : 'border-slate-700 hover:border-blue-500'
                  }`}
                >
                  {item.status === 'completed' && (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                </button>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono font-semibold text-blue-400">
                      {item.courseCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.assignments.duePrefix}{' '}
                      {new Date(item.dueDate).toLocaleDateString(dateLocale, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {item.estimatedHours}
                      {t.assignments.estSuffix}
                    </span>
                  </div>
                  <h4
                    className={`font-display text-base font-semibold ${
                      item.status === 'completed'
                        ? 'line-through text-slate-500'
                        : 'text-white'
                    }`}
                  >
                    {localizeText(item.title, language)}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {localizeText(item.description, language)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                <div className="text-right mr-1">
                  <p className="font-mono text-xs font-semibold text-slate-200 tabular-nums flex items-center gap-1 justify-end">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span
                      className={
                        item.status !== 'completed' && item.isOverdue
                          ? 'text-red-400'
                          : ''
                      }
                    >
                      {item.status === 'completed'
                        ? t.statuses.completed
                        : item.isOverdue
                          ? ui.overdueWord
                          : item.hoursRemaining < 24
                            ? `${Math.max(1, Math.round(item.hoursRemaining))}h · ${ui.dueWithin24h}`
                            : item.daysRemaining < 0
                              ? `${Math.abs(item.daysRemaining)}${t.assignments.daysOverdueSuffix}`
                              : item.daysRemaining === 0
                                ? t.assignments.dueToday
                                : `${item.daysRemaining}${t.assignments.daysLeftSuffix}`}
                    </span>
                  </p>
                </div>

                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${badgeStyle(item.priority, item.status)}`}
                >
                  {item.status === 'completed'
                    ? t.statuses.completed
                    : translatePriority(item.priority, language)}
                </span>

                {onAskAi && item.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskAi(
                        `Create a concise step-by-step study plan for "${item.title}" (${item.courseCode}), due in ${Math.max(0, item.daysRemaining)} day(s).`,
                      )
                    }
                    title={t.interactive.studyPlanBtn}
                    aria-label={`${t.interactive.studyPlanBtn}: ${item.title}`}
                    className="p-2 rounded-lg border border-slate-800 bg-[#060B18] text-cyan-400 hover:text-white hover:border-blue-500/40 transition-colors"
                  >
                    <Sparkles className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleReminder(item)}
                  aria-label={`Toggle reminder for ${item.title}`}
                  title={
                    item.reminderEnabled
                      ? t.assignments.reminderOn
                      : t.assignments.reminderMuted
                  }
                  className="p-2 rounded-lg border border-slate-800 bg-[#060B18] text-slate-400 hover:text-white transition-colors"
                >
                  {item.reminderEnabled ? (
                    <Bell className="h-4 w-4 text-blue-400" />
                  ) : (
                    <BellOff className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  aria-label={`${ui.editBtn} ${item.title}`}
                  title={ui.editBtn}
                  className="p-2 rounded-lg border border-slate-800 bg-[#060B18] text-slate-400 hover:text-white transition-colors"
                >
                  <Pencil className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="p-2 rounded-lg border border-slate-800 bg-[#060B18] text-slate-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
