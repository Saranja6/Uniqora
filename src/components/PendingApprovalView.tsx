import { useState } from 'react';
import {
  Clock,
  GraduationCap,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { AppTheme } from '../App';
import { TRANSLATIONS, translateRole } from '../i18n/translations';
import type { UserSession } from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface PendingApprovalViewProps {
  user: UserSession;
  language: AppLanguage;
  theme: AppTheme;
  onLanguageChange: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onCheckStatus: () => Promise<'approved' | 'pending' | 'rejected' | 'signed-out'>;
  onSignOut: () => Promise<void>;
}

const COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    badge: string;
    description: string;
    note: string;
    checkBtn: string;
    checkingBtn: string;
    stillPending: string;
    rejectedMsg: string;
    accountLabel: string;
    roleLabel: string;
  }
> = {
  en: {
    title: 'Waiting for Admin Approval',
    subtitle: 'Your first sign-in succeeded — one step left.',
    badge: 'Pending Approval',
    description:
      'Your account is registered and awaiting administrator approval before you can open the dashboard, assignments, and campus tools.',
    note: 'Once an administrator approves your account, click Check Status below (or sign in again) to go straight in — approval is only required once.',
    checkBtn: 'Check Approval Status',
    checkingBtn: 'Checking...',
    stillPending:
      'Still waiting for an administrator to approve your account. Please check again shortly.',
    rejectedMsg: 'Your account request was rejected by an administrator.',
    accountLabel: 'Signed in as',
    roleLabel: 'Account Role',
  },
  ta: {
    title: 'நிர்வாகி ஒப்புதலுக்காகக் காத்திருக்கிறது',
    subtitle: 'உங்கள் முதல் உள்நுழைவு வெற்றிகரமாக முடிந்தது — இன்னும் ஒரு படி மட்டுமே.',
    badge: 'ஒப்புதல் நிலுவையில்',
    description:
      'டாஷ்போர்டு, ஒப்படைப்புகள் மற்றும் வளாகக் கருவிகளை அணுகுவதற்கு முன்பு உங்கள் கணக்கு நிர்வாகியின் ஒப்புதலுக்காகக் காத்திருக்கிறது.',
    note: 'நிர்வாகி ஒப்புதல் அளித்தவுடன் கீழேயுள்ள நிலையைச் சரிபார்க்கவும் (அல்லது மீண்டும் உள்நுழையவும்) — ஒப்புதல் ஒருமுறை மட்டுமே தேவை.',
    checkBtn: 'ஒப்புதல் நிலையைச் சரிபார்க்கவும்',
    checkingBtn: 'சரிபார்க்கப்படுகிறது...',
    stillPending:
      'நிர்வாகி இன்னும் உங்கள் கணக்கிற்கு ஒப்புதல் அளிக்கவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.',
    rejectedMsg: 'உங்கள் கணக்குக் கோரிக்கை நிர்வாகியால் நிராகரிக்கப்பட்டது.',
    accountLabel: 'உள்நுழைந்த கணக்கு',
    roleLabel: 'கணக்குப் பங்கு',
  },
  si: {
    title: 'පරිපාලක අනුමැතිය බලාපොරොත්තුවෙන්',
    subtitle: 'ඔබේ පළමු පිවිසුම සාර්ථකයි — තවත් එක් පියවරක් පමණි.',
    badge: 'අනුමැතිය පොරොත්තුවෙන්',
    description:
      'ඩෑෂ්බෝඩ්, පැවරුම් සහ විශ්වවිද්‍යාල මෙවලම් භාවිතා කිරීමට පෙර ඔබේ ගිණුම පරිපාලක අනුමැතිය සඳහා රැඳී සිටී.',
    note: 'පරිපාලකයා ඔබේ ගිණුම අනුමත කළ පසු පහත බොත්තම ක්ලික් කරන්න (හෝ නැවත පිවිසෙන්න) — අනුමැතිය අවශ්‍ය වන්නේ එක් වරක් පමණි.',
    checkBtn: 'අනුමැති තත්ත්වය පරීක්ෂා කරන්න',
    checkingBtn: 'පරීක්ෂා කරමින්...',
    stillPending:
      'පරිපාලකයා තවමත් ඔබේ ගිණුම අනුමත කර නොමැත. මොහොතකින් නැවත උත්සාහ කරන්න.',
    rejectedMsg: 'ඔබේ ගිණුම් ඉල්ලීම පරිපාලකයෙකු විසින් ප්‍රතික්ෂේප කර ඇත.',
    accountLabel: 'පිවිස ඇති ගිණුම',
    roleLabel: 'ගිණුම් භූමිකාව',
  },
};

export function PendingApprovalView({
  user,
  language,
  theme,
  onLanguageChange,
  onToggleTheme,
  onCheckStatus,
  onSignOut,
}: PendingApprovalViewProps) {
  const t = TRANSLATIONS[language];
  const c = COPY[language];
  const [checking, setChecking] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleCheck = async () => {
    setChecking(true);
    setStatusNote(null);
    try {
      const result = await onCheckStatus();
      if (result === 'pending') {
        setStatusNote(c.stillPending);
      } else if (result === 'rejected') {
        setStatusNote(c.rejectedMsg);
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800/80 bg-[#0A1122]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            {t.brandName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-lg bg-[#0D1526] border border-slate-800 p-1"
            role="group"
            aria-label={t.common.languageLabel}
          >
            {(['en', 'ta', 'si'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onLanguageChange(lang)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  language === lang
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'en' ? 'EN' : lang === 'ta' ? 'தமிழ்' : 'සිංහල'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark
            }
            className="p-2 rounded-lg bg-[#0D1526] border border-slate-800 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-300" />
            ) : (
              <Moon className="h-4 w-4 text-blue-400" />
            )}
          </button>
        </div>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg rounded-2xl bg-[#0D1526] border border-slate-800/90 p-7 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6 text-amber-400" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                <ShieldCheck className="h-3 w-3" />
                {c.badge}
              </span>
              <h1 className="font-display text-2xl font-bold text-white leading-tight">
                {c.title}
              </h1>
              <p className="text-sm text-slate-400">{c.subtitle}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#060B18] border border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
              <span>{c.accountLabel}</span>
              <span>{c.roleLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user.fullName}
                </p>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200">
                {translateRole(user.role, language)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            <p>{c.description}</p>
            <p className="text-xs text-slate-400">{c.note}</p>
          </div>

          {statusNote && (
            <div
              role="status"
              className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-200"
            >
              {statusNote}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheck}
              className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw
                className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`}
              />
              <span>{checking ? c.checkingBtn : c.checkBtn}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="py-2.5 px-4 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-700 text-slate-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.common.signOut}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
