import { useEffect, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  Check,
  Clock,
  Database,
  Download,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { EXTRA_UI } from '../i18n/localizeContent';
import {
  TRANSLATIONS,
  getDateLocale,
  translateCategory,
  translateRole,
  translateStatus,
} from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type {
  AnnouncementItem,
  CampusInfoItem,
  CampusLocation,
  TimetableEntry,
} from '../types/campus';
import {
  ANNOUNCEMENT_CATEGORIES,
  sortAnnouncementsByPinned,
  type AnnouncementAudience,
  type AppLanguage,
} from '../utils/academicLogic';

interface AdminUserRow {
  id: number;
  email: string;
  fullName: string;
  role: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  approvedAt?: string | null;
  preferredLanguage: string;
  createdAt: string;
  student: { studentNumber: string; department: string } | null;
  lecturer: { staffNumber: string; department: string; title: string } | null;
}

interface AdminStats {
  totalStudents: number;
  totalLecturers: number;
  totalAssignments: number;
  totalConsultations: number;
  totalDocuments: number;
  totalAiMessages: number;
  totalLocations?: number;
  totalKnowledgeEntries?: number;
  totalTimetableEntries?: number;
  pendingConsultations?: number;
  acceptedConsultations?: number;
  overdueAssignments?: number;
  pendingApprovals?: number;
  rejectedUsers?: number;
  moduleCounts: Record<string, number>;
  languageCounts: Record<string, number>;
}

function csvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

interface UsageLogRow {
  id: number;
  module: string;
  action: string;
  language: string;
  createdAt: string;
}

interface AdminConsoleViewProps {
  language: AppLanguage;
  announcements: AnnouncementItem[];
  timetables: TimetableEntry[];
  onRefreshDashboard: () => Promise<void>;
  onNavigateTimetable?: () => void;
}

type AdminSection =
  | 'analytics'
  | 'users'
  | 'knowledge'
  | 'locations'
  | 'announcements';

export function AdminConsoleView({
  language,
  announcements,
  timetables,
  onRefreshDashboard,
  onNavigateTimetable,
}: AdminConsoleViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const dateLocale = getDateLocale(language);

  const [section, setSection] = useState<AdminSection>('analytics');
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [logs, setLogs] = useState<UsageLogRow[]>([]);
  const [kbItems, setKbItems] = useState<CampusInfoItem[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add / Edit User Form
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('Campus@2026');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<'student' | 'lecturer'>('student');
  const [newDept, setNewDept] = useState('Computer Science');
  const [newIdCode, setNewIdCode] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [rejectingUserId, setRejectingUserId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [approvalBusyId, setApprovalBusyId] = useState<number | null>(null);

  // Add / Edit Knowledge Base / Campus Info Form
  const [editingKbId, setEditingKbId] = useState<number | null>(null);
  const [kbTitle, setKbTitle] = useState('');
  const [kbContent, setKbContent] = useState('');
  const [kbCategory, setKbCategory] = useState('Academic');
  const [kbLang, setKbLang] = useState<AppLanguage>(language);
  const [kbContact, setKbContact] = useState('');

  // Add / Edit Location Form
  const [editingLocId, setEditingLocId] = useState<number | null>(null);
  const [locName, setLocName] = useState('');
  const [locCode, setLocCode] = useState('');
  const [locCat, setLocCat] = useState('Lecture Hall');
  const [locBuilding, setLocBuilding] = useState('');
  const [locFloor, setLocFloor] = useState('Floor 1');
  const [locCapacity, setLocCapacity] = useState('60');
  const [locHours, setLocHours] = useState('08:00 - 17:00');
  const [locDesc, setLocDesc] = useState('');

  // Add / Edit Announcement Form
  const [editingAnnId, setEditingAnnId] = useState<number | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState<string>('Announcement');
  const [annLang, setAnnLang] = useState<AppLanguage>(language);
  const [annPriority, setAnnPriority] = useState<'normal' | 'urgent'>('normal');
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>('everyone');
  const [annPinned, setAnnPinned] = useState(false);
  const [annLangFilter, setAnnLangFilter] = useState<'all' | AppLanguage>('all');

  const audienceLabel = (aud?: string) => {
    if (aud === 'student') return t.announcementsPage.audienceStudent;
    if (aud === 'lecturer') return t.announcementsPage.audienceLecturer;
    return t.announcementsPage.audienceEveryone;
  };

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [overview, kbRes, locRes] = await Promise.all([
        apiFetch<{
          users: AdminUserRow[];
          stats: AdminStats;
          recentLogs: UsageLogRow[];
        }>('/api/admin/overview'),
        apiFetch<{ items: CampusInfoItem[] }>('/api/campus-info'),
        apiFetch<{ locations: CampusLocation[] }>('/api/locations'),
      ]);
      setUsersList(overview.users);
      setStats(overview.stats);
      setLogs(overview.recentLogs);
      setKbItems(kbRes.items);
      setLocations(locRes.locations);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load administration data.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, []);

  const resetUserForm = () => {
    setEditingUserId(null);
    setNewName('');
    setNewEmail('');
    setNewPassword('Campus@2026');
    setNewRole('student');
    setNewDept('Computer Science');
    setNewIdCode('');
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (editingUserId !== null) {
        await apiFetch(`/api/admin/users/${editingUserId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: newName,
            department: newDept,
            identifier: newIdCode,
          }),
        });
        setNotice(ui.adminUserEdited);
      } else {
        await apiFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            fullName: newName,
            email: newEmail,
            password: newPassword,
            role: newRole,
            department: newDept,
            identifier: newIdCode,
          }),
        });
        setNotice(t.admin.createAccountBtn);
      }
      resetUserForm();
      await loadAdminData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save user.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (editingUserId === id) resetUserForm();
      await loadAdminData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove user.');
    }
  };

  const handleSetUserApproval = async (
    id: number,
    status: 'approved' | 'rejected',
    reason?: string,
  ) => {
    setError(null);
    setNotice(null);
    setApprovalBusyId(id);
    try {
      await apiFetch(`/api/admin/users/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: reason?.trim() || undefined }),
      });
      setRejectingUserId(null);
      setRejectReason('');
      setNotice(
        status === 'approved'
          ? ui.approvalUpdatedAccepted
          : ui.approvalUpdatedRejected,
      );
      await loadAdminData();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update approval status.',
      );
    } finally {
      setApprovalBusyId(null);
    }
  };

  const resetKbForm = () => {
    setEditingKbId(null);
    setKbTitle('');
    setKbContent('');
    setKbCategory('Academic');
    setKbLang(language);
    setKbContact('');
  };

  const handleAddKb = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (editingKbId !== null) {
        await apiFetch(`/api/campus-info/${editingKbId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: kbTitle,
            content: kbContent,
            category: kbCategory,
            language: kbLang,
            contactInfo: kbContact,
            isKnowledgeBase: true,
          }),
        });
        setNotice(ui.adminKbEdited);
      } else {
        await apiFetch('/api/campus-info', {
          method: 'POST',
          body: JSON.stringify({
            title: kbTitle,
            content: kbContent,
            category: kbCategory,
            language: kbLang,
            contactInfo: kbContact,
            isKnowledgeBase: true,
          }),
        });
        setNotice(t.admin.saveKbBtn);
      }
      resetKbForm();
      await loadAdminData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    }
  };

  const handleDeleteKb = async (id: number) => {
    try {
      await apiFetch(`/api/campus-info/${id}`, { method: 'DELETE' });
      if (editingKbId === id) resetKbForm();
      await loadAdminData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  const resetLocForm = () => {
    setEditingLocId(null);
    setLocName('');
    setLocCode('');
    setLocCat('Lecture Hall');
    setLocBuilding('');
    setLocFloor('Floor 1');
    setLocCapacity('60');
    setLocHours('08:00 - 17:00');
    setLocDesc('');
  };

  const handleAddLocation = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const parsedCapacity = Number(locCapacity);
    const safeCapacity =
      Number.isFinite(parsedCapacity) && parsedCapacity > 0
        ? Math.round(parsedCapacity)
        : 60;
    try {
      if (editingLocId !== null) {
        await apiFetch(`/api/locations/${editingLocId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: locName,
            code: locCode,
            category: locCat,
            building: locBuilding,
            floor: locFloor,
            capacity: safeCapacity,
            hours: locHours,
            description: locDesc,
          }),
        });
        setNotice(ui.adminLocationsEdited);
      } else {
        await apiFetch('/api/locations', {
          method: 'POST',
          body: JSON.stringify({
            name: locName,
            code: locCode,
            category: locCat,
            building: locBuilding,
            floor: locFloor,
            capacity: safeCapacity,
            hours: locHours,
            description: locDesc,
            lat: 8.7578 + (Math.random() - 0.5) * 0.002,
            lng: 80.3702 + (Math.random() - 0.5) * 0.002,
            svgX: Math.round(25 + Math.random() * 50),
            svgY: Math.round(25 + Math.random() * 50),
          }),
        });
        setNotice(t.admin.saveLocBtn);
      }
      resetLocForm();
      await loadAdminData();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save location.');
    }
  };

  const handleDeleteLocation = async (id: number) => {
    try {
      await apiFetch(`/api/locations/${id}`, { method: 'DELETE' });
      if (editingLocId === id) resetLocForm();
      await loadAdminData();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove location.');
    }
  };

  const handleExportReport = () => {
    if (!stats) return;
    const rows: string[] = [
      ['Section', 'Metric / Module', 'Detail / Action', 'Language', 'Value / Timestamp']
        .map(csvCell)
        .join(','),
      ...Object.entries(stats.moduleCounts).map(([mod, val]) =>
        ['Module Usage', mod, '', '', val].map(csvCell).join(','),
      ),
      ...Object.entries(stats.languageCounts).map(([lang, val]) =>
        ['Language Usage', lang, '', lang, val].map(csvCell).join(','),
      ),
      ...logs.map((log) =>
        ['Audit Log', log.module, log.action, log.language, log.createdAt]
          .map(csvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uniqora-usage-report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const resetAdminAnnForm = () => {
    setEditingAnnId(null);
    setAnnTitle('');
    setAnnContent('');
    setAnnCategory('Announcement');
    setAnnLang(language);
    setAnnPriority('normal');
    setAnnAudience('everyone');
    setAnnPinned(false);
  };

  const handleAddAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (editingAnnId !== null) {
        await apiFetch(`/api/announcements/${editingAnnId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            language: annLang,
            priority: annPriority,
            category: annCategory,
            targetAudience: annAudience,
            isPinned: annPinned,
          }),
        });
        setNotice(t.announcementsPage.updatedToast);
      } else {
        await apiFetch('/api/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            language: annLang,
            priority: annPriority,
            category: annCategory,
            targetAudience: annAudience,
            isPinned: annPinned,
          }),
        });
        setNotice(t.announcementsPage.publishedToast);
      }
      resetAdminAnnForm();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to save announcement.',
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
      setError(err instanceof Error ? err.message : 'Failed to update pin.');
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    try {
      await apiFetch(`/api/announcements/${id}`, { method: 'DELETE' });
      if (editingAnnId === id) resetAdminAnnForm();
      await onRefreshDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete notice.');
    }
  };

  const filteredAnnouncements = sortAnnouncementsByPinned(
    annLangFilter === 'all'
      ? announcements
      : announcements.filter((a) => a.language === annLangFilter),
  );

  const moduleEntries = Object.entries(stats?.moduleCounts ?? {});
  const maxModuleCount = Math.max(
    ...moduleEntries.map(([, val]) => val),
    1,
  );

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.admin.title}
          </h2>
          <p className="text-sm text-slate-400">{t.admin.subtitle}</p>
        </div>
        {onNavigateTimetable && (
          <button
            type="button"
            onClick={onNavigateTimetable}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
          >
            <Calendar className="h-4 w-4" />
            <span>{t.timetable.manageTimetableBtn}</span>
          </button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#0D1526] border border-slate-800">
        {(
          [
            { id: 'analytics', label: t.admin.tabs.analytics, icon: BarChart3 },
            { id: 'users', label: t.admin.tabs.users, icon: Users },
            { id: 'knowledge', label: t.admin.tabs.knowledge, icon: Database },
            { id: 'locations', label: t.admin.tabs.locations, icon: Building2 },
            {
              id: 'announcements',
              label: t.admin.tabs.announcements,
              icon: Megaphone,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`admin-tab-${tab.id}`}
              onClick={() => setSection(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
                section === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'users' && (stats?.pendingApprovals ?? 0) > 0 && (
                <span
                  data-testid="pending-approvals-badge"
                  className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40"
                >
                  {stats?.pendingApprovals}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-[#0D1526] border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {section === 'analytics' && stats && (
            <div className="space-y-6">
              {(stats.pendingApprovals ?? 0) > 0 && (
                <div
                  data-testid="admin-pending-banner"
                  className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 text-sm text-amber-200">
                    <Clock className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong className="font-mono">{stats.pendingApprovals}</strong>{' '}
                      {ui.pendingRequestsWord}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserStatusFilter('pending');
                      setSection('users');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold text-amber-100 whitespace-nowrap self-start sm:self-auto"
                  >
                    {ui.reviewNowBtn}
                  </button>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="admin-export-csv-btn"
                  onClick={handleExportReport}
                  className="px-3.5 py-2 rounded-xl bg-[#0D1526] border border-slate-800 hover:border-blue-500/40 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{ui.exportReportBtn}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: t.admin.kpis.students, val: stats.totalStudents },
                  { label: t.admin.kpis.lecturers, val: stats.totalLecturers },
                  {
                    label: t.admin.kpis.timetableSlots,
                    val: stats.totalTimetableEntries ?? timetables.length,
                  },
                  { label: t.admin.kpis.docsAnalyzed, val: stats.totalDocuments },
                  {
                    label: t.admin.kpis.aiMessages,
                    val: stats.totalAiMessages,
                  },
                  {
                    label: t.admin.tabs.locations,
                    val: stats.totalLocations ?? locations.length,
                  },
                  {
                    label: t.admin.tabs.knowledge,
                    val: stats.totalKnowledgeEntries ?? kbItems.length,
                  },
                  {
                    label: t.admin.tabs.announcements,
                    val: announcements.length,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl bg-[#0D1526] border border-slate-800 p-4 space-y-1"
                  >
                    <p className="text-xs text-slate-400 truncate">{kpi.label}</p>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">
                      {kpi.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.admin.moduleUsageTitle}
                  </h3>
                  <div className="space-y-3">
                    {moduleEntries.map(([mod, val]) => (
                      <div key={mod} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300 capitalize">
                            {mod.replace('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-400 tabular-nums">
                            {val} {t.admin.eventsWord}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#060B18] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                            style={{
                              width: `${Math.max(8, Math.round((val / maxModuleCount) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="lg:col-span-5 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.admin.langDistTitle}
                  </h3>
                  <div className="space-y-3">
                    {(
                      [
                        { code: 'en', label: 'English' },
                        { code: 'ta', label: 'Tamil (தமிழ்)' },
                        { code: 'si', label: 'Sinhala (සිංහල)' },
                      ] as const
                    ).map((l) => {
                      const val = stats.languageCounts[l.code] ?? 0;
                      const total = Object.values(stats.languageCounts).reduce(
                        (a, b) => a + b,
                        0,
                      );
                      const pct =
                        total === 0 ? 0 : Math.round((val / total) * 100);
                      return (
                        <div
                          key={l.code}
                          className="rounded-xl bg-[#060B18] border border-slate-800 p-3.5 flex items-center justify-between"
                        >
                          <span className="text-sm text-white">{l.label}</span>
                          <span className="font-mono text-xs text-cyan-300 tabular-nums">
                            {val} {t.admin.actionsWord} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Recent Usage Audit Log */}
              <section className="rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-white">
                  {t.admin.activityLogTitle}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-4">{t.admin.colModule}</th>
                        <th className="py-2 pr-4">{t.admin.colAction}</th>
                        <th className="py-2 pr-4">{t.admin.colLanguage}</th>
                        <th className="py-2">{t.admin.colTimestamp}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {logs.slice(0, 12).map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 pr-4 font-mono text-blue-400">
                            {log.module}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-200">
                            {log.action}
                          </td>
                          <td className="py-2.5 pr-4 font-mono uppercase text-slate-400">
                            {log.language}
                          </td>
                          <td className="py-2.5 font-mono text-slate-500 tabular-nums">
                            {new Date(log.createdAt).toLocaleString(dateLocale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {section === 'users' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateUser}
                className="lg:col-span-4 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3.5 h-fit"
              >
                <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  {editingUserId !== null ? (
                    <Pencil className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <Plus className="h-4 w-4 text-blue-400" />
                  )}
                  <span>
                    {editingUserId !== null ? ui.editBtn : t.admin.addUserTitle}
                  </span>
                </h3>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t.admin.namePlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                {editingUserId === null && (
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder={t.admin.emailPlaceholder}
                    className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                  />
                )}
                <div className="grid grid-cols-2 gap-2">
                  {editingUserId === null ? (
                    <select
                      value={newRole}
                      onChange={(e) =>
                        setNewRole(
                          e.target.value === 'lecturer' ? 'lecturer' : 'student',
                        )
                      }
                      aria-label="New user role"
                      className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                    >
                      <option value="student">{t.roles.student}</option>
                      <option value="lecturer">{t.roles.lecturer}</option>
                    </select>
                  ) : (
                    <span className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-slate-400 uppercase font-mono">
                      {translateRole(newRole, language)}
                    </span>
                  )}
                  <input
                    type="text"
                    value={newIdCode}
                    onChange={(e) => setNewIdCode(e.target.value)}
                    placeholder={t.admin.idPlaceholder}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder={t.admin.deptPlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                {editingUserId === null && (
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.admin.passwordPlaceholder}
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-3.5 pr-10 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={
                        showNewPassword
                          ? language === 'ta'
                            ? 'கடவுச்சொல்லை மறை'
                            : language === 'si'
                              ? 'මුරපදය සඟවන්න'
                              : 'Hide password'
                          : language === 'ta'
                            ? 'கடவுச்சொல்லைக் காட்டு'
                            : language === 'si'
                              ? 'මුරපදය පෙන්වන්න'
                              : 'Show password'
                      }
                      aria-pressed={showNewPassword}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {editingUserId !== null && (
                    <button
                      type="button"
                      onClick={resetUserForm}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    {editingUserId !== null
                      ? ui.saveChangesBtn
                      : t.admin.createAccountBtn}
                  </button>
                </div>
              </form>

              <section className="lg:col-span-8 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.admin.directoryTitle} ({usersList.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: ui.allStatusesLabel, count: usersList.length },
                        {
                          id: 'pending',
                          label: ui.approvalPendingStatus,
                          count: usersList.filter(
                            (u) => u.role !== 'admin' && u.approvalStatus === 'pending',
                          ).length,
                        },
                        {
                          id: 'approved',
                          label: ui.approvalApprovedStatus,
                          count: usersList.filter(
                            (u) => u.role === 'admin' || u.approvalStatus === 'approved',
                          ).length,
                        },
                        {
                          id: 'rejected',
                          label: ui.approvalRejectedStatus,
                          count: usersList.filter(
                            (u) => u.role !== 'admin' && u.approvalStatus === 'rejected',
                          ).length,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`user-filter-${f.id}`}
                        onClick={() => setUserStatusFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap ${
                          userStatusFilter === f.id
                            ? f.id === 'pending'
                              ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                              : f.id === 'rejected'
                                ? 'bg-red-500/20 text-red-200 border-red-500/40'
                                : f.id === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                                  : 'bg-blue-600 text-white border-blue-500'
                            : 'bg-[#060B18] text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        {f.label} ({f.count})
                      </button>
                    ))}
                  </div>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {(() => {
                    const statusRank = { pending: 0, rejected: 1, approved: 2 };
                    const sorted = [...usersList]
                      .filter((u) => {
                        if (userStatusFilter === 'all') return true;
                        const effectiveStatus =
                          u.role === 'admin' ? 'approved' : u.approvalStatus;
                        return effectiveStatus === userStatusFilter;
                      })
                      .sort((a, b) => {
                        const ra = a.role === 'admin' ? 2 : statusRank[a.approvalStatus];
                        const rb = b.role === 'admin' ? 2 : statusRank[b.approvalStatus];
                        return ra - rb;
                      });

                    if (sorted.length === 0) {
                      return (
                        <p className="py-6 text-center text-xs text-slate-400">
                          {ui.noUsersMatchFilter}
                        </p>
                      );
                    }

                    return sorted.map((u) => {
                      const effectiveStatus =
                        u.role === 'admin' ? 'approved' : u.approvalStatus;
                      const isRejectOpen = rejectingUserId === u.id;
                      const isBusy = approvalBusyId === u.id;

                      return (
                        <div
                          key={u.id}
                          data-testid={`admin-user-row-${u.id}`}
                          className="py-3 space-y-2.5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-white">
                                  {u.fullName}
                                </p>
                                <span className="font-mono text-[11px] text-blue-400 uppercase">
                                  {translateRole(u.role, language)}
                                </span>
                                {effectiveStatus === 'pending' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                    <Clock className="h-3 w-3" />
                                    {ui.approvalPendingStatus}
                                  </span>
                                )}
                                {effectiveStatus === 'approved' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                    <Check className="h-3 w-3" />
                                    {u.role === 'admin'
                                      ? ui.adminAccountNote
                                      : ui.approvalApprovedStatus}
                                  </span>
                                )}
                                {effectiveStatus === 'rejected' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-500/15 text-red-300 border border-red-500/30">
                                    <X className="h-3 w-3" />
                                    {ui.approvalRejectedStatus}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 mt-0.5 break-all">
                                {u.email}
                                {u.student
                                  ? ` · ${u.student.studentNumber} · ${u.student.department}`
                                  : u.lecturer
                                    ? ` · ${u.lecturer.staffNumber} · ${u.lecturer.department}`
                                    : ''}
                              </p>
                              {effectiveStatus === 'rejected' && u.rejectionReason && (
                                <p className="text-xs text-red-300/90 mt-1">
                                  {u.rejectionReason}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              {u.role !== 'admin' && effectiveStatus !== 'approved' && (
                                <button
                                  type="button"
                                  data-testid={`approve-user-${u.id}`}
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleSetUserApproval(u.id, 'approved')
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{ui.acceptBtn}</span>
                                </button>
                              )}
                              {u.role !== 'admin' && effectiveStatus !== 'rejected' && (
                                <button
                                  type="button"
                                  data-testid={`reject-user-${u.id}`}
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectingUserId(isRejectOpen ? null : u.id);
                                    setRejectReason('');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 disabled:opacity-50 text-red-200 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>{ui.rejectBtn}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUserId(u.id);
                                  setNewName(u.fullName);
                                  setNewEmail(u.email);
                                  setNewRole(
                                    u.role === 'lecturer' ? 'lecturer' : 'student',
                                  );
                                  setNewDept(
                                    u.student?.department ||
                                      u.lecturer?.department ||
                                      '',
                                  );
                                  setNewIdCode(
                                    u.student?.studentNumber ||
                                      u.lecturer?.staffNumber ||
                                      '',
                                  );
                                }}
                                aria-label={`${ui.editBtn} ${u.fullName}`}
                                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              {u.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  aria-label={`Remove ${u.fullName}`}
                                  className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {isRejectOpen && (
                            <div className="flex flex-col sm:flex-row gap-2 rounded-xl bg-[#060B18] border border-red-500/30 p-2.5">
                              <input
                                type="text"
                                data-testid={`reject-reason-${u.id}`}
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder={ui.rejectReasonPlaceholder}
                                className="flex-1 rounded-lg bg-[#0D1526] border border-slate-700 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                              />
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  data-testid={`confirm-reject-${u.id}`}
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleSetUserApproval(
                                      u.id,
                                      'rejected',
                                      rejectReason,
                                    )
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
                                >
                                  {ui.confirmRejectBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectingUserId(null);
                                    setRejectReason('');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                                >
                                  {t.common.cancel}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </section>
            </div>
          )}

          {section === 'knowledge' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddKb}
                className="lg:col-span-5 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3.5 h-fit"
              >
                <h3 className="font-display text-base font-semibold text-white">
                  {editingKbId !== null ? ui.editBtn : t.admin.addKbTitle}
                </h3>
                <input
                  type="text"
                  required
                  value={kbTitle}
                  onChange={(e) => setKbTitle(e.target.value)}
                  placeholder={t.admin.kbTitlePlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={kbCategory}
                    onChange={(e) => setKbCategory(e.target.value)}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                  >
                    {[
                      'Academic',
                      'Examinations',
                      'Departments',
                      'Student Services',
                      'Facilities',
                      'Contacts',
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {translateCategory(cat, language)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={kbLang}
                    onChange={(e) => setKbLang(e.target.value as AppLanguage)}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                  >
                    <option value="en">English</option>
                    <option value="ta">தமிழ்</option>
                    <option value="si">සිංහල</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={kbContact}
                  onChange={(e) => setKbContact(e.target.value)}
                  placeholder={t.admin.kbContactPlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <textarea
                  rows={4}
                  required
                  value={kbContent}
                  onChange={(e) => setKbContent(e.target.value)}
                  placeholder={t.admin.kbContentPlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  {editingKbId !== null && (
                    <button
                      type="button"
                      onClick={resetKbForm}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    {editingKbId !== null ? ui.saveChangesBtn : t.admin.saveKbBtn}
                  </button>
                </div>
              </form>

              <section className="lg:col-span-7 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-white">
                  {t.admin.kbRecordsTitle} ({kbItems.length})
                </h3>
                <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                  {kbItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#060B18] border border-slate-800 p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-mono text-blue-400">
                          {translateCategory(item.category, language)} ·{' '}
                          {item.language.toUpperCase()}
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-400">{item.content}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKbId(item.id);
                            setKbTitle(item.title);
                            setKbContent(item.content);
                            setKbCategory(item.category);
                            setKbLang(item.language);
                            setKbContact(item.contactInfo || '');
                          }}
                          aria-label={`${ui.editBtn} ${item.title}`}
                          className="text-slate-500 hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKb(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === 'locations' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddLocation}
                className="lg:col-span-4 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3.5 h-fit"
              >
                <h3 className="font-display text-base font-semibold text-white">
                  {editingLocId !== null ? ui.editBtn : t.admin.addLocTitle}
                </h3>
                <input
                  type="text"
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder={t.admin.locNamePlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={locCode}
                    onChange={(e) => setLocCode(e.target.value)}
                    placeholder={t.admin.locCodePlaceholder}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs font-mono text-white"
                  />
                  <select
                    value={locCat}
                    onChange={(e) => setLocCat(e.target.value)}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                  >
                    {[
                      'Lecture Hall',
                      'Library',
                      'Laboratory',
                      'Admin Office',
                      'Student Hub',
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {translateCategory(cat, language)}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={locBuilding}
                  onChange={(e) => setLocBuilding(e.target.value)}
                  placeholder={t.admin.locBuildingPlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={locFloor}
                    onChange={(e) => setLocFloor(e.target.value)}
                    placeholder={t.admin.locFloorPlaceholder}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={locCapacity}
                    onChange={(e) => setLocCapacity(e.target.value)}
                    placeholder={t.navigator.capacityLabel}
                    aria-label={t.navigator.capacityLabel}
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs font-mono text-white"
                  />
                </div>
                <input
                  type="text"
                  value={locHours}
                  onChange={(e) => setLocHours(e.target.value)}
                  placeholder={t.navigator.hoursLabel}
                  aria-label={t.navigator.hoursLabel}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={locDesc}
                  onChange={(e) => setLocDesc(e.target.value)}
                  placeholder={t.admin.kbContentPlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  {editingLocId !== null && (
                    <button
                      type="button"
                      onClick={resetLocForm}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-700 text-xs text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    {editingLocId !== null ? ui.saveChangesBtn : t.admin.saveLocBtn}
                  </button>
                </div>
              </form>

              <section className="lg:col-span-8 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-white">
                  {t.admin.registeredLocsTitle} ({locations.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {locations.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl bg-[#060B18] border border-slate-800 p-4 flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className="font-mono text-xs text-blue-400">
                          {l.code} · {translateCategory(l.category, language)}
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {l.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {l.building} · {l.floor}
                          {l.capacity ? ` · ${l.capacity} ${t.navigator.seatsWord}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLocId(l.id);
                            setLocName(l.name);
                            setLocCode(l.code);
                            setLocCat(l.category);
                            setLocBuilding(l.building);
                            setLocFloor(l.floor);
                            setLocCapacity(String(l.capacity ?? 60));
                            setLocHours(l.hours || '08:00 - 17:00');
                            setLocDesc(l.description || '');
                          }}
                          aria-label={`${ui.editBtn} ${l.name}`}
                          className="text-slate-500 hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(l.id)}
                          aria-label={`Remove ${l.name}`}
                          className="text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === 'announcements' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddAnnouncement}
                className="lg:col-span-4 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3.5 h-fit"
              >
                <h3 className="font-display text-base font-semibold text-white">
                  {editingAnnId !== null
                    ? t.announcementsPage.editTitle
                    : t.admin.addNoticeTitle}
                </h3>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder={t.admin.noticeHeadlinePlaceholder}
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white"
                />
                <div className="space-y-1">
                  <label
                    htmlFor="admin-ann-audience"
                    className="text-[11px] font-medium text-slate-400"
                  >
                    {t.announcementsPage.audienceLabel}
                  </label>
                  <select
                    id="admin-ann-audience"
                    value={annAudience}
                    onChange={(e) =>
                      setAnnAudience(e.target.value as AnnouncementAudience)
                    }
                    className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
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
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value)}
                  aria-label="Announcement category"
                  className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                >
                  {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {translateCategory(cat, language)}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={annLang}
                    onChange={(e) => setAnnLang(e.target.value as AppLanguage)}
                    aria-label="Announcement language"
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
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
                    className="rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2 text-xs text-white"
                  >
                    <option value="normal">{t.statuses.normal}</option>
                    <option value="urgent">{t.statuses.urgent}</option>
                  </select>
                </div>
                <textarea
                  rows={4}
                  required
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder={t.admin.noticeBodyPlaceholder}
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
                      onClick={resetAdminAnnForm}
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
                      : t.admin.publishNoticeBtn}
                  </button>
                </div>
              </form>

              <section className="lg:col-span-8 rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-white">
                    {t.admin.activeNoticesTitle} ({filteredAnnouncements.length})
                  </h3>
                  <div className="inline-flex rounded-xl bg-[#060B18] border border-slate-800 p-1">
                    {(
                      [
                        { id: 'all', label: t.announcementsPage.filterAll },
                        { id: 'en', label: 'EN' },
                        { id: 'ta', label: 'தமிழ்' },
                        { id: 'si', label: 'සිංහල' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnnLangFilter(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                          annLangFilter === opt.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  {filteredAnnouncements.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl bg-[#060B18] border p-4 flex items-start justify-between gap-3 ${
                        a.isPinned ? 'border-blue-500/40' : 'border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-blue-400 flex flex-wrap items-center gap-1.5">
                          {a.isPinned && (
                            <Pin className="h-3 w-3 text-cyan-400 shrink-0" />
                          )}
                          <span>
                            {translateCategory(a.category, language)} ·{' '}
                            {a.language.toUpperCase()} ·{' '}
                            {audienceLabel(a.targetAudience)} ·{' '}
                            {translateStatus(a.priority, language)} ·{' '}
                            {a.authorName}
                          </span>
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {a.title}
                        </p>
                        <p className="text-xs text-slate-400">{a.content}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleTogglePinAnnouncement(a)}
                          aria-label={`Toggle pin ${a.title}`}
                          className="p-1.5 text-slate-500 hover:text-cyan-300"
                        >
                          {a.isPinned ? (
                            <PinOff className="h-4 w-4" />
                          ) : (
                            <Pin className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAnnId(a.id);
                            setAnnTitle(a.title);
                            setAnnContent(a.content);
                            setAnnCategory(a.category);
                            setAnnLang(a.language);
                            setAnnPriority(a.priority);
                            setAnnAudience(a.targetAudience || 'everyone');
                            setAnnPinned(a.isPinned);
                          }}
                          aria-label={`Edit announcement ${a.title}`}
                          className="p-1.5 text-slate-500 hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(a.id)}
                          aria-label={`Delete announcement ${a.title}`}
                          className="p-1.5 text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
