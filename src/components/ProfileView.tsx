import { useEffect, useState, type FormEvent } from 'react';
import { Save, Shield, User } from 'lucide-react';
import { TRANSLATIONS, translateRole } from '../i18n/translations';
import { apiFetch } from '../lib/apiClient';
import type { UserSession } from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface ProfileViewProps {
  language: AppLanguage;
  user: UserSession;
  onUpdated: (user: UserSession) => void;
  onLanguageChange: (lang: AppLanguage) => void;
}

export function ProfileView({
  language,
  user,
  onUpdated,
  onLanguageChange,
}: ProfileViewProps) {
  const t = TRANSLATIONS[language];
  const [fullName, setFullName] = useState(user.fullName);
  const [preferredLanguage, setPreferredLanguage] =
    useState<AppLanguage>(language);
  const [phone, setPhone] = useState(user.phone || '');
  const [bio, setBio] = useState(user.bio || '');
  const [department, setDepartment] = useState(
    user.studentProfile?.department || user.lecturerProfile?.department || '',
  );
  const [semester, setSemester] = useState(
    user.studentProfile?.semester || 'Semester 5',
  );
  const [officeLocation, setOfficeLocation] = useState(
    user.lecturerProfile?.officeLocation || '',
  );
  const [specialization, setSpecialization] = useState(
    user.lecturerProfile?.specialization || '',
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setPreferredLanguage(language);
  }, [language]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserSession }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          preferredLanguage,
          phone,
          bio,
          department,
          semester,
          officeLocation,
          specialization,
        }),
      });
      onUpdated(res.user);
      onLanguageChange(res.user.preferredLanguage);
      setSavedMsg(TRANSLATIONS[res.user.preferredLanguage].profile.savedNotice);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 animate-enter">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          {t.profile.title}
        </h2>
        <p className="text-sm text-slate-400">{t.profile.subtitle}</p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200">
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center">
              <User className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                {user.fullName}
              </p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-cyan-300">
            <Shield className="h-4 w-4" />
            <span>{translateRole(user.role, language)}</span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="prof-name"
              className="text-xs font-medium text-slate-300"
            >
              {t.profile.fullNameLabel}
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prof-lang"
              className="text-xs font-medium text-slate-300"
            >
              {t.profile.preferredLangLabel}
            </label>
            <select
              id="prof-lang"
              value={preferredLanguage}
              onChange={(e) => {
                const next = e.target.value as AppLanguage;
                setPreferredLanguage(next);
                onLanguageChange(next);
              }}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="en">English</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="si">Sinhala (සිංහල)</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="prof-phone"
              className="text-xs font-medium text-slate-300"
            >
              {t.profile.phoneLabel}
            </label>
            <input
              id="prof-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+94 77 000 0000"
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prof-dept"
              className="text-xs font-medium text-slate-300"
            >
              {t.profile.departmentLabel}
            </label>
            <input
              id="prof-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        {user.role === 'student' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                {t.profile.studentNumberLabel}
              </label>
              <input
                type="text"
                disabled
                value={
                  user.studentProfile?.studentNumber ||
                  t.profile.assignedFallback
                }
                className="w-full rounded-xl bg-[#060B18]/60 border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-slate-400"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="prof-sem"
                className="text-xs font-medium text-slate-300"
              >
                {t.profile.semesterLabel}
              </label>
              <input
                id="prof-sem"
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>
        )}

        {user.role === 'lecturer' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="prof-office"
                className="text-xs font-medium text-slate-300"
              >
                {t.profile.officeLabel}
              </label>
              <input
                id="prof-office"
                type="text"
                value={officeLocation}
                onChange={(e) => setOfficeLocation(e.target.value)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="prof-spec"
                className="text-xs font-medium text-slate-300"
              >
                {t.profile.specializationLabel}
              </label>
              <input
                id="prof-spec"
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="prof-bio"
            className="text-xs font-medium text-slate-300"
          >
            {t.profile.bioLabel}
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? t.profile.savingBtn : t.profile.saveBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
