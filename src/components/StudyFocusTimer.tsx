import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { localizeText } from '../i18n/localizeContent';
import { TRANSLATIONS } from '../i18n/translations';
import type { AssignmentItem } from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface StudyFocusTimerProps {
  language: AppLanguage;
  pendingAssignments: AssignmentItem[];
  onComplete?: (message: string) => void;
}

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export function StudyFocusTimer({
  language,
  pendingAssignments,
  onComplete,
}: StudyFocusTimerProps) {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  const totalSeconds = mode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onComplete?.(t.interactive.timerDoneMessage);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, onComplete, t.interactive.timerDoneMessage]);

  const handleModeChange = (nextMode: 'focus' | 'break') => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(nextMode === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(totalSeconds);
  };

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const progress = (totalSeconds - secondsLeft) / totalSeconds;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - progress * circumference;

  return (
    <section className="rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
          <Timer className="h-4 w-4 text-cyan-400" />
          <span>{t.interactive.timerTitle}</span>
        </h3>

        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#060B18] border border-slate-800">
          <button
            type="button"
            onClick={() => handleModeChange('focus')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
              mode === 'focus'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.interactive.timerFocus}
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('break')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
              mode === 'break'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.interactive.timerBreak}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="relative h-20 w-20 shrink-0">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84">
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="var(--svg-track)"
              strokeWidth="6"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={mode === 'focus' ? 'var(--svg-gold)' : '#10B981'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 300ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              data-testid="study-timer-display"
              className="font-mono text-sm font-bold text-white tabular-nums"
            >
              {minutes}:{seconds}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          {pendingAssignments.length > 0 && (
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              aria-label={t.interactive.timerSelectTask}
              className="w-full rounded-lg bg-[#060B18] border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">{t.interactive.timerSelectTask}</option>
              {pendingAssignments.slice(0, 6).map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.courseCode} · {localizeText(a.title, language)}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="study-timer-toggle"
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(totalSeconds);
                setRunning((prev) => !prev);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {running ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>{t.interactive.timerPause}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{t.interactive.timerStart}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={t.interactive.timerReset}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.interactive.timerReset}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
