import React, { useMemo, useState } from 'react';
import { Check, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { addWeeklyChallenge, deleteWeeklyChallenge, toggleWeeklyChallenge } from '../firebase/firestoreService';
import { AppRoute } from '../types/models';
import { formatHoursMinutes, getLocalDateKey, getWeekStartKey } from '../utils/date';
import { AvatarBadge } from './AvatarBadge';
import { ProgressRing } from './ProgressRing';

export function TogetherView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const {
    profile,
    partnerProfile,
    myTodaySeconds,
    partnerTodaySeconds,
    myStreakDays,
    mySessions,
    partnerSessions,
    myTodos,
    partnerTodos,
    myMocks,
    partnerMocks,
    challenges,
    pairId,
  } = useStudy();

  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeHours, setChallengeHours] = useState('30');
  const [busy, setBusy] = useState(false);

  const weekStart = getWeekStartKey();
  const todayKey = getLocalDateKey();

  const myWeekSec = useMemo(
    () => mySessions.filter((s) => s.date >= weekStart).reduce((a, s) => a + s.durationSeconds, 0),
    [mySessions, weekStart]
  );
  const partnerWeekSec = useMemo(
    () => partnerSessions.filter((s) => s.date >= weekStart).reduce((a, s) => a + s.durationSeconds, 0),
    [partnerSessions, weekStart]
  );

  const myDoneToday = myTodos.filter((t) => t.date === todayKey && t.completed).length;
  const partnerDoneToday = partnerTodos.filter((t) => t.date === todayKey && t.completed).length;

  if (!profile) return null;

  const myTargetPct = Math.min(100, Math.round((myTodaySeconds / Math.max(1, profile.dailyTargetMinutes * 60)) * 100));
  const partnerTargetPct = partnerProfile
    ? Math.min(100, Math.round((partnerTodaySeconds / Math.max(1, partnerProfile.dailyTargetMinutes * 60)) * 100))
    : 0;

  const handleAddChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairId || !challengeTitle.trim()) return;
    setBusy(true);
    try {
      await addWeeklyChallenge(pairId, profile.uid, challengeTitle.trim(), Number(challengeHours) || 20, weekStart);
      setChallengeTitle('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#172554]">Together We Study</h2>
          <p className="text-xs text-[#788195]">Gentle accountability and shared weekly consistency.</p>
        </div>
        <button
          onClick={() => onNavigate('chat')}
          className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-2"
        >
          <MessageCircle className="w-4 h-4" />
          Open Private Chat
        </button>
      </div>

      {/* Side-by-side comparison cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-3xl border p-5 ${profile.persona === 'amrisha' ? 'bg-[#FCEBF2] border-[#F5D0E0]' : 'bg-[#EAF1FF] border-[#D4E2FF]'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AvatarBadge name={profile.displayName} persona={profile.persona} photoURL={profile.photoURL} size="md" />
              <div>
                <div className="font-display font-bold text-[#172554]">{profile.displayName}</div>
                <div className="text-xs text-[#788195]">{myStreakDays} day streak</div>
              </div>
            </div>
            <ProgressRing
              percent={myTargetPct}
              size={58}
              color={profile.persona === 'amrisha' ? '#DB2777' : '#356AE6'}
              trackColor={profile.persona === 'amrisha' ? '#F7D2E2' : '#CFE0FF'}
            />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/80 p-2.5">
              <div className="text-[11px] text-[#788195]">Week</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{formatHoursMinutes(myWeekSec)}</div>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5">
              <div className="text-[11px] text-[#788195]">Tasks Done</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{myDoneToday}</div>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5">
              <div className="text-[11px] text-[#788195]">Mocks</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{myMocks.length}</div>
            </div>
          </div>
        </div>

        {partnerProfile ? (
          <div className={`rounded-3xl border p-5 ${partnerProfile.persona === 'amrisha' ? 'bg-[#FCEBF2] border-[#F5D0E0]' : 'bg-[#EAF1FF] border-[#D4E2FF]'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AvatarBadge name={partnerProfile.displayName} persona={partnerProfile.persona} photoURL={partnerProfile.photoURL} size="md" />
                <div>
                  <div className="font-display font-bold text-[#172554]">{partnerProfile.displayName}</div>
                  <div className="text-xs text-[#788195]">
                    {partnerProfile.liveStatus.isStudying
                      ? `Studying ${partnerProfile.liveStatus.subject}`
                      : `${partnerProfile.streakDays} day streak`}
                  </div>
                </div>
              </div>
              <ProgressRing
                percent={partnerTargetPct}
                size={58}
                color={partnerProfile.persona === 'amrisha' ? '#DB2777' : '#356AE6'}
                trackColor={partnerProfile.persona === 'amrisha' ? '#F7D2E2' : '#CFE0FF'}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/80 p-2.5">
                <div className="text-[11px] text-[#788195]">Week</div>
                <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{formatHoursMinutes(partnerWeekSec)}</div>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <div className="text-[11px] text-[#788195]">Tasks Done</div>
                <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{partnerDoneToday}</div>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <div className="text-[11px] text-[#788195]">Mocks</div>
                <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">{partnerMocks.length}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-6 flex flex-col items-center justify-center text-center">
            <div className="font-display text-sm font-semibold text-[#172554]">Connect your Study Partner</div>
            <p className="text-xs text-[#788195] mt-1 max-w-xs">
              Send an invitation code from Settings to unlock shared weekly hours, challenges, and private chat.
            </p>
            <button onClick={() => onNavigate('settings')} className="mt-4 px-4 min-h-[40px] rounded-xl bg-[#172554] text-white text-xs font-medium">
              Connect Partner
            </button>
          </div>
        )}
      </div>

      {/* Combined Weekly Total */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center justify-between">
        <div>
          <div className="text-xs text-[#788195]">Combined Study Time This Week</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
            {formatHoursMinutes(myWeekSec + partnerWeekSec)}
          </div>
        </div>
        <div className="text-xs text-[#788195] text-right">
          Week of {weekStart}
        </div>
      </div>

      {/* Optional Weekly Challenges */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h3 className="font-display text-sm font-semibold text-[#172554]">Optional Weekly Study Challenges</h3>
        {!pairId ? (
          <p className="text-xs text-[#788195]">Available once both accounts are connected.</p>
        ) : (
          <>
            <form onSubmit={handleAddChallenge} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={challengeTitle}
                onChange={(e) => setChallengeTitle(e.target.value)}
                placeholder="e.g. Revise Polity articles together"
                className="sm:col-span-7 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                required
              />
              <input
                type="number"
                min={1}
                max={200}
                value={challengeHours}
                onChange={(e) => setChallengeHours(e.target.value)}
                placeholder="Hours"
                className="sm:col-span-2 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums"
              />
              <button type="submit" disabled={busy} className="sm:col-span-3 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                Add Goal
              </button>
            </form>

            {challenges.length === 0 ? (
              <p className="text-xs text-[#788195]">No weekly challenges set yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {challenges.map((ch) => (
                  <div key={ch.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => void toggleWeeklyChallenge(pairId, ch.id, !ch.completed)}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center ${ch.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'}`}
                      >
                        {ch.completed && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div>
                        <div className={`text-sm font-medium ${ch.completed ? 'line-through text-[#788195]' : 'text-[#172033]'}`}>{ch.title}</div>
                        <div className="text-xs text-[#788195] tabular-nums">Target: {ch.targetHours}h · Week of {ch.weekStart}</div>
                      </div>
                    </div>
                    {ch.createdBy === profile.uid && (
                      <button onClick={() => void deleteWeeklyChallenge(pairId, ch.id)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
