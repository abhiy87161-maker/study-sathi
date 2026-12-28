import React, { useEffect, useMemo, useState } from 'react';
import { Coffee, Pause, Play, Square, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  SubjectDisplayMode,
  formatChapterLabel,
  formatSubjectLabel,
} from '../data/examCatalog';
import { deleteStudySession } from '../firebase/firestoreService';
import { AppRoute } from '../types/models';
import {
  formatDuration,
  formatHoursMinutes,
  formatReadableDate,
  formatTimestampTime,
  getLocalDateKey,
  getMonthKey,
  getWeekStartKey,
} from '../utils/date';

export function StudyTimerView({ onNavigate }: { onNavigate?: (route: AppRoute) => void }) {
  const {
    profile,
    resolvedSubjects,
    mySyllabusProgress,
    mySessions,
    timerState,
    elapsedStudySec,
    elapsedBreakSec,
    startTimer,
    pauseTimer,
    resumeTimer,
    startBreak,
    endBreak,
    stopAndSaveTimer,
    discardTimer,
  } = useStudy();

  const displayMode: SubjectDisplayMode = profile?.subjectDisplayMode || profile?.studyLanguage || 'English';

  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>(timerState.subjectKey || '');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(timerState.chapterId || '');
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resolvedSubjects.length === 0) {
      setSelectedSubjectKey('');
      return;
    }
    if (!resolvedSubjects.some((s) => s.key === selectedSubjectKey)) {
      setSelectedSubjectKey(resolvedSubjects[0].key);
      setSelectedChapterId('');
    }
  }, [resolvedSubjects, selectedSubjectKey]);

  const activeSubject = useMemo(
    () => resolvedSubjects.find((s) => s.key === selectedSubjectKey) || null,
    [resolvedSubjects, selectedSubjectKey]
  );

  const chapterOptions = useMemo(() => {
    if (!activeSubject) return [];
    const hiddenSet = new Set(
      mySyllabusProgress.filter((d) => d.hidden).map((d) => d.id)
    );
    const tplChapters = activeSubject.chapters
      .filter((c) => !hiddenSet.has(c.id))
      .map((c) => {
        const override = mySyllabusProgress.find((d) => d.id === c.id);
        return {
          id: c.id,
          label: override?.chapterName
            ? override.chapterName
            : formatChapterLabel(c, displayMode),
        };
      });
    const customChapters = mySyllabusProgress
      .filter((d) => d.subjectKey === activeSubject.key && d.isCustom && !d.hidden)
      .map((d) => ({
        id: d.id,
        label: d.chapterName,
      }));
    return [...tplChapters, ...customChapters];
  }, [activeSubject, mySyllabusProgress, displayMode]);

  const todayKey = getLocalDateKey();
  const weekStart = getWeekStartKey();
  const monthKey = getMonthKey();

  const stats = useMemo(() => {
    let todaySec = 0;
    let weekSec = 0;
    let monthSec = 0;
    let breakSec = 0;
    let periodStudySec = 0;
    let periodBreakSec = 0;
    const bySubj = new Map<string, number>();

    mySessions.forEach((s) => {
      if (s.date === todayKey) todaySec += s.durationSeconds;
      if (s.date >= weekStart) weekSec += s.durationSeconds;
      if (s.date.startsWith(monthKey)) {
        monthSec += s.durationSeconds;
        breakSec += s.breakDurationSeconds;
      }

      const inPeriod =
        reportPeriod === 'daily'
          ? s.date === todayKey
          : reportPeriod === 'weekly'
            ? s.date >= weekStart
            : s.date.startsWith(monthKey);

      if (inPeriod) {
        periodStudySec += s.durationSeconds;
        periodBreakSec += s.breakDurationSeconds;
        const matched = s.subjectKey
          ? resolvedSubjects.find((r) => r.key === s.subjectKey)
          : undefined;
        const label = matched ? formatSubjectLabel(matched, displayMode) : s.subject;
        bySubj.set(label, (bySubj.get(label) || 0) + s.durationSeconds);
      }
    });

    return {
      todaySec,
      weekSec,
      monthSec,
      breakSec,
      periodStudySec,
      periodBreakSec,
      sessionsCount: mySessions.length,
      subjectRows: Array.from(bySubj.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [mySessions, todayKey, weekStart, monthKey, reportPeriod, resolvedSubjects, displayMode]);

  const handleStart = async () => {
    if (!activeSubject) {
      await startTimer('General Study');
      return;
    }
    const subjLabel = formatSubjectLabel(activeSubject, displayMode);
    const chap = chapterOptions.find((c) => c.id === selectedChapterId);
    await startTimer(subjLabel, '', '', {
      subjectKey: activeSubject.key,
      chapterId: chap?.id || '',
      chapterName: chap?.label || '',
    });
  };

  const handleStopSave = async () => {
    setBusy(true);
    setNote('');
    try {
      const saved = await stopAndSaveTimer();
      setNote(saved > 0 ? `Saved ${formatHoursMinutes(saved)} session to cloud.` : 'Timer reset.');
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;
  const isPink = profile.persona === 'amrisha';
  const accentBg = isPink ? 'bg-[#DB2777] hover:bg-[#BE185D]' : 'bg-[#356AE6] hover:bg-[#2554C7]';
  const softCard = isPink ? 'bg-[#FCEBF2]/60 border-[#F5D0E0]' : 'bg-[#EAF1FF]/70 border-[#D4E2FF]';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Timer Surface */}
        <div className={`lg:col-span-7 rounded-3xl border p-6 sm:p-8 flex flex-col items-center justify-between ${softCard}`}>
          <div className="w-full flex items-center justify-between text-xs text-[#788195]">
            <span className="font-medium text-[#172554] truncate pr-2">
              {timerState.phase === 'idle'
                ? 'Ready to start'
                : timerState.phase === 'studying'
                  ? `Studying · ${timerState.subject}`
                  : timerState.phase === 'break'
                    ? 'On Break'
                    : `Paused · ${timerState.subject}`}
            </span>
            <span className="shrink-0">Timestamp accurate</span>
          </div>

          <div className="my-7 text-center">
            <div className="font-mono text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-[#172554]">
              {timerState.phase === 'break' ? formatDuration(elapsedBreakSec) : formatDuration(elapsedStudySec)}
            </div>
            <div className="mt-2 text-xs text-[#788195]">
              {timerState.phase === 'break'
                ? `Study time paused at ${formatDuration(elapsedStudySec)}`
                : elapsedBreakSec > 0
                  ? `Break time: ${formatDuration(elapsedBreakSec)}`
                  : timerState.chapterName
                    ? `Chapter: ${timerState.chapterName}`
                    : timerState.taskTitle
                      ? `Task: ${timerState.taskTitle}`
                      : 'Continues accurately if screen locks or app closes'}
            </div>
          </div>

          {/* Subject & Chapter Selection when idle */}
          {timerState.phase === 'idle' && (
            <div className="w-full max-w-sm mb-6 space-y-3">
              {resolvedSubjects.length === 0 ? (
                <div className="rounded-xl bg-white/80 border border-slate-200 px-3.5 py-3 text-xs text-[#788195] flex items-center justify-between gap-2">
                  <span>Using General Study. Select exams for subject auto-load.</span>
                  {onNavigate && (
                    <button
                      onClick={() => onNavigate('exams')}
                      className="text-[#1D4ED8] font-semibold whitespace-nowrap"
                    >
                      Select Exams
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="timer-subject" className="block text-xs font-medium text-[#788195] mb-1">
                      Subject
                    </label>
                    <select
                      id="timer-subject"
                      value={selectedSubjectKey}
                      onChange={(e) => {
                        setSelectedSubjectKey(e.target.value);
                        setSelectedChapterId('');
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#172033] focus:outline-none focus:border-[#356AE6]"
                    >
                      {resolvedSubjects.map((subj) => (
                        <option key={subj.key} value={subj.key}>
                          {formatSubjectLabel(subj, displayMode)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {chapterOptions.length > 0 && (
                    <div>
                      <label htmlFor="timer-chapter" className="block text-xs font-medium text-[#788195] mb-1">
                        Chapter (optional)
                      </label>
                      <select
                        id="timer-chapter"
                        value={selectedChapterId}
                        onChange={(e) => setSelectedChapterId(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-[#172033] focus:outline-none focus:border-[#356AE6]"
                      >
                        <option value="">All / General</option>
                        {chapterOptions.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {timerState.phase === 'idle' && (
              <button
                onClick={() => void handleStart()}
                className={`min-h-[48px] px-8 rounded-2xl text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors ${accentBg}`}
              >
                <Play className="w-4 h-4" />
                Start Studying
              </button>
            )}

            {timerState.phase === 'studying' && (
              <>
                <button
                  onClick={() => void pauseTimer()}
                  className="min-h-[46px] px-5 rounded-xl bg-white border border-slate-200 text-[#172554] text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50"
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </button>
                <button
                  onClick={() => void startBreak()}
                  className="min-h-[46px] px-5 rounded-xl bg-white border border-slate-200 text-[#172554] text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50"
                >
                  <Coffee className="w-4 h-4" />
                  Break
                </button>
                <button
                  disabled={busy}
                  onClick={() => void handleStopSave()}
                  className="min-h-[46px] px-5 rounded-xl bg-[#172554] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#1e316e] disabled:opacity-60"
                >
                  <Square className="w-4 h-4" />
                  Stop &amp; Save
                </button>
              </>
            )}

            {timerState.phase === 'paused' && (
              <>
                <button
                  onClick={() => void resumeTimer()}
                  className={`min-h-[46px] px-6 rounded-xl text-white text-sm font-medium inline-flex items-center gap-2 ${accentBg}`}
                >
                  <Play className="w-4 h-4" />
                  Resume
                </button>
                <button
                  onClick={() => void startBreak()}
                  className="min-h-[46px] px-5 rounded-xl bg-white border border-slate-200 text-[#172554] text-sm font-medium inline-flex items-center gap-2"
                >
                  <Coffee className="w-4 h-4" />
                  Break
                </button>
                <button
                  disabled={busy}
                  onClick={() => void handleStopSave()}
                  className="min-h-[46px] px-5 rounded-xl bg-[#172554] text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Square className="w-4 h-4" />
                  Stop &amp; Save
                </button>
                <button
                  onClick={() => void discardTimer()}
                  className="min-h-[42px] px-3 text-xs font-medium text-[#788195] hover:text-red-600"
                >
                  Discard
                </button>
              </>
            )}

            {timerState.phase === 'break' && (
              <>
                <button
                  onClick={() => void endBreak()}
                  className={`min-h-[46px] px-6 rounded-xl text-white text-sm font-medium inline-flex items-center gap-2 ${accentBg}`}
                >
                  <Play className="w-4 h-4" />
                  End Break &amp; Resume
                </button>
                <button
                  disabled={busy}
                  onClick={() => void handleStopSave()}
                  className="min-h-[46px] px-5 rounded-xl bg-[#172554] text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Square className="w-4 h-4" />
                  Stop &amp; Save
                </button>
              </>
            )}
          </div>

          {note && <p className="mt-4 text-xs text-emerald-700 font-medium">{note}</p>}
        </div>

        {/* Summary Stats */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 content-start">
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-xs text-[#788195]">Today</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
              {formatHoursMinutes(stats.todaySec)}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-xs text-[#788195]">This Week</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
              {formatHoursMinutes(stats.weekSec)}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-xs text-[#788195]">This Month</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
              {formatHoursMinutes(stats.monthSec)}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-xs text-[#788195]">Break (Month)</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
              {formatHoursMinutes(stats.breakSec)}
            </div>
          </div>
          <div className="col-span-2 rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between">
            <span className="text-xs text-[#788195]">Total Study Sessions</span>
            <span className="font-mono text-lg font-bold tabular-nums text-[#172554]">{stats.sessionsCount}</span>
          </div>
        </div>
      </div>

      {/* Subject-wise Study Time (Daily / Weekly / Monthly) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172554]">Subject-wise Study Time</h2>
            <p className="text-xs text-[#788195] mt-0.5 tabular-nums">
              Study {formatHoursMinutes(stats.periodStudySec)} · Break {formatHoursMinutes(stats.periodBreakSec)}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setReportPeriod(p)}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-semibold capitalize ${
                  reportPeriod === p ? 'bg-[#172554] text-white' : 'text-[#788195]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {stats.subjectRows.length === 0 ? (
          <p className="text-xs text-[#788195] py-4">No study time recorded in this {reportPeriod} period.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {stats.subjectRows.map(([subj, secs]) => (
              <div key={subj} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#172033]">{subj}</span>
                <span className="font-mono tabular-nums font-medium text-[#172554]">
                  {formatHoursMinutes(secs)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Session History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <h2 className="font-display text-sm font-semibold text-[#172554] mb-3">Recent Study Sessions</h2>
        {mySessions.length === 0 ? (
          <p className="text-xs text-[#788195] py-4">No study sessions recorded yet. Start the timer to log your first session.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {mySessions.slice(0, 25).map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#172033] truncate">
                    {s.subject}
                    {s.chapterName ? ` · ${s.chapterName}` : ''}
                    {s.taskTitle ? ` — ${s.taskTitle}` : ''}
                  </div>
                  <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                    {formatReadableDate(s.date)} · {formatTimestampTime(s.startTimeMs)} – {formatTimestampTime(s.endTimeMs)}
                    {s.breakDurationSeconds > 0 ? ` · Break ${formatHoursMinutes(s.breakDurationSeconds)}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#172554]">
                    {formatHoursMinutes(s.durationSeconds)}
                  </span>
                  <button
                    onClick={() => void deleteStudySession(profile.uid, s.id)}
                    aria-label="Delete session"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
