import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Receipt,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { AppRoute, UserProfile } from '../types/models';
import { formatDuration, formatHoursMinutes, getLocalDateKey } from '../utils/date';
import { AvatarBadge } from './AvatarBadge';
import { ProgressRing } from './ProgressRing';

function describeLiveStatus(p: UserProfile | null, fallbackName: string): string {
  if (!p) return 'Not connected yet';
  if (p.liveStatus.isStudying) {
    return `${p.displayName} is studying ${p.liveStatus.subject || 'now'}`;
  }
  if (p.liveStatus.isOnBreak) {
    return `${p.displayName} is on a break`;
  }
  if (p.liveStatus.isPaused) {
    return `Paused · ${p.liveStatus.subject || 'Session'}`;
  }
  return p.isOnline ? 'Ready to study' : `Offline · ${fallbackName}`;
}

export function HomeView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const {
    profile,
    partnerProfile,
    myTodaySeconds,
    partnerTodaySeconds,
    myTodos,
    myMocks,
    myRevisions,
    myAttendance,
    myPdfs,
    myFees,
    resolvedSubjects,
    mySyllabusProgress,
    timerState,
    elapsedStudySec,
    incomingInvites,
  } = useStudy();

  if (!profile) return null;

  const today = getLocalDateKey();
  const isMeAbhishek = profile.persona === 'abhishek';
  const myTargetSec = Math.max(1, (profile.dailyTargetMinutes || 360) * 60);
  const myPct = Math.min(100, Math.round((myTodaySeconds / myTargetSec) * 100));

  const partnerTargetSec = Math.max(1, ((partnerProfile?.dailyTargetMinutes || 360) * 60));
  const partnerPct = partnerProfile ? Math.min(100, Math.round((partnerTodaySeconds / partnerTargetSec) * 100)) : 0;

  const abhishekProfile = isMeAbhishek ? profile : partnerProfile;
  const amrishaProfile = isMeAbhishek ? partnerProfile : profile;
  const abhishekIsMe = isMeAbhishek;

  const abhishekToday = abhishekIsMe ? myTodaySeconds : partnerTodaySeconds;
  const abhishekPct = abhishekIsMe ? myPct : partnerPct;
  const amrishaToday = !abhishekIsMe ? myTodaySeconds : partnerTodaySeconds;
  const amrishaPct = !abhishekIsMe ? myPct : partnerPct;

  const todayTodos = myTodos.filter((t) => t.date === today);
  const pendingTodayCount = todayTodos.filter((t) => !t.completed).length;
  const upcomingRevCount = myRevisions.filter((r) => !r.completed && r.nextRevisionDate <= today).length;
  const todayAtt = myAttendance.find((a) => a.date === today);
  const unpaidFees = myFees.filter((f) => f.status !== 'Paid').length;
  const pendingInvitesCount = incomingInvites.filter((i) => i.status === 'pending').length;
  const syllabusDoneCount = mySyllabusProgress.filter((c) => c.completed && !c.hidden).length;

  const features: {
    route: AppRoute;
    title: string;
    meta: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      route: 'timer',
      title: 'Study Timer',
      meta: timerState.phase === 'studying' ? `Live · ${formatDuration(elapsedStudySec)}` : 'Track sessions',
      icon: Clock,
    },
    {
      route: 'todos',
      title: 'Daily To-Do List',
      meta: todayTodos.length > 0 ? `${pendingTodayCount} pending today` : 'No tasks yet',
      icon: CheckSquare,
    },
    {
      route: 'mocks',
      title: 'Mock Test Tracker',
      meta: myMocks.length > 0 ? `${myMocks.length} recorded` : 'Manual tracker',
      icon: BookOpen,
    },
    {
      route: 'attendance',
      title: 'Library Attendance',
      meta: todayAtt ? `Today · ${todayAtt.status}` : 'Mark today',
      icon: CalendarCheck,
    },
    {
      route: 'pdfs',
      title: 'PDF Library',
      meta: myPdfs.length > 0 ? `${myPdfs.length} saved PDFs` : 'Subject folders',
      icon: FileText,
    },
    {
      route: 'revisions',
      title: 'Revision Tracker',
      meta: upcomingRevCount > 0 ? `${upcomingRevCount} due today` : `${myRevisions.length} topics`,
      icon: RefreshCw,
    },
    {
      route: 'fees',
      title: 'Library Fees',
      meta: unpaidFees > 0 ? `${unpaidFees} pending` : 'Private record',
      icon: Receipt,
    },
    {
      route: 'reports',
      title: 'Reports',
      meta: `${formatHoursMinutes(myTodaySeconds)} today`,
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live Partner Banner */}
      {partnerProfile?.liveStatus.isStudying && (
        <button
          onClick={() => onNavigate('dashboard-partner')}
          className="w-full text-left rounded-2xl bg-[#172554] text-white px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#1e316e] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge
              name={partnerProfile.displayName}
              persona={partnerProfile.persona}
              photoURL={partnerProfile.photoURL}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">
                {partnerProfile.displayName} is studying {partnerProfile.liveStatus.subject || 'now'}.
              </div>
              {partnerProfile.liveStatus.taskTitle && (
                <div className="text-xs text-slate-300 truncate">{partnerProfile.liveStatus.taskTitle}</div>
              )}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
        </button>
      )}

      {/* Pending Partner Invite Alert */}
      {pendingInvitesCount > 0 && (
        <button
          onClick={() => onNavigate('settings')}
          className="w-full text-left rounded-2xl bg-[#EAF1FF] border border-[#C6DAFF] px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <UserPlus className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span className="text-sm font-medium text-[#172554]">
              {pendingInvitesCount} pending study partner invitation{pendingInvitesCount > 1 ? 's' : ''}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#1D4ED8] whitespace-nowrap">Review</span>
        </button>
      )}

      {/* Two Separate Clickable Profile Cards: Abhishek (Blue) & Amrisha (Pink) */}
      <section aria-label="Study profiles">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-[#172554]">Study Partners</h2>
          <span className="text-xs text-[#788195]">Tap a profile to open dashboard</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* ABHISHEK – Soft Blue Theme */}
          <button
            onClick={() => {
              if (abhishekIsMe) {
                onNavigate('dashboard-me');
              } else if (abhishekProfile) {
                onNavigate('dashboard-partner');
              } else {
                onNavigate('settings');
              }
            }}
            className="text-left rounded-2xl bg-[#EAF1FF] border border-[#D4E2FF] p-5 hover:border-[#356AE6]/60 transition-colors min-h-[136px] flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarBadge
                  name={abhishekProfile?.displayName || 'Abhishek'}
                  persona="abhishek"
                  photoURL={abhishekProfile?.photoURL}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-[#172554] truncate">
                    {abhishekProfile?.displayName || 'Abhishek'}
                  </div>
                  <div className="text-xs text-[#1D4ED8] mt-0.5 truncate">
                    {abhishekIsMe ? 'Your dashboard' : abhishekProfile ? 'Partner · View only' : 'Invite to connect'}
                  </div>
                </div>
              </div>
              <ProgressRing
                percent={abhishekPct}
                size={52}
                strokeWidth={5}
                color="#356AE6"
                trackColor="#CFE0FF"
              />
            </div>

            <div className="mt-4 pt-3 border-t border-[#D4E2FF] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#172554]/80 truncate">
                {describeLiveStatus(abhishekProfile, 'Abhishek')}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#172554] whitespace-nowrap">
                {formatHoursMinutes(abhishekToday)} today
              </span>
            </div>
          </button>

          {/* AMRISHA – Soft Pink Theme */}
          <button
            onClick={() => {
              if (!abhishekIsMe) {
                onNavigate('dashboard-me');
              } else if (amrishaProfile) {
                onNavigate('dashboard-partner');
              } else {
                onNavigate('settings');
              }
            }}
            className="text-left rounded-2xl bg-[#FCEBF2] border border-[#F5D0E0] p-5 hover:border-[#DB2777]/60 transition-colors min-h-[136px] flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarBadge
                  name={amrishaProfile?.displayName || 'Amrisha'}
                  persona="amrisha"
                  photoURL={amrishaProfile?.photoURL}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-[#172554] truncate">
                    {amrishaProfile?.displayName || 'Amrisha'}
                  </div>
                  <div className="text-xs text-[#BE185D] mt-0.5 truncate">
                    {!abhishekIsMe ? 'Your dashboard' : amrishaProfile ? 'Partner · View only' : 'Invite to connect'}
                  </div>
                </div>
              </div>
              <ProgressRing
                percent={amrishaPct}
                size={52}
                strokeWidth={5}
                color="#DB2777"
                trackColor="#F7D2E2"
              />
            </div>

            <div className="mt-4 pt-3 border-t border-[#F5D0E0] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#172554]/80 truncate">
                {describeLiveStatus(amrishaProfile, 'Amrisha')}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#172554] whitespace-nowrap">
                {formatHoursMinutes(amrishaToday)} today
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Active Timer Strip (only when running or paused) */}
      {timerState.phase !== 'idle' && (
        <button
          onClick={() => onNavigate('timer')}
          className="w-full rounded-2xl bg-white border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EAF1FF] flex items-center justify-center text-[#356AE6] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-sm font-semibold text-[#172554] truncate">
                {timerState.phase === 'break' ? 'Break in progress' : timerState.subject}
              </div>
              <div className="text-xs text-[#788195]">
                {timerState.phase === 'paused' ? 'Timer paused' : 'Tap to return to active timer'}
              </div>
            </div>
          </div>
          <span className="font-mono text-base font-semibold tabular-nums text-[#356AE6] whitespace-nowrap">
            {formatDuration(elapsedStudySec)}
          </span>
        </button>
      )}

      {/* 8 Compact, Organized Main Feature Cards */}
      <section aria-label="Study tools">
        <h2 className="font-display text-base font-semibold text-[#172554] mb-3">Workspace</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.route}
                onClick={() => onNavigate(feat.route)}
                className="text-left rounded-2xl bg-white border border-slate-200/80 p-4 hover:border-[#356AE6]/50 hover:shadow-xs transition-all min-h-[104px] flex flex-col justify-between"
              >
                <div className="w-9 h-9 rounded-xl bg-[#F8F9FC] flex items-center justify-center text-[#172554]">
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <div className="mt-3">
                  <div className="font-display text-sm font-semibold text-[#172033] truncate">{feat.title}</div>
                  <div className="text-xs text-[#788195] mt-0.5 truncate tabular-nums">{feat.meta}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
      {/* Exam & Syllabus Quick Strip */}
      <button
        onClick={() => onNavigate(resolvedSubjects.length > 0 ? 'syllabus' : 'exams')}
        className="w-full rounded-2xl bg-white border border-slate-200/80 px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[#356AE6]/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Layers className="w-[18px] h-[18px]" />
          </div>
          <div className="text-left min-w-0">
            <div className="text-sm font-semibold text-[#172033] truncate">
              {resolvedSubjects.length > 0 ? 'Exam Syllabus Tracker' : 'Select Target Exams'}
            </div>
            <div className="text-xs text-[#788195] truncate">
              {resolvedSubjects.length > 0
                ? `${profile.selectedExams.length} exam${profile.selectedExams.length > 1 ? 's' : ''} · ${resolvedSubjects.length} subjects · ${syllabusDoneCount} chapters done`
                : 'SSC, Banking, Railway & Teaching auto-subjects'}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#788195] shrink-0" />
      </button>
    </div>
  );
}
