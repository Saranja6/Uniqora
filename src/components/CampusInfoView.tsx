import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  Building2,
  Check,
  Copy,
  MapPin,
  Megaphone,
  Phone,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { TRANSLATIONS, translateCategory } from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type { AnnouncementItem, CampusInfoItem } from '../types/campus';
import { filterCampusInfo, type AppLanguage } from '../utils/academicLogic';

interface CampusInfoViewProps {
  language: AppLanguage;
  announcements: AnnouncementItem[];
  onAskAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
}

const BOOKMARKS_KEY = 'uniqora_saved_info_ids';

function readBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

const CATEGORIES = [
  'All',
  'Academic',
  'Announcements',
  'Examinations',
  'Departments',
  'Student Services',
  'Facilities',
  'Contacts',
] as const;

export function CampusInfoView({
  language,
  announcements,
  onAskAi,
  onToast,
}: CampusInfoViewProps) {
  const t = TRANSLATIONS[language];
  const [items, setItems] = useState<CampusInfoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [langFilter, setLangFilter] = useState<string>(language);
  const [savedOnly, setSavedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<number[]>(readBookmarks);
  const [selectedItem, setSelectedItem] = useState<CampusInfoItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setLangFilter(language);
  }, [language]);

  const toggleBookmark = (id: number) => {
    const exists = bookmarks.includes(id);
    const next = exists
      ? bookmarks.filter((item) => item !== id)
      : [...bookmarks, id];
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
    onToast?.(exists ? t.interactive.removedToast : t.interactive.savedToast);
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback ignored silently
    }
    setCopiedKey(key);
    onToast?.(t.interactive.copiedToast);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ items: CampusInfoItem[] }>('/api/campus-info');
        if (active) setItems(res.items);
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load campus information.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Merge announcements cleanly when 'Announcements' or 'All' is viewed
  const announcementAsInfo: CampusInfoItem[] = announcements.map((a) => ({
    id: 100000 + a.id,
    title: a.title,
    content: a.content,
    category: 'Announcements',
    language: a.language,
    contactInfo: a.authorName,
    locationRef:
      a.priority === 'urgent'
        ? t.campusInfo.urgentNotice
        : t.campusInfo.standardNotice,
    isKnowledgeBase: true,
    updatedAt: a.createdAt,
  }));

  const combined =
    category === 'Announcements'
      ? announcementAsInfo
      : category === 'All'
        ? [...items, ...announcementAsInfo]
        : items;

  const filteredBase = filterCampusInfo(combined, query, category, langFilter);
  const filtered = savedOnly
    ? filteredBase.filter((i) => bookmarks.includes(i.id))
    : filteredBase;
  const hasActiveFilter =
    query.trim().length > 0 || category !== 'All' || savedOnly;

  return (
    <div className="space-y-6 animate-enter">
      {/* Header Showcase Banner */}
      <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 overflow-hidden grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
          <p className="text-xs font-medium text-blue-400">
            {t.campusInfo.kicker} · {language.toUpperCase()}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.campusInfo.title}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
            {t.campusInfo.subtitle}
          </p>
        </div>
        <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-[220px]">
          <img
            src="/assets/uov-campus-banner.png"
            alt="University of Vavuniya IT Centre building at Pampaimadu campus"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-y-0 left-0 w-28 card-fade-right hidden lg:block pointer-events-none" />
        </div>
      </section>

      {/* Search + Filters */}
      <div className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.campusInfo.searchPlaceholder}
              aria-label={t.campusInfo.searchPlaceholder}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#060B18] border border-slate-800 self-start"
            role="group"
            aria-label={t.common.languageLabel}
          >
            {(
              [
                { id: 'all', label: t.campusInfo.allLanguages },
                { id: 'en', label: 'English' },
                { id: 'ta', label: 'தமிழ்' },
                { id: 'si', label: 'සිංහල' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLangFilter(l.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  langFilter === l.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setSavedOnly(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  category === cat && !savedOnly
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#060B18] border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {translateCategory(cat, language)}
              </button>
            ))}
            <button
              type="button"
              data-testid="saved-filter-tab"
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                savedOnly
                  ? 'bg-cyan-600 text-white'
                  : 'bg-[#060B18] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>
                {t.interactive.savedTab} ({bookmarks.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="font-mono tabular-nums">
              {t.interactive.showingRecords} {filtered.length}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                  setSavedOnly(false);
                }}
                className="flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.interactive.resetFilters}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl bg-[#0D1526] border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-10 text-center space-y-2">
          <p className="text-base font-medium text-white">
            {t.campusInfo.emptyTitle}
          </p>
          <p className="text-sm text-slate-400">{t.campusInfo.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isSaved = bookmarks.includes(item.id);
            return (
              <article
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="rounded-2xl bg-[#0D1526] border border-slate-800/90 hover:border-blue-500/40 p-5 space-y-3 flex flex-col justify-between cursor-pointer card-interactive"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-medium text-blue-400 flex items-center gap-1.5">
                      {item.category === 'Announcements' ? (
                        <Megaphone className="h-3.5 w-3.5" />
                      ) : (
                        <Building2 className="h-3.5 w-3.5" />
                      )}
                      {translateCategory(item.category, language)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] uppercase text-slate-500">
                        {item.language}
                      </span>
                      <button
                        type="button"
                        data-testid={`bookmark-btn-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(item.id);
                        }}
                        aria-label={
                          isSaved
                            ? t.interactive.removeBookmark
                            : t.interactive.saveBookmark
                        }
                        className={`p-1 rounded-lg transition-colors ${
                          isSaved
                            ? 'text-cyan-400 bg-cyan-500/10'
                            : 'text-slate-500 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {item.content}
                  </p>
                </div>

                {(item.contactInfo || item.locationRef) && (
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-400">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {item.locationRef && (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                          {item.locationRef}
                        </span>
                      )}
                      {item.contactInfo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleCopyText(
                              `contact-${item.id}`,
                              item.contactInfo || '',
                            );
                          }}
                          className="flex items-center gap-1.5 hover:text-white transition-colors"
                          title={t.common.copy}
                        >
                          {copiedKey === `contact-${item.id}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Phone className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                          )}
                          <span>{item.contactInfo}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selectedItem &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            data-testid="campus-info-modal"
            onClick={() => setSelectedItem(null)}
          >
          <div
            className="w-full max-w-xl rounded-2xl bg-[#0D1526] border border-slate-700 p-6 space-y-4 shadow-2xl animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-blue-400">
                  {translateCategory(selectedItem.category, language)} ·{' '}
                  {selectedItem.language.toUpperCase()}
                </p>
                <h3 className="font-display text-xl font-bold text-white">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label={t.interactive.closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {selectedItem.content}
            </p>

            {(selectedItem.locationRef || selectedItem.contactInfo) && (
              <div className="rounded-xl bg-[#060B18] border border-slate-800 p-4 space-y-2 text-xs text-slate-300">
                {selectedItem.locationRef && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span>{selectedItem.locationRef}</span>
                  </p>
                )}
                {selectedItem.contactInfo && (
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-blue-400 shrink-0" />
                      <span>{selectedItem.contactInfo}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          `modal-contact-${selectedItem.id}`,
                          selectedItem.contactInfo || '',
                        )
                      }
                      className="flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium"
                    >
                      {copiedKey === `modal-contact-${selectedItem.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{t.common.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.common.copy}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(selectedItem.id)}
                className="px-3.5 py-2 rounded-xl border border-slate-700 hover:border-cyan-500/50 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <Bookmark
                  className="h-3.5 w-3.5 text-cyan-400"
                  fill={
                    bookmarks.includes(selectedItem.id) ? 'currentColor' : 'none'
                  }
                />
                <span>
                  {bookmarks.includes(selectedItem.id)
                    ? t.interactive.removeBookmark
                    : t.interactive.saveBookmark}
                </span>
              </button>

              <div className="flex items-center gap-2">
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => {
                      onAskAi(
                        `Answer or explain clearly based on this University of Vavuniya record "${selectedItem.title}": ${selectedItem.content}`,
                      );
                      setSelectedItem(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t.interactive.askAiAbout}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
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
