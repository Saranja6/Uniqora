import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Megaphone,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { localizeText } from '../i18n/localizeContent';
import { TRANSLATIONS, translateCategory } from '../i18n/translations';
import type { NavTab } from './DashboardHome';
import type { AnnouncementItem, AssignmentItem } from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface CommandItem {
  id: string;
  section: string;
  label: string;
  subtitle?: string;
  icon: 'page' | 'assignment' | 'announcement' | 'ai' | 'theme';
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  language: AppLanguage;
  theme: 'dark' | 'light';
  navItems: Array<{ id: NavTab; label: string }>;
  assignments: AssignmentItem[];
  announcements: AnnouncementItem[];
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onAskAi: (prompt: string) => void;
  onToggleTheme: () => void;
}

export function CommandPalette({
  open,
  language,
  theme,
  navItems,
  assignments,
  announcements,
  onClose,
  onNavigate,
  onAskAi,
  onToggleTheme,
}: CommandPaletteProps) {
  const t = TRANSLATIONS[language];
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    if (query.trim().length > 1) {
      list.push({
        id: 'ask-ai-direct',
        section: t.interactive.sectionActions,
        label: `${t.interactive.askAiPromptPrefix} "${query.trim()}"`,
        subtitle: t.nav.aiAssistant,
        icon: 'ai',
        onSelect: () => {
          onAskAi(query.trim());
          onClose();
        },
      });
    }

    navItems.forEach((nav) => {
      if (!q || nav.label.toLowerCase().includes(q) || nav.id.includes(q)) {
        list.push({
          id: `nav-${nav.id}`,
          section: t.interactive.sectionPages,
          label: nav.label,
          icon: 'page',
          onSelect: () => {
            onNavigate(nav.id);
            onClose();
          },
        });
      }
    });

    assignments
      .filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.courseCode.toLowerCase().includes(q),
      )
      .slice(0, 4)
      .forEach((a) => {
        list.push({
          id: `assign-${a.id}`,
          section: t.interactive.sectionAssignments,
          label: localizeText(a.title, language),
          subtitle: a.courseCode,
          icon: 'assignment',
          onSelect: () => {
            onNavigate('assignments');
            onClose();
          },
        });
      });

    announcements
      .filter((ann) => ann.language === language || q.length > 0)
      .filter(
        (ann) =>
          !q ||
          ann.title.toLowerCase().includes(q) ||
          ann.content.toLowerCase().includes(q),
      )
      .slice(0, 3)
      .forEach((ann) => {
        list.push({
          id: `ann-${ann.id}`,
          section: t.interactive.sectionAnnouncements,
          label: ann.title,
          subtitle: translateCategory(ann.category, language),
          icon: 'announcement',
          onSelect: () => {
            onNavigate('campus-info');
            onClose();
          },
        });
      });

    if (!q || 'theme dark light'.includes(q)) {
      list.push({
        id: 'toggle-theme',
        section: t.interactive.sectionActions,
        label: t.interactive.toggleThemeAction,
        subtitle: theme === 'dark' ? t.theme.light : t.theme.dark,
        icon: 'theme',
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      });
    }

    return list;
  }, [
    query,
    navItems,
    assignments,
    announcements,
    language,
    theme,
    t,
    onAskAi,
    onClose,
    onNavigate,
    onToggleTheme,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          items.length ? (prev - 1 + items.length) % items.length : 0,
        );
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex, onClose]);

  if (!open) return null;

  const renderIcon = (icon: CommandItem['icon']) => {
    switch (icon) {
      case 'ai':
        return <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />;
      case 'assignment':
        return <CheckSquare className="h-4 w-4 text-amber-400 shrink-0" />;
      case 'announcement':
        return <Megaphone className="h-4 w-4 text-blue-400 shrink-0" />;
      case 'theme':
        return theme === 'dark' ? (
          <Sun className="h-4 w-4 text-amber-400 shrink-0" />
        ) : (
          <Moon className="h-4 w-4 text-blue-400 shrink-0" />
        );
      default:
        return <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/65 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={t.interactive.quickSearchBtn}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#0D1526] border border-slate-700 shadow-2xl overflow-hidden animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.interactive.quickSearchPlaceholder}
            aria-label={t.interactive.quickSearchPlaceholder}
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.interactive.closeModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              {t.interactive.noResults}
            </p>
          ) : (
            items.map((item, idx) => {
              const showSection =
                idx === 0 || items[idx - 1].section !== item.section;
              const isSelected = idx === activeIndex;
              return (
                <div key={item.id}>
                  {showSection && (
                    <p className="px-3 pt-2.5 pb-1 text-[11px] font-medium text-slate-500">
                      {item.section}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-sm transition-colors ${
                      isSelected
                        ? 'bg-blue-600/20 text-white'
                        : 'text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderIcon(item.icon)}
                      <span className="truncate font-medium">{item.label}</span>
                    </div>
                    {item.subtitle && (
                      <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                        {item.subtitle}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>{t.interactive.quickSearchHint}</span>
          <span className="font-mono">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
