import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  TRANSLATIONS,
  getDateLocale,
  translateCategory,
  translateStatus,
} from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type { AnnouncementItem, UserSession } from '../types/campus';
import {
  ANNOUNCEMENT_CATEGORIES,
  sortAnnouncementsByPinned,
  validateAnnouncementInput,
  type AnnouncementAudience,
  type AppLanguage,
} from '../utils/academicLogic';

interface AnnouncementsViewProps {
  user: UserSession;
  language: AppLanguage;
  announcements: AnnouncementItem[];
  onRefresh: () => Promise<void>;
  onAskAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
}

type StatusFilter = 'all' | 'urgent' | 'pinned';

export function AnnouncementsView({
  user,
  language,
  announcements,
  onRefresh,
  onAskAi,
  onToast,
}: AnnouncementsViewProps) {
  const t = TRANSLATIONS[language];
  const tp = t.announcementsPage;
  const dateLocale = getDateLocale(language);

  const canPublish = user.role === 'admin' || user.role === 'lecturer';

  const canManageItem = (item: AnnouncementItem) =>
    user.role === 'admin' ||
    (user.role === 'lecturer' && item.authorId === user.id);

  // Filters
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | AppLanguage>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [audienceFilter, setAudienceFilter] = useState<'all' | AnnouncementAudience>('all');

  // Composer state (create / edit)
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>('Academic');
  const [annLang, setAnnLang] = useState<AppLanguage>(language);
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [targetAudience, setTargetAudience] = useState<AnnouncementAudience>('everyone');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  const audienceLabel = (aud?: string) => {
    if (aud === 'student') return tp.audienceStudent;
    if (aud === 'lecturer') return tp.audienceLecturer;
    return tp.audienceEveryone;
  };

  const sortedAnnouncements = useMemo(
    () => sortAnnouncementsByPinned(announcements),
    [announcements],
  );

  const stats = useMemo(() => {
    const pinned = announcements.filter((a) => a.isPinned).length;
    const urgent = announcements.filter((a) => a.priority === 'urgent').length;
    const mine = announcements.filter((a) => a.authorId === user.id).length;
    return {
      total: announcements.length,
      pinned,
      urgent,
      mine,
    };
  }, [announcements, user.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedAnnouncements.filter((a) => {
      if (langFilter !== 'all' && a.language !== langFilter) return false;
      if (statusFilter === 'urgent' && a.priority !== 'urgent') return false;
      if (statusFilter === 'pinned' && !a.isPinned) return false;
      if (audienceFilter !== 'all' && (a.targetAudience || 'everyone') !== audienceFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [sortedAnnouncements, query, langFilter, statusFilter, audienceFilter]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('Academic');
    setAnnLang(language);
    setPriority('normal');
    setTargetAudience('everyone');
    setIsPinned(false);
    setFormError(null);
  };

  const openNewComposer = () => {
    resetComposer();
    setComposerOpen(true);
  };

  const openEditComposer = (item: AnnouncementItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category);
    setAnnLang(item.language);
    setPriority(item.priority);
    setTargetAudience(item.targetAudience || 'everyone');
    setIsPinned(item.isPinned);
    setFormError(null);
    setComposerOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPageError(null);

    const validationErr = validateAnnouncementInput({
      title,
      content,
      language: annLang,
      targetAudience,
    });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await apiFetch(`/api/announcements/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            category,
            language: annLang,
            priority,
            targetAudience,
            isPinned,
          }),
        });
        onToast?.(tp.updatedToast);
      } else {
        await apiFetch('/api/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            category,
            language: annLang,
            priority,
            targetAudience,
            isPinned,
          }),
        });
        onToast?.(tp.publishedToast);
      }
      resetComposer();
      setComposerOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save announcement.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (item: AnnouncementItem) => {
    setPageError(null);
    try {
      await apiFetch(`/api/announcements/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !item.isPinned }),
      });
      onToast?.(!item.isPinned ? tp.pinnedToast : tp.unpinnedToast);
      await onRefresh();
    } catch (err: unknown) {
      setPageError(
        err instanceof Error ? err.message : 'Unable to update pin state.',
      );
    }
  };

  const handleDelete = async (item: AnnouncementItem) => {
    setPageError(null);
    try {
      await apiFetch(`/api/announcements/${item.id}`, { method: 'DELETE' });
      if (editingId === item.id) {
        resetComposer();
        setComposerOpen(false);
      }
      onToast?.(tp.deletedToast);
      await onRefresh();
    } catch (err: unknown) {
      setPageError(
        err instanceof Error ? err.message : 'Unable to delete announcement.',
      );
    }
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    langFilter !== 'all' ||
    statusFilter !== 'all' ||
    audienceFilter !== 'all';

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
            <Megaphone className="h-6 w-6 text-cyan-400 shrink-0" />
            <span>{tp.title}</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {canPublish ? tp.subtitleStaff : tp.subtitleStudent}
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            data-testid="new-announcement-btn"
            onClick={() =>
              composerOpen && editingId === null
                ? setComposerOpen(false)
                : openNewComposer()
            }
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 whitespace-nowrap"
          >
            {composerOpen && editingId === null ? (
              <>
                <X className="h-4 w-4" />
                <span>{t.common.cancel}</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>{tp.newBtn}</span>
              </>
            )}
          </button>
        )}
      </div>

      {pageError && (
        <div
          role="alert"
          className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200"
        >
          {pageError}
        </div>
      )}

      {/* Summary Metrics */}
      <div
        className={`grid grid-cols-2 ${canPublish ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}
      >
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left rounded-xl bg-[#0D1526] border p-4 transition-colors ${
            statusFilter === 'all'
              ? 'border-blue-500'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <p className="text-xs text-slate-400">{tp.statTotal}</p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {stats.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('pinned')}
          className={`text-left rounded-xl bg-[#0D1526] border p-4 transition-colors ${
            statusFilter === 'pinned'
              ? 'border-blue-500'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <p className="text-xs text-slate-400">{tp.statPinned}</p>
          <p className="font-mono text-2xl font-bold text-cyan-300 tabular-nums mt-1">
            {stats.pinned}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('urgent')}
          className={`text-left rounded-xl bg-[#0D1526] border p-4 transition-colors ${
            statusFilter === 'urgent'
              ? 'border-blue-500'
              : 'border-slate-800 hover:border-slate-700'
          }`}
        >
          <p className="text-xs text-slate-400">{tp.statUrgent}</p>
          <p className="font-mono text-2xl font-bold text-red-400 tabular-nums mt-1">
            {stats.urgent}
          </p>
        </button>

        {canPublish && (
          <div className="rounded-xl bg-[#0D1526] border border-slate-800 p-4">
            <p className="text-xs text-slate-400">{tp.statMine}</p>
            <p className="font-mono text-2xl font-bold text-blue-300 tabular-nums mt-1">
              {stats.mine}
            </p>
          </div>
        )}
      </div>

      {/* Inline Publish / Edit Form (Admin & Lecturer only) */}
      {canPublish && composerOpen && (
        <form
          onSubmit={handleSubmit}
          data-testid="announcement-composer-form"
          className="rounded-2xl bg-[#0D1526] border border-blue-500/40 p-6 space-y-4 shadow-xl animate-enter"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-cyan-400" />
              <span>{editingId !== null ? tp.editTitle : tp.publishTitle}</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                resetComposer();
                setComposerOpen(false);
              }}
              aria-label={t.common.cancel}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-200"
            >
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="ann-title-input"
              className="text-xs font-medium text-slate-300"
            >
              {tp.headlineLabel}
            </label>
            <input
              id="ann-title-input"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tp.headlinePlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="ann-audience-select"
                className="text-xs font-medium text-slate-300"
              >
                {tp.audienceLabel}
              </label>
              <select
                id="ann-audience-select"
                data-testid="ann-audience-select"
                value={targetAudience}
                onChange={(e) =>
                  setTargetAudience(e.target.value as AnnouncementAudience)
                }
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3 py-2.5 text-xs text-white outline-none"
              >
                <option value="everyone">{tp.audienceEveryone}</option>
                <option value="student">{tp.audienceStudent}</option>
                <option value="lecturer">{tp.audienceLecturer}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ann-category-select"
                className="text-xs font-medium text-slate-300"
              >
                {tp.categoryLabel}
              </label>
              <select
                id="ann-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3 py-2.5 text-xs text-white outline-none"
              >
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat, language)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ann-lang-select"
                className="text-xs font-medium text-slate-300"
              >
                {tp.languageLabel}
              </label>
              <select
                id="ann-lang-select"
                value={annLang}
                onChange={(e) => setAnnLang(e.target.value as AppLanguage)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3 py-2.5 text-xs text-white outline-none"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ்</option>
                <option value="si">සිංහල</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ann-priority-select"
                className="text-xs font-medium text-slate-300"
              >
                {tp.priorityLabel}
              </label>
              <select
                id="ann-priority-select"
                value={priority}
                onChange={(e) =>
                  setPriority(
                    e.target.value === 'urgent' ? 'urgent' : 'normal',
                  )
                }
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3 py-2.5 text-xs text-white outline-none"
              >
                <option value="normal">{t.statuses.normal}</option>
                <option value="urgent">{t.statuses.urgent}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ann-content-input"
              className="text-xs font-medium text-slate-300"
            >
              {tp.bodyLabel}
            </label>
            <textarea
              id="ann-content-input"
              rows={4}
              required
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={tp.bodyPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 px-3.5 py-2.5 text-sm text-white outline-none resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-slate-700 accent-[#D9A159]"
              />
              <Pin className="h-3.5 w-3.5 text-cyan-400" />
              <span>{tp.pinLabel}</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetComposer();
                  setComposerOpen(false);
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-medium text-slate-300 hover:text-white"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="announcement-submit-btn"
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {submitting
                  ? tp.publishingBtn
                  : editingId !== null
                    ? tp.saveBtn
                    : tp.publishBtn}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tp.searchPlaceholder}
            aria-label={tp.searchPlaceholder}
            className="w-full rounded-xl bg-[#060B18] border border-slate-800 focus:border-blue-500 pl-10 pr-3.5 py-2 text-xs text-white outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#060B18] border border-slate-800 p-1">
            {(
              [
                { id: 'all', label: tp.allLanguages },
                { id: 'en', label: 'EN' },
                { id: 'ta', label: 'தமிழ்' },
                { id: 'si', label: 'සිංහල' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLangFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  langFilter === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-[#060B18] border border-slate-800 p-1">
            {(
              [
                { id: 'all', label: tp.filterAll },
                { id: 'urgent', label: tp.filterUrgent },
                { id: 'pinned', label: tp.filterPinned },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {canPublish && (
            <select
              value={audienceFilter}
              onChange={(e) =>
                setAudienceFilter(e.target.value as 'all' | AnnouncementAudience)
              }
              aria-label={tp.audienceLabel}
              className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 outline-none"
            >
              <option value="all">{tp.audienceAllFilter}</option>
              <option value="everyone">{tp.audienceEveryone}</option>
              <option value="student">{tp.audienceStudent}</option>
              <option value="lecturer">{tp.audienceLecturer}</option>
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setLangFilter('all');
                setStatusFilter('all');
                setAudienceFilter('all');
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.interactive.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Announcements Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-10 text-center space-y-2">
          <Megaphone className="h-8 w-8 text-slate-500 mx-auto" />
          <p className="font-display text-base font-semibold text-white">
            {tp.emptyTitle}
          </p>
          <p className="text-xs text-slate-400">{tp.emptyDesc}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const manageable = canManageItem(item);
            return (
              <article
                key={item.id}
                data-testid={`announcement-card-${item.id}`}
                className={`rounded-2xl bg-[#0D1526] border p-5 sm:p-6 space-y-3 transition-colors ${
                  item.isPinned
                    ? 'border-blue-500/40'
                    : item.priority === 'urgent'
                      ? 'border-red-500/40'
                      : 'border-slate-800/90'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-medium text-blue-400">
                        {translateCategory(item.category, language)} ·{' '}
                        {item.language.toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                        <Users className="h-3 w-3 text-cyan-400 shrink-0" />
                        <span>{audienceLabel(item.targetAudience)}</span>
                      </span>
                      {item.isPinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-cyan-300">
                          <Pin className="h-3 w-3" />
                          <span>{tp.pinnedBadge}</span>
                        </span>
                      )}
                      {item.priority === 'urgent' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-400">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{translateStatus('urgent', language)}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {item.title}
                    </h3>
                  </div>

                  {manageable && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(item)}
                        aria-label={
                          item.isPinned
                            ? `${tp.unpinAction} ${item.title}`
                            : `${tp.pinAction} ${item.title}`
                        }
                        title={item.isPinned ? tp.unpinAction : tp.pinAction}
                        className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-cyan-300 hover:border-slate-700 transition-colors"
                      >
                        {item.isPinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditComposer(item)}
                        aria-label={`${tp.editAction} ${item.title}`}
                        title={tp.editAction}
                        className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        aria-label={`${tp.deleteAction} ${item.title}`}
                        title={tp.deleteAction}
                        className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/40 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {item.content}
                </p>

                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {tp.postedBy}{' '}
                      <strong className="font-medium text-slate-200">
                        {item.authorName}
                      </strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString(dateLocale, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {onAskAi && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Explain this University of Vavuniya announcement clearly: "${item.title}". Details: ${item.content}`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t.interactive.askAiAbout}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
