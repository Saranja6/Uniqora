import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AdminConsoleView } from './components/AdminConsoleView';
import { AiAssistantView } from './components/AiAssistantView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AssignmentsView } from './components/AssignmentsView';
import { AuthView } from './components/AuthView';
import { CampusInfoView } from './components/CampusInfoView';
import { CommandPalette } from './components/CommandPalette';
import { ConsultationsView } from './components/ConsultationsView';
import { DashboardHome, type NavTab } from './components/DashboardHome';
import { DocumentIntelView } from './components/DocumentIntelView';
import { ExpoTourModal } from './components/ExpoTourModal';
import { LecturerConsoleView } from './components/LecturerConsoleView';
import { PendingApprovalView } from './components/PendingApprovalView';
import { ProfileView } from './components/ProfileView';
import { StudyQuizModal } from './components/StudyQuizModal';
import { TimetableView } from './components/TimetableView';
import { localizeText } from './i18n/localizeContent';
import { TRANSLATIONS, translateRole } from './i18n/translations';
import { apiFetch, setMemorySessionToken } from './lib/apiClient';
import { logOutFirebase } from './lib/firebase';
import type {
  AnnouncementItem,
  AssignmentItem,
  CourseItem,
  HallAvailabilitySummary,
  NotificationItem,
  TimetableEntry,
  UpcomingConsultationItem,
  UserSession,
} from './types/campus';
import type { AppLanguage } from './utils/academicLogic';

export type AppTheme = 'dark' | 'light';

interface DashboardPayload {
  user: UserSession;
  timetables: TimetableEntry[];
  assignments: AssignmentItem[];
  announcements: AnnouncementItem[];
  notifications: NotificationItem[];
  courses: CourseItem[];
  halls?: HallAvailabilitySummary[];
  upcomingConsultations?: UpcomingConsultationItem[];
}

const LANG_STORAGE_KEY = 'campusmate_lang';
const THEME_STORAGE_KEY = 'campusmate_theme';

function readStoredLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ta' || saved === 'si') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

function readStoredTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [language, setLanguage] = useState<AppLanguage>(readStoredLanguage);
  const [theme, setTheme] = useState<AppTheme>(readStoredTheme);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [expoTourOpen, setExpoTourOpen] = useState(false);
  const [studyQuizOpen, setStudyQuizOpen] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(
    null,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const handleAskAi = useCallback((prompt: string) => {
    setPendingAiPrompt(prompt);
    setActiveTab('ai-assistant');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await apiFetch<DashboardPayload>('/api/dashboard');
      setDashboardData(data);
      setUser(data.user);
      setLoadError(null);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to sync workspace data.',
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const me = await apiFetch<{ user: UserSession | null }>('/api/auth/me');
        if (!active) return;

        if (me.user) {
          setUser(me.user);
          if (!localStorage.getItem(LANG_STORAGE_KEY)) {
            setLanguage(me.user.preferredLanguage);
          }
          if (me.user.role === 'admin' || me.user.approvalStatus !== 'pending') {
            await refreshDashboard();
          }
        }
      } catch {
        // Stay on auth view
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [refreshDashboard]);

  const handleLanguageChange = useCallback(
    (nextLang: AppLanguage) => {
      setLanguage(nextLang);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, nextLang);
      } catch {
        // Ignore storage errors
      }
      if (user) {
        void apiFetch('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLanguage: nextLang }),
        }).catch(() => {});
      }
    },
    [user],
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleAuthenticated = async (loggedInUser: UserSession) => {
    setUser(loggedInUser);
    if (!localStorage.getItem(LANG_STORAGE_KEY)) {
      setLanguage(loggedInUser.preferredLanguage || language);
    }
    if (loggedInUser.role !== 'admin' && loggedInUser.approvalStatus === 'pending') {
      setDashboardData(null);
      setLoadError(null);
      return;
    }
    setActiveTab(
      loggedInUser.role === 'admin'
        ? 'admin-console'
        : loggedInUser.role === 'lecturer'
          ? 'lecturer-console'
          : 'dashboard',
    );
    await refreshDashboard();
  };

  const handleRecheckApproval = async (): Promise<
    'approved' | 'pending' | 'rejected' | 'signed-out'
  > => {
    try {
      const me = await apiFetch<{
        user: UserSession | null;
        approvalStatus?: 'pending' | 'approved' | 'rejected';
      }>('/api/auth/me');
      if (!me.user) {
        if (me.approvalStatus === 'rejected') {
          await handleSignOut();
          return 'rejected';
        }
        await handleSignOut();
        return 'signed-out';
      }
      if (me.user.role === 'admin' || me.user.approvalStatus === 'approved') {
        setUser(me.user);
        setActiveTab(
          me.user.role === 'admin'
            ? 'admin-console'
            : me.user.role === 'lecturer'
              ? 'lecturer-console'
              : 'dashboard',
        );
        await refreshDashboard();
        showToast(
          language === 'ta'
            ? 'உங்கள் கணக்கு அங்கீகரிக்கப்பட்டது!'
            : language === 'si'
              ? 'ඔබේ ගිණුම අනුමත කර ඇත!'
              : 'Account approved! Welcome to UNIQORA.',
        );
        return 'approved';
      }
      setUser(me.user);
      return 'pending';
    } catch {
      return 'pending';
    }
  };

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout
    }
    try {
      await logOutFirebase();
    } catch {
      // Ignore if not Firebase session
    }
    setMemorySessionToken(null);
    setUser(null);
    setDashboardData(null);
    setActiveTab('dashboard');
  };

  const handleToggleAssignment = async (item: AssignmentItem) => {
    try {
      await apiFetch(`/api/assignments/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: item.status === 'completed' ? 'pending' : 'completed',
        }),
      });
      await refreshDashboard();
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to update assignment.',
      );
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      await refreshDashboard();
    } catch {
      // Ignore silently
    }
  };

  const t = TRANSLATIONS[language];

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#060B18] flex items-center justify-center text-slate-300 text-sm">
        {t.common.loadingWorkspace}
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        language={language}
        theme={theme}
        onLanguageChange={handleLanguageChange}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (user.role !== 'admin' && user.approvalStatus === 'pending') {
    return (
      <PendingApprovalView
        user={user}
        language={language}
        theme={theme}
        onLanguageChange={handleLanguageChange}
        onToggleTheme={handleToggleTheme}
        onCheckStatus={handleRecheckApproval}
        onSignOut={handleSignOut}
      />
    );
  }

  // Role-based navigation items
  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
    roles: Array<'student' | 'lecturer' | 'admin'>;
  }> = [
    {
      id: 'dashboard',
      label: t.nav.dashboard,
      icon: LayoutDashboard,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'ai-assistant',
      label: t.nav.aiAssistant,
      icon: MessageSquare,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'doc-intel',
      label: t.nav.docIntel,
      icon: FileText,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'assignments',
      label: t.nav.assignments,
      icon: CheckSquare,
      roles: ['student', 'lecturer'],
    },
    {
      id: 'timetable',
      label: t.nav.timetable,
      icon: Calendar,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'campus-info',
      label: t.nav.campusInfo,
      icon: BookOpen,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'announcements',
      label: t.nav.announcements,
      icon: Megaphone,
      roles: ['student', 'lecturer', 'admin'],
    },
    {
      id: 'consultations',
      label: t.nav.consultations,
      icon: Users,
      roles: ['student', 'lecturer'],
    },
    {
      id: 'lecturer-console',
      label: t.nav.lecturerHub,
      icon: UserCheck,
      roles: ['lecturer', 'admin'],
    },
    {
      id: 'admin-console',
      label: t.nav.adminPanel,
      icon: ShieldCheck,
      roles: ['admin'],
    },
    {
      id: 'profile',
      label: t.nav.profile,
      icon: User,
      roles: ['student', 'lecturer', 'admin'],
    },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role));
  const activeNavLabel =
    allowedNav.find((n) => n.id === activeTab)?.label ?? t.nav.dashboard;

  const unreadNotifs = (dashboardData?.notifications ?? []).filter(
    (n) => !n.isRead,
  );

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex flex-col">
      {/* Required Google Maps Platform Demo Key Quota Banner (Case A) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A1122] border-r border-slate-800/80 z-30">
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-md shadow-blue-500/20">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              {t.brandName}
            </span>
          </div>

          <nav
            aria-label="Primary Sidebar Navigation"
            className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          >
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-800/80 space-y-3 shrink-0">
            <div className="flex items-center gap-3 px-1">
              <div className="h-9 w-9 rounded-lg bg-slate-800 flex items-center justify-center text-xs font-bold text-blue-400 shrink-0">
                {user.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {user.fullName}
                </p>
                <p className="text-[11px] font-mono uppercase text-slate-400">
                  {translateRole(user.role, language)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2 px-3 rounded-xl border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.common.signOut}</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-[#0A1122] border-r border-slate-800 flex flex-col h-full z-10">
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
                <span className="font-display font-bold text-white">
                  {t.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {allowedNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap ${
                        activeTab === item.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-xl border border-slate-800 text-xs font-medium text-slate-300 flex items-center justify-center gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{t.common.signOut}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-16 px-3 sm:px-8 border-b border-slate-800/80 bg-[#060B18]/90 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white shrink-0"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 hidden sm:inline">
                  {t.brandName}
                </span>
                <span className="text-slate-600 hidden sm:inline">/</span>
                <h1 className="font-display font-semibold text-white truncate">
                  {activeNavLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 relative">
              <button
                type="button"
                data-testid="quick-search-trigger"
                onClick={() => setPaletteOpen(true)}
                aria-label={t.interactive.quickSearchBtn}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-[#0D1526] border border-slate-800 text-slate-300 hover:text-white hover:border-blue-500/40 text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">
                  {t.interactive.quickSearchBtn}
                </span>
                <span className="hidden xl:inline font-mono text-[10px] text-slate-500">
                  Ctrl+K
                </span>
              </button>

              <div
                className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800"
                role="group"
                aria-label={t.common.languageLabel}
              >
                {(['en', 'ta', 'si'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => handleLanguageChange(lang)}
                    className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
                      language === lang
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang === 'en' ? 'EN' : lang === 'ta' ? 'தமிழ்' : 'සිංහල'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="theme-toggle"
                onClick={handleToggleTheme}
                aria-label={
                  theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark
                }
                title={
                  theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark
                }
                aria-pressed={theme === 'light'}
                className="px-2 sm:px-3 py-2 rounded-xl bg-[#0D1526] border border-slate-800 text-slate-200 hover:text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400 shrink-0" />
                    <span className="hidden sm:inline">{t.theme.light}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-blue-400 shrink-0" />
                    <span className="hidden sm:inline">{t.theme.dark}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label={t.common.notifications}
                className="relative p-2 rounded-xl bg-[#0D1526] border border-slate-800 text-slate-300 hover:text-white transition-colors shrink-0"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-blue-600 text-[10px] font-mono font-bold text-white flex items-center justify-center">
                    {unreadNotifs.length}
                  </span>
                )}
              </button>

              {/* Notifications Popover */}
              {notifOpen && (
                <div className="absolute right-0 top-12 w-80 max-w-[90vw] rounded-2xl bg-[#0D1526] border border-slate-700 shadow-2xl p-4 space-y-3 z-40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {t.common.notifications}
                    </span>
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="text-[11px] text-blue-400 hover:text-blue-300"
                    >
                      {t.common.markAllRead}
                    </button>
                  </div>
                  {(dashboardData?.notifications ?? []).length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">
                      {t.common.noNotifications}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {(dashboardData?.notifications ?? []).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-2.5 text-xs border ${
                            n.isRead
                              ? 'bg-[#060B18] border-slate-800/70 text-slate-400'
                              : 'bg-blue-600/10 border-blue-500/30 text-slate-200'
                          }`}
                        >
                          <p className="font-semibold text-white">
                            {localizeText(n.title, language)}
                          </p>
                          <p className="mt-0.5">
                            {localizeText(n.message, language)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
            {loadError && (
              <div
                role="alert"
                className="mb-6 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200"
              >
                {loadError}
              </div>
            )}

            {activeTab === 'dashboard' && (
              <DashboardHome
                user={user}
                language={language}
                assignments={dashboardData?.assignments ?? []}
                timetables={dashboardData?.timetables ?? []}
                announcements={dashboardData?.announcements ?? []}
                courses={dashboardData?.courses ?? []}
                notifications={dashboardData?.notifications ?? []}
                halls={dashboardData?.halls ?? []}
                upcomingConsultations={dashboardData?.upcomingConsultations ?? []}
                onNavigate={setActiveTab}
                onToggleAssignment={handleToggleAssignment}
                onAskAi={handleAskAi}
                onToast={showToast}
                onOpenExpoTour={() => setExpoTourOpen(true)}
                onOpenStudyQuiz={() => setStudyQuizOpen(true)}
              />
            )}

            {activeTab === 'ai-assistant' && (
              <AiAssistantView
                language={language}
                initialPrompt={pendingAiPrompt}
                onConsumeInitialPrompt={() => setPendingAiPrompt(null)}
              />
            )}

            {activeTab === 'doc-intel' && (
              <DocumentIntelView language={language} />
            )}

            {activeTab === 'assignments' && user.role !== 'admin' && (
              <AssignmentsView
                language={language}
                userRole={user.role}
                assignments={dashboardData?.assignments ?? []}
                onRefresh={refreshDashboard}
                onAskAi={handleAskAi}
                onToast={showToast}
              />
            )}

            {activeTab === 'timetable' && (
              <TimetableView
                language={language}
                timetables={dashboardData?.timetables ?? []}
                courses={dashboardData?.courses ?? []}
                userRole={user.role}
                hallOptions={(dashboardData?.halls ?? []).map((h) => ({
                  code: h.hallCode,
                  name: h.hallName,
                }))}
                onRefresh={refreshDashboard}
                onAskAi={handleAskAi}
                onNavigate={setActiveTab}
                onToast={showToast}
              />
            )}

            {activeTab === 'campus-info' && (
              <CampusInfoView
                language={language}
                announcements={dashboardData?.announcements ?? []}
                onAskAi={handleAskAi}
                onToast={showToast}
              />
            )}

            {activeTab === 'announcements' && (
              <AnnouncementsView
                user={user}
                language={language}
                announcements={dashboardData?.announcements ?? []}
                onRefresh={refreshDashboard}
                onAskAi={handleAskAi}
                onToast={showToast}
              />
            )}

            {activeTab === 'consultations' && user.role !== 'admin' && (
              <ConsultationsView
                language={language}
                onRefreshDashboard={refreshDashboard}
              />
            )}

            {activeTab === 'lecturer-console' &&
              (user.role === 'lecturer' || user.role === 'admin') && (
                <LecturerConsoleView
                  user={user}
                  language={language}
                  announcements={dashboardData?.announcements ?? []}
                  onRefreshDashboard={refreshDashboard}
                  onNavigateAnnouncements={() => setActiveTab('announcements')}
                  onNavigateTimetable={() => setActiveTab('timetable')}
                />
              )}

            {activeTab === 'admin-console' && user.role === 'admin' && (
              <AdminConsoleView
                language={language}
                announcements={dashboardData?.announcements ?? []}
                timetables={dashboardData?.timetables ?? []}
                onRefreshDashboard={refreshDashboard}
                onNavigateTimetable={() => setActiveTab('timetable')}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                language={language}
                user={user}
                onUpdated={(updated) => setUser(updated)}
                onLanguageChange={handleLanguageChange}
              />
            )}
          </main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        language={language}
        theme={theme}
        navItems={allowedNav.map((n) => ({ id: n.id, label: n.label }))}
        assignments={
          user.role === 'admin' ? [] : (dashboardData?.assignments ?? [])
        }
        announcements={dashboardData?.announcements ?? []}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveTab}
        onAskAi={handleAskAi}
        onToggleTheme={handleToggleTheme}
      />

      <ExpoTourModal
        open={expoTourOpen}
        language={language}
        onClose={() => setExpoTourOpen(false)}
        onNavigate={setActiveTab}
      />

      <StudyQuizModal
        open={studyQuizOpen}
        language={language}
        onClose={() => setStudyQuizOpen(false)}
        onAskAi={handleAskAi}
      />

      {toast && (
        <div
          role="status"
          data-testid="app-toast"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0D1526] border border-blue-500/40 px-4 py-2.5 text-xs font-medium text-white shadow-xl animate-enter"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
