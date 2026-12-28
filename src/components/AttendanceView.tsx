import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { deleteAttendance, saveAttendance } from '../firebase/firestoreService';
import { AttendanceRecord } from '../types/models';
import { calculateHoursBetween, formatMonthLabel, getLocalDateKey, getMonthKey } from '../utils/date';

export function AttendanceView() {
  const { profile, partnerProfile, myAttendance, partnerAttendance } = useStudy();
  const [ownerTab, setOwnerTab] = useState<'me' | 'partner'>('me');
  const [monthKey, setMonthKey] = useState(getMonthKey());
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey());

  const [status, setStatus] = useState<'Present' | 'Absent' | 'Partial'>('Present');
  const [entryTime, setEntryTime] = useState('08:00');
  const [exitTime, setExitTime] = useState('16:00');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!profile) return null;
  const isViewingPartner = ownerTab === 'partner';
  const records = isViewingPartner ? partnerAttendance : myAttendance;
  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    records.forEach((r) => map.set(r.date, r));
    return map;
  }, [records]);

  const [year, month] = monthKey.split('-').map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startWeekday = firstDay.getDay();

  const monthRecords = records.filter((r) => r.date.startsWith(monthKey));
  const presentDays = monthRecords.filter((r) => r.status === 'Present').length;
  const absentDays = monthRecords.filter((r) => r.status === 'Absent').length;
  const partialDays = monthRecords.filter((r) => r.status === 'Partial').length;
  const totalHours = Math.round(monthRecords.reduce((s, r) => s + r.hours, 0) * 100) / 100;

  const shiftMonth = (delta: number) => {
    const dt = new Date(year, month - 1 + delta, 1);
    setMonthKey(getMonthKey(dt));
  };

  const selectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    const existing = recordMap.get(dateKey);
    if (existing) {
      setStatus(existing.status);
      setEntryTime(existing.entryTime || '08:00');
      setExitTime(existing.exitTime || '16:00');
      setReason(existing.reason || '');
    } else {
      setStatus('Present');
      setEntryTime('08:00');
      setExitTime('16:00');
      setReason('');
    }
  };

  const computedHours = status === 'Absent' ? 0 : calculateHoursBetween(entryTime, exitTime);
  const existingSelected = recordMap.get(selectedDate);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewingPartner) return;
    setBusy(true);
    try {
      await saveAttendance(
        profile.uid,
        {
          date: selectedDate,
          status,
          entryTime: status === 'Absent' ? '' : entryTime,
          exitTime: status === 'Absent' ? '' : exitTime,
          hours: computedHours,
          reason: reason.trim(),
        },
        !!myAttendance.find((r) => r.date === selectedDate)
      );
    } finally {
      setBusy(false);
    }
  };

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

        <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2 min-h-[40px]">
          <button onClick={() => shiftMonth(-1)} className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-slate-100" aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-[#172554] min-w-[116px] text-center">{formatMonthLabel(monthKey)}</span>
          <button onClick={() => shiftMonth(1)} className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-slate-100" aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Present</div>
          <div className="font-mono text-xl font-bold tabular-nums text-emerald-700 mt-1">{presentDays} days</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Absent</div>
          <div className="font-mono text-xl font-bold tabular-nums text-rose-700 mt-1">{absentDays} days</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Partial</div>
          <div className="font-mono text-xl font-bold tabular-nums text-amber-700 mt-1">{partialDays} days</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Monthly Hours</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">{totalHours}h</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Calendar */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5">
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#788195] mb-3">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startWeekday }).map((_, i) => (
              <div key={`empty_${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = `${monthKey}-${String(dayNum).padStart(2, '0')}`;
              const rec = recordMap.get(dateKey);
              const isSelected = dateKey === selectedDate;

              let colorClass = 'bg-[#F8F9FC] text-[#172033] border-slate-100';
              if (rec?.status === 'Present') colorClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
              if (rec?.status === 'Absent') colorClass = 'bg-rose-50 text-rose-800 border-rose-200';
              if (rec?.status === 'Partial') colorClass = 'bg-amber-50 text-amber-800 border-amber-200';

              return (
                <button
                  key={dateKey}
                  onClick={() => selectDate(dateKey)}
                  className={`min-h-[48px] rounded-xl border flex flex-col items-center justify-center transition-all tabular-nums ${colorClass} ${
                    isSelected ? 'ring-2 ring-[#356AE6] ring-offset-1' : ''
                  }`}
                >
                  <span className="text-xs font-semibold">{dayNum}</span>
                  {rec && rec.hours > 0 && <span className="text-[10px] font-mono opacity-80">{rec.hours}h</span>}
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-4 text-xs text-[#788195]">
            <span><strong className="text-emerald-700">Green:</strong> Present</span>
            <span><strong className="text-rose-700">Red:</strong> Absent</span>
            <span><strong className="text-amber-700">Yellow:</strong> Partial</span>
          </div>
        </div>

        {/* Selected Date Form / Read-only Detail */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-semibold text-[#172554]">{selectedDate}</h2>
            {isViewingPartner && (
              <span className="inline-flex items-center gap-1 text-xs text-[#788195]">
                <Eye className="w-3.5 h-3.5" /> Read only
              </span>
            )}
          </div>

          {isViewingPartner ? (
            !partnerProfile ? (
              <p className="text-xs text-[#788195]">Connect a partner in Settings to view attendance.</p>
            ) : !partnerProfile.shareAttendance ? (
              <p className="text-xs text-[#788195]">{partnerProfile.displayName} has kept attendance private.</p>
            ) : existingSelected ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between"><span className="text-[#788195]">Status</span><span className="font-semibold text-[#172033]">{existingSelected.status}</span></div>
                {existingSelected.entryTime && <div className="flex justify-between"><span className="text-[#788195]">Entry – Exit</span><span className="font-mono tabular-nums">{existingSelected.entryTime} – {existingSelected.exitTime}</span></div>}
                <div className="flex justify-between"><span className="text-[#788195]">Total Hours</span><span className="font-mono tabular-nums">{existingSelected.hours}h</span></div>
                {existingSelected.reason && <div className="pt-2 border-t border-slate-100 text-xs text-[#788195]">{existingSelected.reason}</div>}
              </div>
            ) : (
              <p className="text-xs text-[#788195]">No attendance recorded for this date.</p>
            )
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(['Present', 'Partial', 'Absent'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                      status === st
                        ? st === 'Present'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : st === 'Absent'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-amber-500 text-white border-amber-500'
                        : 'border-slate-200 text-[#788195]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {status !== 'Absent' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#788195] mb-1">Entry Time</label>
                    <input type="time" value={entryTime} onChange={(e) => setEntryTime(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#788195] mb-1">Exit Time</label>
                    <input type="time" value={exitTime} onChange={(e) => setExitTime(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
                  </div>
                </div>
              )}

              {status !== 'Absent' && (
                <div className="text-xs text-[#788195] flex justify-between">
                  <span>Calculated daily hours</span>
                  <span className="font-mono font-semibold tabular-nums text-[#172554]">{computedHours} hrs</span>
                </div>
              )}

              <div>
                <label className="block text-xs text-[#788195] mb-1">{status === 'Absent' ? 'Absent Reason' : 'Notes (optional)'}</label>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={status === 'Absent' ? 'Reason for absence' : 'Optional note'} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={busy} className="flex-1 min-h-[44px] rounded-xl bg-[#172554] text-white text-sm font-medium disabled:opacity-60">
                  {busy ? 'Saving...' : existingSelected ? 'Update Record' : 'Save Attendance'}
                </button>
                {existingSelected && (
                  <button
                    type="button"
                    onClick={() => void deleteAttendance(profile.uid, selectedDate)}
                    aria-label="Delete attendance record"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-[#788195] hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
