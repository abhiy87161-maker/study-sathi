import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, Trash2, X } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useStudy } from '../context/StudyContext';
import { EXAM_OPTIONS } from '../data/examsAndSubjects';
import { deleteMockTest, saveMockTest } from '../firebase/firestoreService';
import { MistakeEntry, MockTest } from '../types/models';
import { formatReadableDate, getLocalDateKey } from '../utils/date';

const EMPTY_FORM = {
  examName: 'SSC CGL',
  mockName: '',
  testDate: getLocalDateKey(),
  platform: '',
  totalMarks: '200',
  obtainedMarks: '',
  totalQuestions: '100',
  correctQuestions: '',
  wrongQuestions: '',
  skippedQuestions: '',
  timeTakenMinutes: '60',
  analysisCompleted: false,
  weakTopics: '',
  mistakeNotes: '',
};

export function MockTestView() {
  const { profile, partnerProfile, myMocks, partnerMocks } = useStudy();
  const [ownerTab, setOwnerTab] = useState<'me' | 'partner'>('me');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mistakeEntries, setMistakeEntries] = useState<MistakeEntry[]>([]);
  const [newMistake, setNewMistake] = useState<MistakeEntry>({
    question: '',
    correctAnswer: '',
    weakTopic: '',
    reason: '',
    reviseTopic: '',
  });
  const [examFilter, setExamFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('');
  const [busy, setBusy] = useState(false);

  if (!profile) return null;
  const isViewingPartner = ownerTab === 'partner';
  const sourceMocks = isViewingPartner ? partnerMocks : myMocks;

  const filteredMocks = useMemo(() => {
    return sourceMocks.filter((m) => {
      if (examFilter !== 'All' && m.examName !== examFilter) return false;
      if (monthFilter && !m.testDate.startsWith(monthFilter)) return false;
      return true;
    });
  }, [sourceMocks, examFilter, monthFilter]);

  const examFilterList = useMemo(() => {
    const s = new Set<string>(['All']);
    sourceMocks.forEach((m) => s.add(m.examName));
    return Array.from(s);
  }, [sourceMocks]);

  const avgScore =
    filteredMocks.length > 0
      ? Math.round((filteredMocks.reduce((a, b) => a + b.obtainedMarks, 0) / filteredMocks.length) * 10) / 10
      : 0;
  const highestScore =
    filteredMocks.length > 0 ? Math.max(...filteredMocks.map((m) => m.obtainedMarks)) : 0;
  const avgAccuracy =
    filteredMocks.length > 0
      ? Math.round((filteredMocks.reduce((a, b) => a + b.accuracyPercent, 0) / filteredMocks.length) * 10) / 10
      : 0;

  const chartData = useMemo(
    () =>
      [...filteredMocks]
        .sort((a, b) => a.testDate.localeCompare(b.testDate))
        .map((m) => ({
          label: m.testDate.slice(5),
          accuracy: m.accuracyPercent,
          scorePct: m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0,
        })),
    [filteredMocks]
  );

  const openEdit = (m: MockTest) => {
    setEditingId(m.id);
    setForm({
      examName: m.examName,
      mockName: m.mockName,
      testDate: m.testDate,
      platform: m.platform,
      totalMarks: String(m.totalMarks),
      obtainedMarks: String(m.obtainedMarks),
      totalQuestions: String(m.totalQuestions),
      correctQuestions: String(m.correctQuestions),
      wrongQuestions: String(m.wrongQuestions),
      skippedQuestions: String(m.skippedQuestions),
      timeTakenMinutes: String(m.timeTakenMinutes),
      analysisCompleted: m.analysisCompleted,
      weakTopics: m.weakTopics,
      mistakeNotes: m.mistakeNotes,
    });
    setMistakeEntries(m.mistakeEntries || []);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.mockName.trim()) return;
    setBusy(true);
    try {
      const correct = Number(form.correctQuestions) || 0;
      const wrong = Number(form.wrongQuestions) || 0;
      const attempted = correct + wrong;
      const accuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;

      await saveMockTest(
        profile.uid,
        {
          examName: form.examName,
          mockName: form.mockName.trim(),
          testDate: form.testDate,
          platform: form.platform.trim(),
          totalMarks: Number(form.totalMarks) || 100,
          obtainedMarks: Number(form.obtainedMarks) || 0,
          totalQuestions: Number(form.totalQuestions) || 100,
          correctQuestions: correct,
          wrongQuestions: wrong,
          skippedQuestions: Number(form.skippedQuestions) || 0,
          timeTakenMinutes: Number(form.timeTakenMinutes) || 0,
          accuracyPercent: accuracy,
          analysisCompleted: form.analysisCompleted,
          weakTopics: form.weakTopics.trim(),
          mistakeNotes: form.mistakeNotes.trim(),
          mistakeEntries,
        },
        editingId
      );
      setShowForm(false);
      setEditingId(undefined);
      setForm({ ...EMPTY_FORM, testDate: getLocalDateKey() });
      setMistakeEntries([]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button
            onClick={() => setOwnerTab('me')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${
              ownerTab === 'me' ? 'bg-[#172554] text-white' : 'text-[#788195]'
            }`}
          >
            {profile.displayName}
          </button>
          <button
            onClick={() => setOwnerTab('partner')}
            className={`px-4 min-h-[38px] rounded-lg text-xs font-semibold ${
              ownerTab === 'partner' ? 'bg-[#172554] text-white' : 'text-[#788195]'
            }`}
          >
            {partnerProfile ? partnerProfile.displayName : 'Partner'}
          </button>
        </div>

        {!isViewingPartner ? (
          <button
            onClick={() => {
              setEditingId(undefined);
              setForm({ ...EMPTY_FORM, testDate: getLocalDateKey() });
              setMistakeEntries([]);
              setShowForm(true);
            }}
            className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Mock Test
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-[#788195]">
            <Eye className="w-3.5 h-3.5" /> Read only
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5">
        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#172033]"
        >
          {examFilterList.map((ex) => (
            <option key={ex} value={ex}>
              {ex}
            </option>
          ))}
        </select>
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#172033]"
        />
        {(examFilter !== 'All' || monthFilter) && (
          <button
            onClick={() => {
              setExamFilter('All');
              setMonthFilter('');
            }}
            className="text-xs font-medium text-[#356AE6] px-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Avg Score</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">
            {filteredMocks.length > 0 ? avgScore : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Highest Score</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">
            {filteredMocks.length > 0 ? highestScore : '—'}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-[#788195]">Avg Accuracy</div>
          <div className="font-mono text-xl font-bold tabular-nums text-[#172554] mt-1">
            {filteredMocks.length > 0 ? `${avgAccuracy}%` : '—'}
          </div>
        </div>
      </div>

      {/* Accuracy Chart */}
      {chartData.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <h2 className="font-display text-sm font-semibold text-[#172554] mb-4">Accuracy &amp; Score Trend</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#788195' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#788195' }} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#356AE6" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="scorePct" name="Score %" stroke="#172554" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Manual Entry Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 p-6 my-8 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#172554]">
                {editingId ? 'Edit Mock Test' : 'Log Manual Mock Test'}
              </h2>
              <button type="button" onClick={() => setShowForm(false)} className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#788195] mb-1">Exam Name</label>
                <select
                  value={form.examName}
                  onChange={(e) => setForm({ ...form, examName: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm bg-white"
                >
                  {EXAM_OPTIONS.map((ex) => (
                    <option key={ex} value={ex}>{ex}</option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Test Date</label>
                <input
                  type="date"
                  value={form.testDate}
                  onChange={(e) => setForm({ ...form, testDate: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#788195] mb-1">Mock Test Name</label>
                <input
                  type="text"
                  value={form.mockName}
                  onChange={(e) => setForm({ ...form, mockName: e.target.value })}
                  placeholder="e.g. Full Mock #12"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Platform</label>
                <input
                  type="text"
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  placeholder="e.g. Testbook, Oliveboard"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Time Taken (mins)</label>
                <input
                  type="number"
                  value={form.timeTakenMinutes}
                  onChange={(e) => setForm({ ...form, timeTakenMinutes: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Total Marks</label>
                <input type="number" step="0.25" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Obtained Marks</label>
                <input type="number" step="0.25" value={form.obtainedMarks} onChange={(e) => setForm({ ...form, obtainedMarks: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Total Questions</label>
                <input type="number" value={form.totalQuestions} onChange={(e) => setForm({ ...form, totalQuestions: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Correct</label>
                <input type="number" value={form.correctQuestions} onChange={(e) => setForm({ ...form, correctQuestions: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Wrong</label>
                <input type="number" value={form.wrongQuestions} onChange={(e) => setForm({ ...form, wrongQuestions: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" required />
              </div>
              <div>
                <label className="block text-xs text-[#788195] mb-1">Skipped</label>
                <input type="number" value={form.skippedQuestions} onChange={(e) => setForm({ ...form, skippedQuestions: e.target.value })} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#172033]">
              <input
                type="checkbox"
                checked={form.analysisCompleted}
                onChange={(e) => setForm({ ...form, analysisCompleted: e.target.checked })}
                className="w-4 h-4 rounded accent-[#172554]"
              />
              Analysis Completed
            </label>

            <div>
              <label className="block text-xs text-[#788195] mb-1">Weak Topics</label>
              <input
                type="text"
                value={form.weakTopics}
                onChange={(e) => setForm({ ...form, weakTopics: e.target.value })}
                placeholder="e.g. Geometry, Syllogism"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#788195] mb-1">Mistake Notes</label>
              <textarea
                rows={3}
                value={form.mistakeNotes}
                onChange={(e) => setForm({ ...form, mistakeNotes: e.target.value })}
                placeholder="Summarize mistakes, silly errors, or formulas to revise..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>

            {/* Mistake Notebook Entries */}
            <div className="rounded-2xl bg-[#F8F9FC] p-3.5 space-y-2.5">
              <div className="text-xs font-semibold text-[#172554]">Mistake Notebook ({mistakeEntries.length})</div>
              {mistakeEntries.map((entry, idx) => (
                <div key={idx} className="rounded-xl bg-white border border-slate-200 p-2.5 text-xs flex justify-between gap-2">
                  <div>
                    <div className="font-medium text-[#172033]">{entry.question}</div>
                    <div className="text-[#788195]">Ans: {entry.correctAnswer} · Topic: {entry.weakTopic} · Reason: {entry.reason}</div>
                  </div>
                  <button type="button" onClick={() => setMistakeEntries(mistakeEntries.filter((_, i) => i !== idx))} className="text-[#788195] hover:text-red-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Wrong question" value={newMistake.question} onChange={(e) => setNewMistake({ ...newMistake, question: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2.5 min-h-[36px] text-xs" />
                <input placeholder="Correct answer" value={newMistake.correctAnswer} onChange={(e) => setNewMistake({ ...newMistake, correctAnswer: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2.5 min-h-[36px] text-xs" />
                <input placeholder="Weak topic" value={newMistake.weakTopic} onChange={(e) => setNewMistake({ ...newMistake, weakTopic: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2.5 min-h-[36px] text-xs" />
                <input placeholder="Reason for mistake" value={newMistake.reason} onChange={(e) => setNewMistake({ ...newMistake, reason: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2.5 min-h-[36px] text-xs" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newMistake.question.trim()) return;
                  setMistakeEntries([...mistakeEntries, newMistake]);
                  setNewMistake({ question: '', correctAnswer: '', weakTopic: '', reason: '', reviseTopic: '' });
                }}
                className="text-xs font-semibold text-[#356AE6]"
              >
                + Add mistake entry
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-xs font-medium text-[#788195]">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium disabled:opacity-60">
                {busy ? 'Saving...' : 'Save Mock Test'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* History List */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <h2 className="font-display text-sm font-semibold text-[#172554] mb-3">Mock Test History</h2>
        {isViewingPartner && !partnerProfile ? (
          <p className="text-xs text-[#788195] py-4">Connect a partner in Settings to view their mock tests.</p>
        ) : isViewingPartner && !partnerProfile?.shareMockTests ? (
          <p className="text-xs text-[#788195] py-4">{partnerProfile?.displayName} has set mock tests to private.</p>
        ) : filteredMocks.length === 0 ? (
          <p className="text-xs text-[#788195] py-4">No mock tests recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredMocks.map((m) => (
              <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#172033]">
                    {m.mockName}
                    <span className="font-normal text-[#788195]"> · {m.examName}</span>
                  </div>
                  <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                    {formatReadableDate(m.testDate)}
                    {m.platform ? ` · ${m.platform}` : ''}
                    {` · ${m.correctQuestions}✓ / ${m.wrongQuestions}✗ / ${m.skippedQuestions} skipped`}
                    {` · Analysis: ${m.analysisCompleted ? 'Yes' : 'No'}`}
                  </div>
                  {m.weakTopics && (
                    <div className="text-xs text-[#172554]/80 mt-1">Weak topics: {m.weakTopics}</div>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold tabular-nums text-[#172554]">
                      {m.obtainedMarks} / {m.totalMarks}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#356AE6]">{m.accuracyPercent}% acc</div>
                  </div>
                  {!isViewingPartner && (
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(m)} className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100" aria-label="Edit mock test">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={() => void deleteMockTest(profile.uid, m.id)} className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600 hover:bg-red-50" aria-label="Delete mock test">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
