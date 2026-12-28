import React, { useMemo } from 'react';
import { Eye, Lock } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AppRoute } from '../types/models';
import { formatHoursMinutes, getLocalDateKey, getMonthKey } from '../utils/date';
import { AvatarBadge } from './AvatarBadge';
import { ProgressRing } from './ProgressRing';

export function PersonalDashboard({
  mode,
  onSwitch,
  onNavigate,
}: {
  mode: 'me' | 'partner';
  onSwitch: (mode: 'me' | 'partner') => void;
  onNavigate: (route: AppRoute) => void;
}) {
  const {
    profile,
    partnerProfile,
    mySessions,
    partnerSessions,
    myTodos,
    partnerTodos,
    myMocks,
    partnerMocks,
    myRevisions,
    partnerRevisions,
    myAttendance,
    partnerAttendance,
    myFees,
    partnerFees,
  } = useStudy();

  const isPartner = mode === 'partner';
  const activeProfile = isPartner ? partnerProfile : profile;
  const sessions = isPartner ? partnerSessions : mySessions;
  const todos = isPartner ? partnerTodos : myTodos;
  const mocks = isPartner ? partnerMocks : myMocks;
  const revisions = isPartner ? partnerRevisions : myRevisions;
  const attendance = isPartner ? partnerAttendance : myAttendance;
  const fees = isPartner ? partnerFees : myFees;

  const today = getLocalDateKey();
  const monthKey = getMonthKey();

  const todaySeconds = useMemo(
    () => sessions.filter((s) => s.date === today).reduce((sum, s) => sum + s.durationSeconds, 0),
    [sessions, today]
  );

  const subjectTotals = useMemo(() => {
    const map = new Map<string, number>();
    sessions
      .filter((s) => s.date === today)
      .forEach((s) => map.set(s.subject, (map.get(s.subject) || 0) + s.durationSeconds));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [sessions, today]);

  if (!profile) return null;

  if (isPartner && !partnerProfile) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center">
        <h2 className="font-display text-lg font-bold text-[#172554]">No partner connected yet</h2>
        <p className="mt-2 text-sm text-[#788195] max-w-sm mx-auto">
          Share your Study Partner code from Settings or accept an invitation to view your partner&apos;s dashboard.
        </p>
        <button
          onClick={() => onNavigate('settings')}
          className="mt-5 px-5 min-h-[44px] rounded-xl bg-[#172554] text-white text-sm font-medium"
        >
          Open Partner Connection
        </button>
      </div>
    );
  }

  if (!activeProfile) return null;

  const isPink = activeProfile.persona === 'amrisha';
  const themeBg = isPink ? 'bg-[#FCEBF2] border-[#F5D0E0]' : 'bg-[#EAF1FF] border-[#D4E2FF]';
  const accentHex = isPink ? '#DB2777' : '#356AE6';
  const trackHex = isPink ? '#F7D2E2' : '#CFE0FF';
  const accentText = isPink ? 'text-[#BE185D]' : 'text-[#1D4ED8]';

  const targetSec = Math.max(1, (activeProfile.dailyTargetMinutes || 360) * 60);
  const targetPct = Math.min(100, Math.round((todaySeconds / targetSec) * 100));

  const todayTodos = todos.filter((t) => t.date === today);
  const completedTasks = todayTodos.filter((t) => t.completed).length;
  const pendingTasks = todayTodos.length - completedTasks;

  const avgMockPct =
    mocks.length > 0
      ? Math.round(
          mocks.reduce((sum, m) => sum + (m.totalMarks > 0 ? (m.obtainedMarks / m.totalMarks) * 100 : 0), 0) /
            mocks.length
        )
      : 0;
  const avgAccuracy =
    mocks.length > 0 ? Math.round(mocks.reduce((sum, m) => sum + m.accuracyPercent, 0) / mocks.length) : 0;

  const revCompleted = revisions.filter((r) => r.completed).length;
  const monthAtt = attendance.filter((a) => a.date.startsWith(monthKey));
  const presentDays = monthAtt.filter((a) => a.status === 'Present').length;
  const currentFee = fees.find((f) => f.monthKey === monthKey);
  const financialsHidden = isPartner && !activeProfile.shareFinancials;

  return (
    <div className="space-y-6">
      {/* Easy Profile Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button
            onClick={() => onSwitch('me')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              !isPartner ? 'bg-[#172554] text-white' : 'text-[#788195] hover:text-[#172033]'
            }`}
          >
            {profile.displayName} (You)
          </button>
          <button
            onClick={() => onSwitch('partner')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isPartner ? 'bg-[#172554] text-white' : 'text-[#788195] hover:text-[#172033]'
            }`}
          >
            {partnerProfile ? `${partnerProfile.displayName} (Partner)` : 'Partner'}
          </button>
        </div>

        {isPartner && (
          <div className="inline-flex items-center gap-1.5 text-xs text-[#788195]">
            <Eye className="w-3.5 h-3.5" />
            <span>View only · Editing disabled</span>
          </div>
        )}
      </div>

      {/* Hero Header Card */}
      <div className={`rounded-3xl border p-6 ${themeBg}`}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarBadge
              name={activeProfile.displayName}
              persona={activeProfile.persona}
              photoURL={activeProfile.photoURL}
              size="lg"
            />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-[#172554] truncate">
                {activeProfile.displayName}
              </h1>
              <div className={`text-xs font-medium mt-0.5 ${accentText}`}>
                {activeProfile.liveStatus.isStudying
                  ? `Studying ${activeProfile.liveStatus.subject}`
                  : activeProfile.studyLanguage + ' medium'}
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>Target {Math.round((activeProfile.dailyTargetMinutes / 60) * 10) / 10}h/day</span>
              </div>
              {activeProfile.selectedExams.length > 0 && (
                <div className="text-xs text-[#172554]/70 mt-1 truncate">
                  {activeProfile.selectedExams.join(' · ')}
                </div>
              )}
            </div>
          </div>

          <ProgressRing
            percent={targetPct}
            size={76}
            strokeWidth={7}
            color={accentHex}
            trackColor={trackHex}
          />
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/85 p-3.5">
            <div className="text-xs text-[#788195]">Today&apos;s Study</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#172554] mt-1">
              {formatHoursMinutes(todaySeconds)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 p-3.5">
            <div className="text-xs text-[#788195]">Completed Tasks</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#172554] mt-1">
              {completedTasks} / {todayTodos.length}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 p-3.5">
            <div className="text-xs text-[#788195]">Mock Avg</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#172554] mt-1">
              {mocks.length > 0 ? `${avgMockPct}%` : '—'}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 p-3.5">
            <div className="text-xs text-[#788195]">Library Days</div>
            <div className="font-mono text-lg font-bold tabular-nums text-[#172554] mt-1">
              {presentDays}
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Subject-wise today */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <h2 className="font-display text-sm font-semibold text-[#172554]">Subject-wise Time Today</h2>
          {subjectTotals.length === 0 ? (
            <p className="mt-4 text-xs text-[#788195]">No study sessions logged today.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {subjectTotals.map(([subj, secs]) => {
                const pct = todaySeconds > 0 ? Math.round((secs / todaySeconds) * 100) : 0;
                return (
                  <div key={subj}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-[#172033]">{subj}</span>
                      <span className="font-mono tabular-nums text-[#788195]">
                        {formatHoursMinutes(secs)} · {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F8F9FC] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: accentHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary Metrics */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 divide-y divide-slate-100">
          <div className="pb-3 flex items-center justify-between text-sm">
            <span className="text-[#788195]">Pending tasks today</span>
            <span className="font-mono font-semibold tabular-nums text-[#172033]">{pendingTasks}</span>
          </div>
          <div className="py-3 flex items-center justify-between text-sm">
            <span className="text-[#788195]">Mock test accuracy</span>
            <span className="font-mono font-semibold tabular-nums text-[#172033]">
              {isPartner && !activeProfile.shareMockTests ? 'Private' : mocks.length > 0 ? `${avgAccuracy}%` : '—'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between text-sm">
            <span className="text-[#788195]">Revisions completed</span>
            <span className="font-mono font-semibold tabular-nums text-[#172033]">
              {isPartner && !activeProfile.shareRevisions ? 'Private' : `${revCompleted} / ${revisions.length}`}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between text-sm">
            <span className="text-[#788195]">Library attendance ({monthKey})</span>
            <span className="font-mono font-semibold tabular-nums text-[#172033]">
              {isPartner && !activeProfile.shareAttendance ? 'Private' : `${presentDays} present`}
            </span>
          </div>
          <div className="pt-3 flex items-center justify-between text-sm">
            <span className="text-[#788195]">Library fee status ({monthKey})</span>
            {financialsHidden ? (
              <span className="inline-flex items-center gap-1 text-xs text-[#788195]">
                <Lock className="w-3.5 h-3.5" /> Private
              </span>
            ) : (
              <span className="font-medium text-[#172033]">
                {currentFee ? currentFee.status : 'Not logged'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions when viewing own dashboard */}
      {!isPartner && (
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('timer')}
            className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium hover:bg-[#1e316e]"
          >
            Open Study Timer
          </button>
          <button
            onClick={() => onNavigate('todos')}
            className="px-4 min-h-[42px] rounded-xl border border-slate-200 bg-white text-[#172554] text-xs font-medium hover:bg-slate-50"
          >
            Manage To-Do List
          </button>
          <button
            onClick={() => onNavigate('mocks')}
            className="px-4 min-h-[42px] rounded-xl border border-slate-200 bg-white text-[#172554] text-xs font-medium hover:bg-slate-50"
          >
            Add Mock Test
          </button>
          <button
            onClick={() => onNavigate('exams')}
            className="px-4 min-h-[42px] rounded-xl border border-slate-200 bg-white text-[#172554] text-xs font-medium hover:bg-slate-50"
          >
            Exam Targets
          </button>
        </div>
      )}
    </div>
  );
}
