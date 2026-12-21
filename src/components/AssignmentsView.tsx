import { useState, type FormEvent } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { EXTRA_UI, localizeText } from '../i18n/localizeContent';
import {
  TRANSLATIONS,
  getDateLocale,
  translatePriority,
} from '../i18n/translations';
import { apiDownloadFile, apiFetch } from '../lib/apiClient';
import type { AssignmentFileMeta, AssignmentItem } from '../types/campus';
import {
  calculateAssignmentStats,
  sortAssignmentsByUrgency,
  type AppLanguage,
  type UserRole,
} from '../utils/academicLogic';

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const ACCEPTED_FILE_EXTENSIONS =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.txt,.csv,.md,.png,.jpg,.jpeg,.webp,.gif,.zip';
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf('base64,');
      resolve(idx >= 0 ? result.slice(idx + 7) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

interface AssignmentsViewProps {
  language: AppLanguage;
  userRole: UserRole;
  assignments: AssignmentItem[];
  onRefresh: () => Promise<void>;
  onAskAi?: (prompt: string) => void;
  onToast?: (message: string) => void;
}

export function AssignmentsView({
  language,
  userRole,
  assignments,
  onRefresh,
  onAskAi,
  onToast,
}: AssignmentsViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const dateLocale = getDateLocale(language);

  const isStudent = userRole === 'student';
  const canManage = userRole === 'lecturer' || userRole === 'admin';

  const copy =
    language === 'ta'
      ? {
          studentSubtitle: 'விரிவுரையாளர்கள் வழங்கிய பணிகளைப் பார்த்துச் சமர்ப்பிக்கவும்.',
          lecturerSubtitle: 'மாணவர்களுக்கான பணிகளை உருவாக்கி, திருத்தி மற்றும் வெளியிடவும்.',
          submitBtn: 'சமர்ப்பி',
          submittedBadge: 'சமர்ப்பிக்கப்பட்டது',
          unsubmitBtn: 'திரும்பப் பெறு',
          notePlaceholder: 'விருப்பக் குறிப்பு அல்லது சமர்ப்பிப்பு இணைப்பு (எ.கா., Google Drive / GitHub)...',
          confirmSubmitBtn: 'சமர்ப்பிப்பை உறுதிசெய்',
          publishedBadge: 'மாணவர்களுக்கு வெளியிடப்பட்டது',
          submittedToast: 'பணி வெற்றிகரமாகச் சமர்ப்பிக்கப்பட்டது.',
          createdToast: 'பணி உருவாக்கப்பட்டு மாணவர்களுக்கு வெளியிடப்பட்டது.',
          materialsLabel: 'விரிவுரையாளர் ஆவணங்கள்',
          attachFileLabel: 'ஆவணங்களை இணைக்கவும் (PDF, Word, புகைப்படம், PPT, Excel, ZIP — அதிகபட்சம் 3 MB)',
          attachShortBtn: 'கோப்பு இணை',
          uploadFileLabel: 'உங்கள் பணிக் கோப்பைப் பதிவேற்றவும் (PDF, Word, புகைப்படம், ZIP — அதிகபட்சம் 3 MB)',
          mySubmissionsLabel: 'எனது சமர்ப்பிப்புகள்',
          studentSubmissionsLabel: 'மாணவர் சமர்ப்பிப்புகள்',
          downloadLabel: 'பதிவிறக்கு',
          removeFileLabel: 'நீக்கு',
          uploadingLabel: 'பதிவேற்றுகிறது...',
          fileTooLarge: 'கோப்பு அளவு 3 MB-க்கு மிகாமல் இருக்க வேண்டும்.',
          fileUploadedToast: 'கோப்பு வெற்றிகரமாகப் பதிவேற்றப்பட்டது.',
          fileRemovedToast: 'கோப்பு நீக்கப்பட்டது.',
        }
      : language === 'si'
        ? {
            studentSubtitle: 'කථිකාචාර්යවරුන් පළ කළ පැවරුම් බලා ඉදිරිපත් කරන්න.',
            lecturerSubtitle: 'සිසුන් සඳහා පැවරුම් නිර්මාණය කර, සංස්කරණය කර පළ කරන්න.',
            submitBtn: 'ඉදිරිපත් කරන්න',
            submittedBadge: 'ඉදිරිපත් කළා',
            unsubmitBtn: 'ආපසු ගන්න',
            notePlaceholder: 'විකල්ප සටහනක් හෝ සබැඳියක් (උදා: Google Drive / GitHub)...',
            confirmSubmitBtn: 'ඉදිරිපත් කිරීම තහවුරු කරන්න',
            publishedBadge: 'සිසුන්ට පළ කර ඇත',
            submittedToast: 'පැවරුම සාර්ථකව ඉදිරිපත් කරන ලදී.',
            createdToast: 'පැවරුම නිර්මාණය කර සිසුන්ට පළ කරන ලදී.',
            materialsLabel: 'පැවරුම් ලේඛන',
            attachFileLabel: 'ලේඛන අමුණන්න (PDF, Word, ඡායාරූප, PPT, Excel, ZIP — උපරිම 3 MB)',
            attachShortBtn: 'ගොනුව අමුණන්න',
            uploadFileLabel: 'ඔබේ පැවරුම් ගොනුව උඩුගත කරන්න (PDF, Word, ඡායාරූප, ZIP — උපරිම 3 MB)',
            mySubmissionsLabel: 'මගේ ඉදිරිපත් කිරීම්',
            studentSubmissionsLabel: 'සිසු ඉදිරිපත් කිරීම්',
            downloadLabel: 'බාගන්න',
            removeFileLabel: 'ඉවත් කරන්න',
            uploadingLabel: 'උඩුගත වෙමින්...',
            fileTooLarge: 'ගොනු ප්‍රමාණය 3 MB ට අඩු විය යුතුය.',
            fileUploadedToast: 'ගොනුව සාර්ථකව උඩුගත කරන ලදී.',
            fileRemovedToast: 'ගොනුව ඉවත් කරන ලදී.',
          }
        : {
            studentSubtitle: 'View assignments published by your lecturers and submit your work.',
            lecturerSubtitle: 'Create, edit, and publish assignments for students.',
            submitBtn: 'Submit Assignment',
            submittedBadge: 'Submitted',
            unsubmitBtn: 'Unsubmit',
            notePlaceholder: 'Optional submission note or link (e.g., Google Drive / GitHub URL)...',
            confirmSubmitBtn: 'Confirm Submission',
            publishedBadge: 'Published to students',
            submittedToast: 'Assignment submitted successfully.',
            createdToast: 'Assignment created and published to students.',
            materialsLabel: 'Assignment Documents',
            attachFileLabel: 'Attach documents (PDF, Word, Photo, PPT, Excel, TXT, ZIP — max 3 MB each)',
            attachShortBtn: 'Attach File',
            uploadFileLabel: 'Upload your work (PDF, Word, Photo, PPT, Excel, TXT, ZIP — max 3 MB)',
            mySubmissionsLabel: 'My Submitted Files',
            studentSubmissionsLabel: 'Student Submissions',
            downloadLabel: 'Download',
            removeFileLabel: 'Remove',
            uploadingLabel: 'Uploading...',
            fileTooLarge: 'Each file must be 3 MB or smaller.',
            fileUploadedToast: 'File uploaded successfully.',
            fileRemovedToast: 'File removed.',
          };

  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'urgent'>(
    'all',
  );
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [promptFilesToUpload, setPromptFilesToUpload] = useState<File[]>([]);
  const [uploadingFileForId, setUploadingFileForId] = useState<number | null>(null);
  const [expandedSubsId, setExpandedSubsId] = useState<number | null>(null);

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
    setPromptFilesToUpload([]);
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

  const uploadAssignmentFile = async (
    assignmentId: number,
    file: File,
    kind: 'prompt' | 'submission',
    note?: string,
  ) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(copy.fileTooLarge);
    }
    const contentBase64 = await readFileAsBase64(file);
    await apiFetch(`/api/assignments/${assignmentId}/files`, {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        contentBase64,
        kind,
        note: note?.trim() || '',
      }),
    });
  };

  const handleDownloadFile = async (file: AssignmentFileMeta) => {
    setError(null);
    try {
      await apiDownloadFile(
        `/api/assignments/${file.assignmentId}/files/${file.id}/download`,
        file.fileName,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to download file.');
    }
  };

  const handleDeleteFile = async (file: AssignmentFileMeta) => {
    setError(null);
    try {
      await apiFetch(`/api/assignments/${file.assignmentId}/files/${file.id}`, {
        method: 'DELETE',
      });
      onToast?.(copy.fileRemovedToast);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to remove file.');
    }
  };

  const handleQuickAttachPrompt = async (
    assignmentId: number,
    fileList: FileList | null,
  ) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploadingFileForId(assignmentId);
    try {
      for (const file of Array.from(fileList)) {
        await uploadAssignmentFile(assignmentId, file, 'prompt');
      }
      onToast?.(copy.fileUploadedToast);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingFileForId(null);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedCode = courseCode.trim().toUpperCase();
    if (trimmedTitle.length < 3 || trimmedCode.length < 2 || !dueDate) {
      setError(t.assignments.titlePlaceholder);
      return;
    }
    const oversized = promptFilesToUpload.find((f) => f.size > MAX_UPLOAD_BYTES);
    if (oversized) {
      setError(copy.fileTooLarge);
      return;
    }
    const isoDue = new Date(dueDate).toISOString();
    setSubmitting(true);
    try {
      let targetAssignmentId: number | null = editingId;
      if (editingId !== null) {
        await apiFetch(`/api/assignments/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: trimmedTitle,
            courseCode: trimmedCode,
            description: description.trim(),
            dueDate: isoDue,
            estimatedHours,
            reminderEnabled,
            isGlobal: true,
          }),
        });
      } else {
        const res = await apiFetch<{ assignment: AssignmentItem }>(
          '/api/assignments',
          {
            method: 'POST',
            body: JSON.stringify({
              title: trimmedTitle,
              courseCode: trimmedCode,
              description: description.trim(),
              dueDate: isoDue,
              estimatedHours,
              reminderEnabled,
              isGlobal: true,
            }),
          },
        );
        targetAssignmentId = res.assignment.id;
      }

      if (targetAssignmentId !== null && promptFilesToUpload.length > 0) {
        for (const file of promptFilesToUpload) {
          await uploadAssignmentFile(targetAssignmentId, file, 'prompt');
        }
      }

      onToast?.(editingId !== null ? ui.saveChangesBtn : copy.createdToast);
      resetForm();
      setShowAddForm(false);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSubmit = async (item: AssignmentItem) => {
    setError(null);
    if (submissionFile && submissionFile.size > MAX_UPLOAD_BYTES) {
      setError(copy.fileTooLarge);
      return;
    }
    setUploadingFileForId(item.id);
    try {
      if (submissionFile) {
        await uploadAssignmentFile(
          item.id,
          submissionFile,
          'submission',
          submissionNote,
        );
      } else {
        await apiFetch(`/api/assignments/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'completed',
            ...(submissionNote.trim()
              ? { submissionNote: submissionNote.trim() }
              : {}),
          }),
        });
      }
      setSubmittingId(null);
      setSubmissionNote('');
      setSubmissionFile(null);
      onToast?.(copy.submittedToast);
      await onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit assignment.');
    } finally {
      setUploadingFileForId(null);
    }
  };

  const handleToggleStatus = async (item: AssignmentItem, note?: string) => {
    try {
      const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
      await apiFetch(`/api/assignments/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          ...(nextStatus === 'completed' && note?.trim()
            ? { submissionNote: note.trim() }
            : {}),
        }),
      });
      setSubmittingId(null);
      setSubmissionNote('');
      setSubmissionFile(null);
      onToast?.(
        nextStatus === 'completed'
          ? copy.submittedToast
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
          <p className="text-sm text-slate-400">
            {isStudent ? copy.studentSubtitle : copy.lecturerSubtitle}
          </p>
        </div>

        {canManage && (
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
        )}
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

      {/* Add Assignment Form (Lecturers & Admins only) */}
      {canManage && showAddForm && (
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

          <div className="space-y-2">
            <label
              htmlFor="assign-files"
              className="text-xs font-medium text-slate-300 flex items-center gap-1.5"
            >
              <Paperclip className="h-3.5 w-3.5 text-blue-400" />
              <span>{copy.attachFileLabel}</span>
            </label>
            <input
              id="assign-files"
              type="file"
              multiple
              accept={ACCEPTED_FILE_EXTENSIONS}
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []);
                const bad = picked.find((f) => f.size > MAX_UPLOAD_BYTES);
                if (bad) {
                  setError(copy.fileTooLarge);
                  return;
                }
                setError(null);
                setPromptFilesToUpload((prev) => [...prev, ...picked]);
                e.target.value = '';
              }}
              className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600/20 file:text-blue-300 hover:file:bg-blue-600/30 cursor-pointer"
            />
            {promptFilesToUpload.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {promptFilesToUpload.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#060B18] border border-slate-700 px-2.5 py-1 text-xs text-slate-200"
                  >
                    <FileText className="h-3 w-3 text-blue-400 shrink-0" />
                    <span className="max-w-[180px] truncate">{file.name}</span>
                    <span className="text-slate-500">
                      ({formatFileSize(file.size)})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPromptFilesToUpload((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                      aria-label={`Remove ${file.name}`}
                      className="text-slate-400 hover:text-red-400 ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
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
                      {isStudent ? (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 text-[11px] font-medium transition-colors"
                        >
                          {item.status === 'completed'
                            ? copy.unsubmitBtn
                            : copy.submitBtn}
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-emerald-400">
                          {copy.publishedBadge}
                        </span>
                      )}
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
              className={`rounded-2xl bg-[#0D1526] border p-5 space-y-4 transition-colors ${
                item.isUrgent
                  ? 'border-red-500/35'
                  : 'border-slate-800/90'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  {isStudent ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.status === 'completed') {
                          void handleToggleStatus(item);
                        } else {
                          setSubmittingId(submittingId === item.id ? null : item.id);
                          setSubmissionNote('');
                        }
                      }}
                      aria-label={
                        item.status === 'completed'
                          ? `${copy.unsubmitBtn} ${item.title}`
                          : `${copy.submitBtn} ${item.title}`
                      }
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
                  ) : (
                    <div
                      className={`mt-1 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.status === 'completed'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'border-slate-700 text-slate-500'
                      }`}
                    >
                      {item.status === 'completed' && (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                    </div>
                  )}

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
                      {canManage && item.isGlobal && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400 font-medium">
                            {copy.publishedBadge}
                          </span>
                        </>
                      )}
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

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-end sm:self-center">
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
                          ? copy.submittedBadge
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
                      ? copy.submittedBadge
                      : translatePriority(item.priority, language)}
                  </span>

                  {isStudent && (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.status === 'completed') {
                          void handleToggleStatus(item);
                        } else {
                          setSubmittingId(submittingId === item.id ? null : item.id);
                          setSubmissionNote('');
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        item.status === 'completed'
                          ? 'border border-slate-700 text-slate-300 hover:text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {item.status === 'completed'
                          ? copy.unsubmitBtn
                          : copy.submitBtn}
                      </span>
                    </button>
                  )}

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

                  {canManage && (
                    <>
                      <label
                        title={copy.attachShortBtn}
                        className="p-2 rounded-lg border border-slate-800 bg-[#060B18] text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-colors cursor-pointer"
                      >
                        <Paperclip className="h-4 w-4" />
                        <input
                          type="file"
                          multiple
                          accept={ACCEPTED_FILE_EXTENSIONS}
                          className="hidden"
                          onChange={(e) => {
                            void handleQuickAttachPrompt(item.id, e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>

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
                    </>
                  )}
                </div>
              </div>

              {/* Lecturer-attached assignment documents */}
              {(item.promptFiles?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-slate-800/70 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1.5">
                    <Paperclip className="h-3 w-3 text-blue-400" />
                    <span>{copy.materialsLabel}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.promptFiles!.map((file) => (
                      <div
                        key={file.id}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#060B18] border border-slate-800 px-3 py-1.5 text-xs text-slate-200"
                      >
                        {isImageMime(file.mimeType) ? (
                          <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                        )}
                        <span className="max-w-[200px] truncate">{file.fileName}</span>
                        <span className="text-slate-500 text-[11px]">
                          {formatFileSize(file.fileSize)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDownloadFile(file)}
                          title={copy.downloadLabel}
                          className="text-blue-400 hover:text-blue-300"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteFile(file)}
                            title={copy.removeFileLabel}
                            className="text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student's own uploaded submission files */}
              {isStudent && (item.submissions?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-slate-800/70 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{copy.mySubmissionsLabel}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.submissions!.map((file) => (
                      <div
                        key={file.id}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/5 border border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-100"
                      >
                        {isImageMime(file.mimeType) ? (
                          <ImageIcon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        )}
                        <span className="max-w-[200px] truncate">{file.fileName}</span>
                        <span className="text-emerald-300/70 text-[11px]">
                          {formatFileSize(file.fileSize)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDownloadFile(file)}
                          title={copy.downloadLabel}
                          className="text-emerald-300 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteFile(file)}
                          title={copy.removeFileLabel}
                          className="text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lecturer/Admin view of student submissions */}
              {canManage && (item.submissions?.length ?? 0) > 0 && (
                <div className="pt-3 border-t border-slate-800/70 space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSubsId(expandedSubsId === item.id ? null : item.id)
                    }
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {copy.studentSubmissionsLabel} ({item.submissions!.length})
                    </span>
                  </button>
                  {expandedSubsId === item.id && (
                    <div className="space-y-2 pt-1">
                      {item.submissions!.map((file) => (
                        <div
                          key={file.id}
                          className="rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">
                                {file.uploaderName}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-300 truncate">
                                {file.fileName} ({formatFileSize(file.fileSize)})
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-500">
                                {new Date(file.createdAt).toLocaleString(dateLocale)}
                              </span>
                            </div>
                            {file.note && (
                              <p className="text-slate-400 text-[11px]">{file.note}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDownloadFile(file)}
                            className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 font-semibold inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{copy.downloadLabel}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Student file + note submission drawer */}
              {isStudent && submittingId === item.id && item.status !== 'completed' && (
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`submit-file-${item.id}`}
                      className="text-xs font-medium text-slate-300 flex items-center gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{copy.uploadFileLabel}</span>
                    </label>
                    <input
                      id={`submit-file-${item.id}`}
                      type="file"
                      accept={ACCEPTED_FILE_EXTENSIONS}
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (file && file.size > MAX_UPLOAD_BYTES) {
                          setError(copy.fileTooLarge);
                          e.target.value = '';
                          return;
                        }
                        setError(null);
                        setSubmissionFile(file);
                      }}
                      className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600/20 file:text-emerald-300 hover:file:bg-emerald-600/30 cursor-pointer"
                    />
                    {submissionFile && (
                      <p className="text-[11px] text-emerald-300">
                        {submissionFile.name} ({formatFileSize(submissionFile.size)})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={submissionNote}
                      onChange={(e) => setSubmissionNote(e.target.value)}
                      placeholder={copy.notePlaceholder}
                      className="flex-1 rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittingId(null);
                          setSubmissionNote('');
                          setSubmissionFile(null);
                        }}
                        className="px-3 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white"
                      >
                        {t.common.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={uploadingFileForId === item.id}
                        onClick={() => void handleStudentSubmit(item)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {uploadingFileForId === item.id
                            ? copy.uploadingLabel
                            : copy.confirmSubmitBtn}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
