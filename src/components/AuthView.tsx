import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import type { AppTheme } from '../App';
import { EXTRA_UI } from '../i18n/localizeContent';
import { TRANSLATIONS } from '../i18n/translations';
import { apiFetch, setMemorySessionToken } from '../lib/apiClient';
import { signInWithGoogle, logOutFirebase } from '../lib/firebase';
import uovGateImage from '../assets/images/uov_gate_official_1797665842214.jpg';
import type { UserSession } from '../types/campus';
import type { AppLanguage, UserRole } from '../utils/academicLogic';

interface AuthViewProps {
  language: AppLanguage;
  theme: AppTheme;
  onLanguageChange: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onAuthenticated: (user: UserSession) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

const DEPARTMENT_KEYS = [
  'Bio-Science',
  'Physical Science',
  'Business Economics',
  'Finance and Accountancy',
  'Management and Entrepreneurship',
  'Information and Communication Technology',
  'English Language Teaching',
] as const;

export function AuthView({
  language,
  theme,
  onLanguageChange,
  onToggleTheme,
  onAuthenticated,
}: AuthViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const [mode, setMode] = useState<AuthMode>('login');
  const [loginRole, setLoginRole] = useState<UserRole>('student');
  const [registerRole, setRegisterRole] = useState<'student' | 'lecturer'>('student');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [lecturerTitle, setLecturerTitle] = useState('Lecturer');
  const [officeLocation, setOfficeLocation] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [department, setDepartment] = useState('Information and Communication Technology');

  // Forgot password flow
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetCode, setResetCode] = useState('');
  const [previewCodeHint, setPreviewCodeHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const showPasswordLabel =
    language === 'ta'
      ? 'கடவுச்சொல்லைக் காட்டு'
      : language === 'si'
        ? 'මුරපදය පෙන්වන්න'
        : 'Show password';
  const hidePasswordLabel =
    language === 'ta'
      ? 'கடவுச்சொல்லை மறை'
      : language === 'si'
        ? 'මුරපදය සඟවන්න'
        : 'Hide password';

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ user: UserSession; token: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password, expectedRole: loginRole }),
        },
      );
      setMemorySessionToken(data.token);
      onAuthenticated(data.user);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (/pending administrator approval/i.test(msg)) {
        setError(ui.approvalPendingNotice);
      } else if (/rejected by an administrator/i.test(msg)) {
        setError(msg.includes(':') ? msg : ui.approvalRejectedNotice);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const data = await apiFetch<{
        user?: UserSession;
        token?: string;
        pendingApproval?: boolean;
        message?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          password,
          role: registerRole,
          ...(registerRole === 'lecturer'
            ? {
                staffNumber: studentNumber,
                title: lecturerTitle,
                officeLocation,
                specialization,
              }
            : { studentNumber }),
          department,
          preferredLanguage: language,
        }),
      });
      if (data.pendingApproval || !data.token) {
        setPassword('');
        setMode('login');
        setLoginRole(registerRole);
        setSuccessMsg(ui.registerPendingBanner);
        return;
      }
      if (data.user) {
        setMemorySessionToken(data.token);
        onAuthenticated(data.user);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (loginRole === 'admin') return;
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      setMemorySessionToken(null);
      const credential = await signInWithGoogle();
      const idToken = await credential.user.getIdToken(true);
      const data = await apiFetch<{ user: UserSession; token?: string }>(
        '/api/auth/firebase-sync',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        },
      );
      if (data.token) {
        setMemorySessionToken(data.token);
      }
      onAuthenticated(data.user);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google Sign-In was cancelled or failed.';
      if (/pending administrator approval/i.test(msg)) {
        await logOutFirebase().catch(() => undefined);
        setError(ui.approvalPendingNotice);
      } else if (/rejected by an administrator/i.test(msg)) {
        await logOutFirebase().catch(() => undefined);
        setError(msg.includes(':') ? msg : ui.approvalRejectedNotice);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      if (resetStep === 'request') {
        const res = await apiFetch<{ message: string; previewResetCode?: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({ email }),
          },
        );
        setSuccessMsg(res.message);
        if (res.previewResetCode) {
          setPreviewCodeHint(res.previewResetCode);
        }
        setResetStep('confirm');
      } else {
        const res = await apiFetch<{ message: string }>(
          '/api/auth/reset-password',
          {
            method: 'POST',
            body: JSON.stringify({ email, code: resetCode, newPassword }),
          },
        );
        setSuccessMsg(res.message);
        setMode('login');
        setResetStep('request');
        setPreviewCodeHint(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 grid lg:grid-cols-12">
      {/* Left Architectural Showcase (stays dark over photo in both themes) */}
      <div
        data-surface="hero-dark"
        className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden border-r border-slate-800/80"
      >
        <img
          src={uovGateImage}
          alt="University of Vavuniya Pampaimadu campus main entrance gate"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#120A10]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#120A10] via-[#120A10]/80 to-transparent" />

        <div className="relative z-10 p-8 xl:p-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              {t.brandName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-lg bg-[#120A10]/85 border border-slate-700/80 p-1"
              role="group"
              aria-label={t.common.languageLabel}
            >
              {(['en', 'ta', 'si'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    language === lang
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {lang === 'en' ? 'English' : lang === 'ta' ? 'தமிழ்' : 'සිංහල'}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="auth-theme-toggle"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark
              }
              title={
                theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark
              }
              className="px-3 py-2 rounded-lg bg-[#120A10]/85 border border-slate-700/80 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>{t.theme.light}</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-cyan-300 shrink-0" />
                  <span>{t.theme.dark}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="relative z-10 p-8 xl:p-10 max-w-2xl space-y-4">
          <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
            {t.tagline}
          </h1>
          <p className="text-sm xl:text-base text-slate-200 leading-relaxed">
            {t.auth.heroSummary}
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-700/60">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-cyan-300 text-sm font-semibold">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{t.auth.featureTutorTitle}</span>
              </div>
              <p className="text-xs text-slate-300">{t.auth.featureTutorDesc}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-blue-300 text-sm font-semibold">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>{t.auth.featurePdfTitle}</span>
              </div>
              <p className="text-xs text-slate-300">{t.auth.featurePdfDesc}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-indigo-300 text-sm font-semibold">
                <Compass className="h-4 w-4 shrink-0" />
                <span>{t.auth.featureNavTitle}</span>
              </div>
              <p className="text-xs text-slate-300">{t.auth.featureNavDesc}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Mobile Brand, Theme & Language Bar */}
          <div className="flex lg:hidden items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shrink-0">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              <span className="font-display font-bold text-white truncate">
                {t.brandName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1 rounded-lg bg-[#0D1526] border border-slate-800 p-1">
                {(['en', 'ta', 'si'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onLanguageChange(lang)}
                    className={`px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                      language === lang
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400'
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
                className="p-2 rounded-lg bg-[#0D1526] border border-slate-800 text-slate-200"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-blue-400" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Campus Gate Banner */}
          <div className="lg:hidden relative h-40 rounded-2xl overflow-hidden border border-slate-800/90">
            <img
              src={uovGateImage}
              alt="University of Vavuniya Pampaimadu campus main entrance gate"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#110A15]/85 via-transparent to-transparent" />
            <p className="absolute bottom-3 left-4 right-4 text-xs font-semibold text-white">
              {t.tagline}
            </p>
          </div>

          {/* Mode Tabs */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D1526] border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-lg transition-colors text-center leading-snug flex items-center justify-center ${
                  mode === 'login'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.auth.signInBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-lg transition-colors text-center leading-snug flex items-center justify-center ${
                  mode === 'register'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {ui.createAccountTab}
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-6 sm:p-7 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {mode === 'login'
                  ? t.auth.signInTitle
                  : mode === 'register'
                    ? registerRole === 'lecturer'
                      ? ui.registerLecturerTitle
                      : t.auth.registerTitle
                    : t.auth.forgotTitle}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {mode === 'login'
                  ? t.auth.signInSubtitle
                  : mode === 'register'
                    ? registerRole === 'lecturer'
                      ? ui.registerLecturerSubtitle
                      : t.auth.registerSubtitle
                    : t.auth.forgotSubtitle}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200"
              >
                {error}
              </div>
            )}

            {successMsg && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200 space-y-1">
                <p>{successMsg}</p>
                {previewCodeHint && (
                  <p className="font-mono text-xs text-emerald-300">
                    {t.auth.verificationCodePrefix}{' '}
                    <strong className="select-all">{previewCodeHint}</strong>
                  </p>
                )}
              </div>
            )}

            {mode === 'login' && (
              <>
                {/* Role selector tabs */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#060B18] border border-slate-800 p-1">
                  {(
                    [
                      {
                        id: 'student',
                        label: t.roles.student,
                        icon: GraduationCap,
                      },
                      {
                        id: 'lecturer',
                        label: t.roles.lecturer,
                        icon: UserCheck,
                      },
                      { id: 'admin', label: t.roles.admin, icon: ShieldCheck },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setLoginRole(item.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          loginRole === item.id
                            ? 'bg-slate-800 text-white border border-slate-700'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-slate-300"
                    >
                      {t.auth.emailLabel}
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          loginRole === 'admin'
                            ? 'admin@campusmate.edu'
                            : loginRole === 'lecturer'
                              ? 'lecturer@vau.ac.lk'
                              : 'student@vau.ac.lk'
                        }
                        className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-slate-300"
                      >
                        {t.auth.passwordLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300"
                      >
                        {t.auth.forgotLink}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? hidePasswordLabel : showPasswordLabel}
                        title={showPassword ? hidePasswordLabel : showPasswordLabel}
                        aria-pressed={showPassword}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{loading ? t.common.loading : t.auth.signInBtn}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                {loginRole !== 'admin' && (
                  <>
                    <div className="relative py-1">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-800" />
                      </div>
                      <div className="relative flex justify-center text-xs">
                        <span className="bg-[#0D1526] px-3 text-slate-500">
                          {t.auth.orDivider}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleSignIn}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-700 text-slate-200 text-sm font-medium flex items-center justify-center gap-2.5 transition-colors"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                      <span>{t.auth.googleBtn}</span>
                    </button>
                  </>
                )}
              </>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                {/* Account Role Selector (Student or Lecturer only) */}
                <div
                  className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#060B18] border border-slate-800 p-1"
                  role="group"
                  aria-label="Account role"
                >
                  {(
                    [
                      {
                        id: 'student',
                        label: t.roles.student,
                        icon: GraduationCap,
                      },
                      {
                        id: 'lecturer',
                        label: t.roles.lecturer,
                        icon: UserCheck,
                      },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`register-role-${item.id}`}
                        onClick={() => {
                          setRegisterRole(item.id);
                          setStudentNumber('');
                          setError(null);
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          registerRole === item.id
                            ? 'bg-slate-800 text-white border border-slate-700'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {t.auth.fullNameLabel}
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={
                        registerRole === 'lecturer'
                          ? 'Dr. Kavinda Perera'
                          : 'Kavya Ramesh'
                      }
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-id"
                      className="block text-xs font-medium text-slate-300"
                    >
                      {registerRole === 'lecturer'
                        ? ui.staffNumberLabel
                        : t.auth.studentNumberLabel}
                    </label>
                    <input
                      id="reg-id"
                      type="text"
                      required
                      value={studentNumber}
                      onChange={(e) => setStudentNumber(e.target.value)}
                      placeholder={
                        registerRole === 'lecturer'
                          ? 'STF-ICT-104'
                          : '2022/ICT/045'
                      }
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-dept"
                      className="block text-xs font-medium text-slate-300"
                    >
                      {t.auth.departmentLabel}
                    </label>
                    <select
                      id="reg-dept"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    >
                      {DEPARTMENT_KEYS.map((deptKey, idx) => (
                        <option key={deptKey} value={deptKey}>
                          {t.auth.departments[idx] || deptKey}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {registerRole === 'lecturer' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-title"
                        className="block text-xs font-medium text-slate-300"
                      >
                        {ui.lecturerTitleLabel}
                      </label>
                      <select
                        id="reg-title"
                        value={lecturerTitle}
                        onChange={(e) => setLecturerTitle(e.target.value)}
                        className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="Lecturer">Lecturer</option>
                        <option value="Senior Lecturer">Senior Lecturer</option>
                        <option value="Professor">Professor</option>
                        <option value="Instructor">Instructor</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="reg-office"
                        className="block text-xs font-medium text-slate-300"
                      >
                        {ui.officeLocationLabel}
                      </label>
                      <input
                        id="reg-office"
                        type="text"
                        value={officeLocation}
                        onChange={(e) => setOfficeLocation(e.target.value)}
                        placeholder="ICT Block · R204"
                        className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {registerRole === 'lecturer' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-spec"
                      className="block text-xs font-medium text-slate-300"
                    >
                      {ui.specializationLabel}
                    </label>
                    <input
                      id="reg-spec"
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="Machine Learning, Cloud Systems..."
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      registerRole === 'lecturer'
                        ? 'lecturer@vau.ac.lk'
                        : 'student@vau.ac.lk'
                    }
                    className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.auth.minCharsHint}
                      className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-3.5 pr-11 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? hidePasswordLabel : showPasswordLabel}
                      title={showPassword ? hidePasswordLabel : showPasswordLabel}
                      aria-pressed={showPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {loading
                      ? t.common.loading
                      : registerRole === 'lecturer'
                        ? ui.createLecturerAccountBtn
                        : t.auth.registerBtn}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-medium text-slate-300"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      loginRole === 'admin'
                        ? 'admin@campusmate.edu'
                        : loginRole === 'lecturer'
                          ? 'lecturer@vau.ac.lk'
                          : 'student@vau.ac.lk'
                    }
                    className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {resetStep === 'confirm' && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="forgot-code"
                        className="block text-xs font-medium text-slate-300"
                      >
                        {t.auth.resetCodeLabel}
                      </label>
                      <input
                        id="forgot-code"
                        type="text"
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder={t.auth.resetCodePlaceholder}
                        className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="forgot-newpass"
                        className="block text-xs font-medium text-slate-300"
                      >
                        {t.auth.newPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          id="forgot-newpass"
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder={t.auth.minCharsHint}
                          className="w-full rounded-xl bg-[#060B18] border border-slate-800 pl-3.5 pr-11 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label={showNewPassword ? hidePasswordLabel : showPasswordLabel}
                          title={showNewPassword ? hidePasswordLabel : showPasswordLabel}
                          aria-pressed={showNewPassword}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>
                    {resetStep === 'request'
                      ? t.auth.sendCodeBtn
                      : t.auth.updatePasswordBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setResetStep('request');
                    setError(null);
                  }}
                  className="w-full py-2 text-xs text-slate-400 hover:text-white"
                >
                  {t.auth.backToSignIn}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
