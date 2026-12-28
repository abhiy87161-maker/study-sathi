import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getSuggestedSubjects } from '../data/examsAndSubjects';
import { deleteRevision, saveRevision } from '../firebase/firestoreService';
import { RevisionItem } from '../types/models';
import { formatReadableDate, getLocalDateKey, shiftDateKey } from '../utils/date';

export function RevisionTrackerView() {
  const { profile, myRevisions } = useStudy();
  const subjects = useMemo(
    () => getSuggestedSubjects(profile?.selectedExams || [], profile?.customSubjects || []),
    [profile?.selectedExams, profile?.customSubjects]
  );

  const [tab, setTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [subject, setSubject] = useState(subjects[0] || 'Maths');
  const [chapter, setChapter] = useState('');
  const [topic, setTopic] = useState('');
  const [revisionDate, setRevisionDate] = useState(getLocalDateKey());
  const [revisionNumber, setRevisionNumber] = useState('1');
  const [nextRevisionDate, setNextRevisionDate] = useState(shiftDateKey(getLocalDateKey(), 3));
  const [confidence, setConfidence] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  if (!profile) return null;

  const list = myRevisions.filter((r) => (tab === 'completed' ? r.completed : !r.completed));

  const openEdit = (r: RevisionItem) => {
    setEditingId(r.id);
    setSubject(r.subject);
    setChapter(r.chapter);
    setTopic(r.topic);
    setRevisionDate(r.revisionDate);
    setRevisionNumber(String(r.revisionNumber));
    setNextRevisionDate(r.nextRevisionDate);
    setConfidence(r.confidence);
    setNotes(r.notes);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setBusy(true);
    try {
      const existing = myRevisions.find((r) => r.id === editingId);
      await saveRevision(
        profile.uid,
        {
          subject,
          chapter: chapter.trim(),
          topic: topic.trim(),
          revisionDate,
          revisionNumber: Number(revisionNumber) || 1,
          nextRevisionDate,
          confidence,
          completed: existing ? existing.completed : false,
          notes: notes.trim(),
        },
        editingId
      );
      setShowForm(false);
      setEditingId(undefined);
      setChapter('');
      setTopic('');
      setNotes('');
    } finally {
      setBusy(false);
    }
  };

  const toggleComplete = async (r: RevisionItem) => {
    await saveRevision(
      profile.uid,
      {
        subject: r.subject,
        chapter: r.chapter,
        topic: r.topic,
        revisionDate: r.revisionDate,
        revisionNumber: r.revisionNumber,
        nextRevisionDate: r.nextRevisionDate,
        confidence: r.confidence,
        completed: !r.completed,
        notes: r.notes,
      },
      r.id
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button onClick={() => setTab('upcoming')} className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${tab === 'upcoming' ? 'bg-[#172554] text-white' : 'text-[#788195]'}`}>
            Upcoming ({myRevisions.filter((r) => !r.completed).length})
          </button>
          <button onClick={() => setTab('completed')} className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${tab === 'completed' ? 'bg-[#172554] text-white' : 'text-[#788195]'}`}>
            Completed ({myRevisions.filter((r) => r.completed).length})
          </button>
        </div>

        <button
          onClick={() => {
            setEditingId(undefined);
            setChapter('');
            setTopic('');
            setNotes('');
            setShowForm(true);
          }}
          className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Revision
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <form onSubmit={handleSave} className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#172554]">{editingId ? 'Edit Revision' : 'Log Revision Topic'}</h2>
              <button type="button" onClick={() => setShowForm(false)} className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Subject</label>
                <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm">
                  {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Chapter</label>
                <input type="text" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Algebra" className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Revision #</label>
                <input type="number" min={1} value={revisionNumber} onChange={(e) => setRevisionNumber(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Topic</label>
                <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Quadratic Equations" className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Revision Date</label>
                <input type="date" value={revisionDate} onChange={(e) => setRevisionDate(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Next Revision</label>
                <input type="date" value={nextRevisionDate} onChange={(e) => setNextRevisionDate(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Confidence Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'High'] as const).map((lvl) => (
                    <button key={lvl} type="button" onClick={() => setConfidence(lvl)} className={`min-h-[38px] rounded-xl text-xs font-medium border ${confidence === lvl ? 'bg-[#172554] text-white border-[#172554]' : 'border-slate-200 text-[#788195]'}`}>
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-xs text-[#788195]">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium disabled:opacity-60">
                {busy ? 'Saving...' : 'Save Revision'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        {list.length === 0 ? (
          <p className="text-xs text-[#788195] py-6 text-center">
            {tab === 'upcoming' ? 'No upcoming revisions scheduled.' : 'No completed revisions yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((r) => (
              <div key={r.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    onClick={() => void toggleComplete(r)}
                    className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${r.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'}`}
                    aria-label="Toggle completed"
                  >
                    {r.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold ${r.completed ? 'line-through text-[#788195]' : 'text-[#172033]'}`}>
                      {r.topic}
                      <span className="font-normal text-[#788195]"> · {r.subject}</span>
                    </div>
                    <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                      {r.chapter ? `${r.chapter} · ` : ''}Rev #{r.revisionNumber} · Confidence: {r.confidence}
                      {r.nextRevisionDate ? ` · Next: ${formatReadableDate(r.nextRevisionDate)}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEdit(r)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100"><Edit3 className="w-4 h-4" /></button>
                  <button onClick={() => void deleteRevision(profile.uid, r.id)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
