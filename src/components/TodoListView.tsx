import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  Eye,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getSuggestedSubjects } from '../data/examsAndSubjects';
import { addTodoItem, deleteTodoItem, updateTodoItem } from '../firebase/firestoreService';
import { AppRoute, TodoItem } from '../types/models';
import { formatHoursMinutes, getLocalDateKey, shiftDateKey } from '../utils/date';

export function TodoListView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { profile, partnerProfile, myTodos, partnerTodos, startTimer } = useStudy();
  const [ownerTab, setOwnerTab] = useState<'me' | 'partner'>('me');
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey());
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState<TodoItem | null>(null);
  const [busy, setBusy] = useState(false);

  const subjects = useMemo(
    () => getSuggestedSubjects(profile?.selectedExams || [], profile?.customSubjects || []),
    [profile?.selectedExams, profile?.customSubjects]
  );

  if (!profile) return null;
  const isViewingPartner = ownerTab === 'partner';
  const targetList = isViewingPartner ? partnerTodos : myTodos;
  const activeProfile = isViewingPartner ? partnerProfile : profile;
  const isPink = activeProfile?.persona === 'amrisha';
  const accentBg = isPink ? 'bg-[#DB2777] hover:bg-[#BE185D]' : 'bg-[#356AE6] hover:bg-[#2554C7]';
  const accentSoft = isPink ? 'bg-[#FCEBF2] text-[#BE185D]' : 'bg-[#EAF1FF] text-[#1D4ED8]';

  const dayTodos = useMemo(
    () => targetList.filter((t) => t.date === selectedDate),
    [targetList, selectedDate]
  );

  const totalCount = dayTodos.length;
  const completedCount = dayTodos.filter((t) => t.completed).length;
  const pendingCount = totalCount - completedCount;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const prevDateKey = shiftDateKey(selectedDate, -1);
  const prevPending = useMemo(
    () => myTodos.filter((t) => t.date === prevDateKey && !t.completed),
    [myTodos, prevDateKey]
  );

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isViewingPartner) return;
    setBusy(true);
    try {
      if (editing) {
        await updateTodoItem(profile.uid, editing.id, {
          title: title.trim(),
          subject: subject.trim(),
          notes: notes.trim(),
        });
        setEditing(null);
      } else {
        await addTodoItem(profile.uid, title.trim(), subject.trim() || 'General', selectedDate, notes.trim());
      }
      setTitle('');
      setNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handleCarryPending = async () => {
    if (prevPending.length === 0) return;
    setBusy(true);
    try {
      for (const task of prevPending) {
        await addTodoItem(profile.uid, task.title, task.subject, selectedDate, task.notes, prevDateKey);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStartFromTask = async (task: TodoItem) => {
    await startTimer(task.subject || 'General Study', task.id, task.title);
    onNavigate('timer');
  };

  return (
    <div className="space-y-5">
      {/* Owner Switcher & Date Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button
            onClick={() => setOwnerTab('me')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold whitespace-nowrap ${
              ownerTab === 'me' ? 'bg-[#172554] text-white' : 'text-[#788195]'
            }`}
          >
            {profile.displayName}&apos;s List
          </button>
          <button
            onClick={() => setOwnerTab('partner')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold whitespace-nowrap ${
              ownerTab === 'partner' ? 'bg-[#172554] text-white' : 'text-[#788195]'
            }`}
          >
            {partnerProfile ? `${partnerProfile.displayName}'s List` : 'Partner List'}
          </button>
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#172033] tabular-nums"
        />
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Total Tasks</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">{totalCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Completed</div>
          <div className="font-mono text-xl font-bold tabular-nums text-emerald-700 mt-1">{completedCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Pending</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">{pendingCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Completion</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">{completionPct}%</div>
        </div>
      </div>

      {isViewingPartner ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          {!partnerProfile ? (
            <p className="text-sm text-[#788195] text-center py-6">Connect your study partner in Settings to view their To-Do List.</p>
          ) : !partnerProfile.shareTodos ? (
            <p className="text-sm text-[#788195] text-center py-6">{partnerProfile.displayName} has kept their To-Do List private.</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-sm font-semibold text-[#172554]">{partnerProfile.displayName}&apos;s tasks</h2>
                <span className="inline-flex items-center gap-1 text-xs text-[#788195]">
                  <Eye className="w-3.5 h-3.5" /> Read only
                </span>
              </div>
              {dayTodos.length === 0 ? (
                <p className="text-xs text-[#788195] py-4">No tasks added for this date.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dayTodos.map((t) => (
                    <div key={t.id} className="py-3 flex items-start gap-3">
                      <div className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${t.completed ? accentSoft + ' border-transparent' : 'border-slate-300'}`}>
                        {t.completed && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-medium ${t.completed ? 'line-through text-[#788195]' : 'text-[#172033]'}`}>
                          {t.title}
                        </div>
                        <div className="text-xs text-[#788195] mt-0.5">
                          {t.subject || 'General'}
                          {t.timeSpentSeconds > 0 ? ` · ${formatHoursMinutes(t.timeSpentSeconds)} studied` : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Add / Edit Form */}
          <form onSubmit={handleSaveTask} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#172554]">
                {editing ? 'Edit task' : 'Add a manual task'}
              </span>
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setTitle('');
                    setSubject('');
                    setNotes('');
                  }}
                  className="text-xs text-[#788195] inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Write your task..."
                maxLength={200}
                className="sm:col-span-6 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#356AE6]"
                required
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="sm:col-span-3 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-[#356AE6]"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy}
                className={`sm:col-span-3 min-h-[44px] rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 ${accentBg}`}
              >
                <Plus className="w-4 h-4" />
                {editing ? 'Update' : 'Add Task'}
              </button>
            </div>
          </form>

          {/* Carry Pending from Previous Day */}
          {prevPending.length > 0 && (
            <div className="rounded-2xl bg-[#F8F9FC] border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs text-[#172033]">
                {prevPending.length} pending task{prevPending.length > 1 ? 's' : ''} from {prevDateKey}
              </span>
              <button
                disabled={busy}
                onClick={() => void handleCarryPending()}
                className="text-xs font-semibold text-[#356AE6] inline-flex items-center gap-1 whitespace-nowrap min-h-[36px]"
              >
                Carry to {selectedDate}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Task List */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            {dayTodos.length === 0 ? (
              <p className="text-xs text-[#788195] py-6 text-center">
                No tasks for {selectedDate}. Add your own study tasks above.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {dayTodos.map((t) => (
                  <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        onClick={() => void updateTodoItem(profile.uid, t.id, { completed: !t.completed })}
                        aria-label={t.completed ? 'Mark pending' : 'Mark completed'}
                        className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          t.completed
                            ? `${accentBg} border-transparent text-white`
                            : 'border-slate-300 bg-white hover:border-[#356AE6]'
                        }`}
                      >
                        {t.completed && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-medium ${t.completed ? 'line-through text-[#788195]' : 'text-[#172033]'}`}>
                          {t.title}
                        </div>
                        <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                          {t.subject || 'General'}
                          {t.timeSpentSeconds > 0 ? ` · ${formatHoursMinutes(t.timeSpentSeconds)}` : ''}
                          {t.carriedFromDate ? ` · Carried from ${t.carriedFromDate}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!t.completed && (
                        <button
                          onClick={() => void handleStartFromTask(t)}
                          title="Start timer for this task"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#356AE6] hover:bg-[#EAF1FF]"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditing(t);
                          setTitle(t.title);
                          setSubject(t.subject);
                          setNotes(t.notes);
                        }}
                        title="Edit task"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => void deleteTodoItem(profile.uid, t.id)}
                        title="Delete task"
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
        </>
      )}
    </div>
  );
}
