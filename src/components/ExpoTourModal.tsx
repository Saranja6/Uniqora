import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  FileText,
  Globe2,
  Megaphone,
  Presentation,
  Sparkles,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { NavTab } from './DashboardHome';
import type { AppLanguage } from '../utils/academicLogic';

interface ExpoTourModalProps {
  open: boolean;
  language: AppLanguage;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
}

export function ExpoTourModal({
  open,
  language,
  onClose,
  onNavigate,
}: ExpoTourModalProps) {
  if (!open) return null;
  const t = TRANSLATIONS[language];

  const stations: Array<{
    key: string;
    title: string;
    desc: string;
    icon: typeof Sparkles;
    tab: NavTab;
    tone: string;
  }> = [
    {
      key: 'trilingual',
      title: t.expo.steps.trilingualTitle,
      desc: t.expo.steps.trilingualDesc,
      icon: Globe2,
      tab: 'dashboard',
      tone: '0',
    },
    {
      key: 'ai',
      title: t.expo.steps.aiTutorTitle,
      desc: t.expo.steps.aiTutorDesc,
      icon: Sparkles,
      tab: 'ai-assistant',
      tone: '2',
    },
    {
      key: 'pdf',
      title: t.expo.steps.pdfIntelTitle,
      desc: t.expo.steps.pdfIntelDesc,
      icon: FileText,
      tab: 'doc-intel',
      tone: '1',
    },
    {
      key: 'timetable',
      title: t.expo.steps.timetableTitle,
      desc: t.expo.steps.timetableDesc,
      icon: Calendar,
      tab: 'timetable',
      tone: '3',
    },
    {
      key: 'announcements',
      title: t.expo.steps.announcementsTitle,
      desc: t.expo.steps.announcementsDesc,
      icon: Megaphone,
      tab: 'announcements',
      tone: '4',
    },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="expo-tour-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0D1526] border border-blue-500/40 p-6 sm:p-8 space-y-6 shadow-2xl animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <Presentation className="h-6 w-6 text-cyan-400 shrink-0" />
              <span>{t.expo.modalTitle}</span>
            </h2>
            <p className="text-sm text-slate-400">{t.expo.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.expo.closeBtn}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map((station) => {
            const Icon = station.icon;
            return (
              <div
                key={station.key}
                data-course-tone={station.tone}
                className="rounded-xl tt-course-card p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 tt-accent-text">
                    <Icon className="h-4 w-4 shrink-0" />
                    <h3 className="font-display text-sm font-semibold leading-snug">
                      {station.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {station.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate(station.tab);
                    onClose();
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#060B18] border border-slate-700 hover:border-blue-500/40 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>{t.expo.openFeatureBtn}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-400">{t.expo.stackTitle}</p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap self-end sm:self-auto"
          >
            {t.expo.closeBtn}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
