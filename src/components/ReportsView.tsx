import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import { SubjectDisplayMode, formatSubjectLabel } from '../data/examCatalog';
import { formatHoursMinutes, getLocalDateKey, getMonthKey, getWeekStartKey, shiftDateKey } from '../utils/date';
import { exportAllRecordsCsv, exportPrintableReport } from '../utils/export';

export function ReportsView() {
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
    resolvedSubjects,
    mySyllabusProgress,
  } = useStudy();

  const [ownerTab, setOwnerTab] = useState<'me' | 'partner'>('me');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const isPartner = ownerTab === 'partner';
  const activeProfile = isPartner ? partnerProfile : profile;
  const sessions = isPartner ? partnerSessions : mySessions;
  const todos = isPartner ? partnerTodos : myTodos;
  const mocks = isPartner ? partnerMocks : myMocks;
  const revisions = isPartner ? partnerRevisions : myRevisions;
  const attendance = isPartner ? partnerAttendance : myAttendance;
  const displayMode: SubjectDisplayMode = profile?.subjectDisplayMode || profile?.studyLanguage || 'English';

  const todayKey = getLocalDateKey();
  const weekStart = getWeekStartKey();
  const monthKey = getMonthKey();

  const prevMonthDate = new Date();
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonthKey = getMonthKey(prevMonthDate);

  const report = useMemo(() => {
    const filteredSessions = sessions.filter((s) => {
      if (period === 'daily') return s.date === todayKey;
      if (period === 'weekly') return s.date >= weekStart;
      return s.date.startsWith(monthKey);
    });
    const filteredTodos = todos.filter((t) => {
      if (period === 'daily') return t.date === todayKey;
      if (period === 'weekly') return t.date >= weekStart;
      return t.date.startsWith(monthKey);
    });
    const filteredMocks = mocks.filter((m) => {
      if (period === 'daily') return m.testDate === todayKey;
      if (period === 'weekly') return m.testDate >= weekStart;
      return m.testDate.startsWith(monthKey);
    });
    const filteredRevs = revisions.filter((r) => {
      if (period === 'daily') return r.revisionDate === todayKey;
      if (period === 'weekly') return r.revisionDate >= weekStart;
      return r.revisionDate.startsWith(monthKey);
    });

    const totalSec = filteredSessions.reduce((a, s) => a + s.durationSeconds, 0);
    const totalBreakSec = filteredSessions.reduce((a, s) => a + s.breakDurationSeconds, 0);
    const prevMonthSec = sessions
      .filter((s) => s.date.startsWith(prevMonthKey))
      .reduce((a, s) => a + s.durationSeconds, 0);

    const completedTasks = filteredTodos.filter((t) => t.completed).length;
    const pendingTasks = filteredTodos.length - completedTasks;
    const avgMockScore =
      filteredMocks.length > 0
        ? Math.round((filteredMocks.reduce((a, m) => a + m.obtainedMarks, 0) / filteredMocks.length) * 10) / 10
        : 0;
    const avgAccuracy =
      filteredMocks.length > 0
        ? Math.round((filteredMocks.reduce((a, m) => a + m.accuracyPercent, 0) / filteredMocks.length) * 10) / 10
        : 0;

    const subjectMap = new Map<string, number>();
    filteredSessions.forEach((s) => {
      const matched = !isPartner && s.subjectKey ? resolvedSubjects.find((r) => r.key === s.subjectKey) : undefined;
      const label = matched ? formatSubjectLabel(matched, displayMode) : s.subject;
      subjectMap.set(label, (subjectMap.get(label) || 0) + s.durationSeconds);
    });
    const subjectRows = Array.from(subjectMap.entries())
      .map(([subject, durationSec]) => ({ subject, durationSec, hours: Math.round((durationSec / 3600) * 100) / 100 }))
      .sort((a, b) => b.durationSec - a.durationSec);

    const last7Days = Array.from({ length: 7 }).map((_, idx) => {
      const date = shiftDateKey(todayKey, idx - 6);
      const sec = sessions.filter((s) => s.date === date).reduce((a, s) => a + s.durationSeconds, 0);
      return { day: date.slice(5), hours: Math.round((sec / 3600) * 100) / 100 };
    });

    const monthAttDays = attendance.filter((a) => a.date.startsWith(monthKey) && a.status === 'Present').length;
    const weakTopicsSet = new Set<string>();
    filteredMocks.forEach((m) => {
      if (m.weakTopics) m.weakTopics.split(',').forEach((t) => t.trim() && weakTopicsSet.add(t.trim()));
    });

    return {
      totalSec,
      totalBreakSec,
      prevMonthSec,
      completedTasks,
      pendingTasks,
      mocksCount: filteredMocks.length,
      avgMockScore,
      avgAccuracy,
      revisionsCount: filteredRevs.length,
      subjectRows,
      last7Days,
      monthAttDays,
      weakTopics: Array.from(weakTopicsSet),
      filteredMocks,
    };
  }, [sessions, todos, mocks, revisions, attendance, period, todayKey, weekStart, monthKey, prevMonthKey, isPartner, resolvedSubjects, displayMode]);

  const syllabusSummary = useMemo(() => {
    const hiddenSet = new Set(mySyllabusProgress.filter((d) => d.hidden).map((d) => d.id));
    let total = 0;
    let done = 0;
    resolvedSubjects.forEach((s) => {
      const tpl = s.chapters.filter((c) => !hiddenSet.has(c.id));
      const custom = mySyllabusProgress.filter((d) => d.subjectKey === s.key && d.isCustom && !d.hidden);
      total += tpl.length + custom.length;
      done += tpl.filter((c) => mySyllabusProgress.find((d) => d.id === c.id)?.completed).length;
      done += custom.filter((d) => d.completed).length;
    });
    return {
      total,
      done,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [resolvedSubjects, mySyllabusProgress]);

  const accentHex = activeProfile?.persona === 'amrisha' ? '#DB2777' : '#356AE6';

  if (!profile) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button onClick={() => setOwnerTab('me')} className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${ownerTab === 'me' ? 'bg-[#172554] text-white' : 'text-[#788195]'}`}>
            {profile.displayName}
          </button>
          <button onClick={() => setOwnerTab('partner')} className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${ownerTab === 'partner' ? 'bg-[#172554] text-white' : 'text-[#788195]'}`}>
            {partnerProfile ? partnerProfile.displayName : 'Partner'}
          </button>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 min-h-[36px] rounded-lg text-xs font-semibold capitalize ${period === p ? 'bg-[#172554] text-white' : 'text-[#788195]'}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {isPartner && !partnerProfile ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-[#788195]">
          Connect your study partner in Settings to compare reports.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-[#788195]">Study Time</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">{formatHoursMinutes(report.totalSec)}</div>
              {period === 'monthly' && (
                <div className="text-[11px] text-[#788195] mt-1">Prev month: {formatHoursMinutes(report.prevMonthSec)}</div>
              )}
              {period === 'weekly' && (
                <div className="text-[11px] text-[#788195] mt-1">Daily avg: {formatHoursMinutes(Math.round(report.totalSec / 7))}</div>
              )}
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-[#788195]">Tasks Completed</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">{report.completedTasks}</div>
              <div className="text-[11px] text-[#788195] mt-1">{report.pendingTasks} pending</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-[#788195]">Mock Tests</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">{report.mocksCount}</div>
              <div className="text-[11px] text-[#788195] mt-1">
                {report.mocksCount > 0 ? `Avg ${report.avgMockScore} · ${report.avgAccuracy}% acc` : 'No mocks in period'}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-[#788195]">
                {!isPartner && syllabusSummary.total > 0
                  ? 'Syllabus Done'
                  : period === 'daily'
                    ? 'Break Time'
                    : period === 'monthly'
                      ? 'Library Present'
                      : 'Revisions'}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#172554] mt-1">
                {!isPartner && syllabusSummary.total > 0
                  ? `${syllabusSummary.pct}%`
                  : period === 'daily'
                    ? formatHoursMinutes(report.totalBreakSec)
                    : period === 'monthly'
                      ? `${report.monthAttDays}d`
                      : report.revisionsCount}
              </div>
              <div className="text-[11px] text-[#788195] mt-1">
                {!isPartner && syllabusSummary.total > 0
                  ? `${syllabusSummary.done}/${syllabusSummary.total} chapters · Break ${formatHoursMinutes(report.totalBreakSec)}`
                  : `Break ${formatHoursMinutes(report.totalBreakSec)}`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 7-day study bar chart */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <h2 className="font-display text-sm font-semibold text-[#172554] mb-4">Last 7 Days Study Hours</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.last7Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#788195' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#788195' }} />
                    <Tooltip />
                    <Bar dataKey="hours" name="Hours" fill={accentHex} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Subject-wise breakdown */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <h2 className="font-display text-sm font-semibold text-[#172554] mb-4">Subject-wise Progress</h2>
              {report.subjectRows.length === 0 ? (
                <p className="text-xs text-[#788195] py-8 text-center">No study sessions logged for this period.</p>
              ) : (
                <div className="space-y-3">
                  {report.subjectRows.map((row) => {
                    const pct = report.totalSec > 0 ? Math.round((row.durationSec / report.totalSec) * 100) : 0;
                    return (
                      <div key={row.subject}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-[#172033]">{row.subject}</span>
                          <span className="font-mono tabular-nums text-[#788195]">{formatHoursMinutes(row.durationSec)} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F8F9FC] overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: accentHex }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {report.weakTopics.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-[#172554]">Weak topics noted</div>
                  <p className="text-xs text-[#788195] mt-1">{report.weakTopics.join(' · ')}</p>
                </div>
              )}
            </div>
          </div>

          {!isPartner && (
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() =>
                  exportPrintableReport(
                    profile,
                    `${period[0].toUpperCase() + period.slice(1)} Report`,
                    [
                      { label: 'Study Time', value: formatHoursMinutes(report.totalSec) },
                      { label: 'Tasks Completed', value: String(report.completedTasks) },
                      { label: 'Mock Accuracy', value: report.mocksCount > 0 ? `${report.avgAccuracy}%` : '—' },
                    ],
                    report.subjectRows,
                    report.filteredMocks
                  )
                }
                className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Export Report PDF
              </button>
              <button
                onClick={() => exportAllRecordsCsv(profile, mySessions, myTodos, myMocks, myRevisions, myAttendance, myFees)}
                className="px-4 min-h-[42px] rounded-xl border border-slate-200 bg-white text-[#172554] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Export CSV Backup
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
