import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  SubjectDisplayMode,
  formatChapterLabel,
  formatSubjectLabel,
} from '../data/examCatalog';
import {
  deleteSyllabusChapter,
  uploadPdfFile,
  upsertSyllabusChapter,
} from '../firebase/firestoreService';
import { AppRoute, PdfFile, SyllabusChapterProgress } from '../types/models';
import { formatBytes, formatHoursMinutes, generateDocId } from '../utils/date';
import { getLocalFileBlob } from '../utils/offlineFiles';

interface MergedChapter {
  id: string;
  subjectKey: string;
  nameEn: string;
  nameHi: string;
  isCustom: boolean;
  hasDoc: boolean;
  completed: boolean;
  completedTopics: string[];
  customTopics: string[];
  templateTopics: { id: string; nameEn: string; nameHi: string }[];
  timeSpentSeconds: number;
  nextRevisionDate: string;
  notes: string;
}

const KIND_LABELS: Record<'compulsory' | 'optional' | 'stream', string> = {
  compulsory: 'Compulsory',
  optional: 'Optional',
  stream: 'Stream-specific',
};

export function SyllabusTrackerView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const {
    profile,
    resolvedSubjects,
    mySyllabusProgress,
    myPdfs,
    startTimer,
  } = useStudy();

  const displayMode: SubjectDisplayMode = profile?.subjectDisplayMode || profile?.studyLanguage || 'English';
  const [activeSubjectKey, setActiveSubjectKey] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapterName, setNewChapterName] = useState('');
  const [newTopicText, setNewTopicText] = useState<Record<string, string>>({});
  const [draftRevDate, setDraftRevDate] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editingChapterName, setEditingChapterName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerTitle, setViewerTitle] = useState('');

  useEffect(() => {
    if (resolvedSubjects.length > 0 && !resolvedSubjects.some((s) => s.key === activeSubjectKey)) {
      setActiveSubjectKey(resolvedSubjects[0].key);
    }
  }, [resolvedSubjects, activeSubjectKey]);

  const progressMap = useMemo(() => {
    const map = new Map<string, SyllabusChapterProgress>();
    mySyllabusProgress.forEach((doc) => map.set(doc.id, doc));
    return map;
  }, [mySyllabusProgress]);

  const buildChaptersForSubject = (subjectKey: string): MergedChapter[] => {
    const subj = resolvedSubjects.find((s) => s.key === subjectKey);
    if (!subj) return [];
    const list: MergedChapter[] = [];

    subj.chapters.forEach((tpl) => {
      const saved = progressMap.get(tpl.id);
      if (saved?.hidden) return;
      list.push({
        id: tpl.id,
        subjectKey,
        nameEn: saved?.chapterName || tpl.nameEn,
        nameHi: saved?.chapterNameHi || tpl.nameHi,
        isCustom: false,
        hasDoc: !!saved,
        completed: !!saved?.completed,
        completedTopics: saved?.completedTopics || [],
        customTopics: saved?.customTopics || [],
        templateTopics: tpl.topics,
        timeSpentSeconds: saved?.timeSpentSeconds || 0,
        nextRevisionDate: saved?.nextRevisionDate || '',
        notes: saved?.notes || '',
      });
    });

    mySyllabusProgress
      .filter((d) => d.subjectKey === subjectKey && d.isCustom && !d.hidden)
      .forEach((d) => {
        list.push({
          id: d.id,
          subjectKey,
          nameEn: d.chapterName,
          nameHi: d.chapterNameHi || d.chapterName,
          isCustom: true,
          hasDoc: true,
          completed: d.completed,
          completedTopics: d.completedTopics || [],
          customTopics: d.customTopics || [],
          templateTopics: [],
          timeSpentSeconds: d.timeSpentSeconds || 0,
          nextRevisionDate: d.nextRevisionDate || '',
          notes: d.notes || '',
        });
      });

    return list;
  };

  const overallStats = useMemo(() => {
    let total = 0;
    let completed = 0;
    const perSubject = new Map<string, { total: number; completed: number }>();

    resolvedSubjects.forEach((s) => {
      const chs = buildChaptersForSubject(s.key);
      const done = chs.filter((c) => c.completed).length;
      perSubject.set(s.key, { total: chs.length, completed: done });
      total += chs.length;
      completed += done;
    });

    return {
      total,
      completed,
      pending: Math.max(0, total - completed),
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      perSubject,
    };
  }, [resolvedSubjects, progressMap, mySyllabusProgress]);

  if (!profile) return null;

  if (resolvedSubjects.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-[#EAF1FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
          <GraduationCap className="w-5 h-5" />
        </div>
        <h2 className="font-display text-base font-semibold text-[#172554]">No exams selected yet</h2>
        <p className="text-xs text-[#788195] max-w-sm mx-auto">
          Select your target exams (SSC, Banking, Railway, or Teaching) to automatically load subjects and chapter-wise syllabus.
        </p>
        <button
          onClick={() => onNavigate('exams')}
          className="px-5 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-semibold"
        >
          Select Target Exams
        </button>
      </div>
    );
  }

  const activeSubject = resolvedSubjects.find((s) => s.key === activeSubjectKey) || resolvedSubjects[0];
  const chapters = buildChaptersForSubject(activeSubject.key);
  const activeStats = overallStats.perSubject.get(activeSubject.key) || { total: 0, completed: 0 };
  const activePct = activeStats.total > 0 ? Math.round((activeStats.completed / activeStats.total) * 100) : 0;

  const saveChapter = async (ch: MergedChapter, patch: Partial<MergedChapter>) => {
    setBusyId(ch.id);
    try {
      const next = { ...ch, ...patch };
      await upsertSyllabusChapter(
        profile.uid,
        {
          id: ch.id,
          subjectKey: ch.subjectKey,
          chapterName: next.nameEn,
          chapterNameHi: next.nameHi,
          completed: next.completed,
          completedTopics: next.completedTopics,
          customTopics: next.customTopics,
          timeSpentSeconds: next.timeSpentSeconds,
          nextRevisionDate: next.nextRevisionDate,
          notes: next.notes,
          isCustom: next.isCustom,
          hidden: false,
        },
        ch.hasDoc
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newChapterName.trim();
    if (!clean) return;
    const id = generateDocId('chp');
    await upsertSyllabusChapter(
      profile.uid,
      {
        id,
        subjectKey: activeSubject.key,
        chapterName: clean,
        chapterNameHi: clean,
        completed: false,
        completedTopics: [],
        customTopics: [],
        timeSpentSeconds: 0,
        nextRevisionDate: '',
        notes: '',
        isCustom: true,
        hidden: false,
      },
      false
    );
    setNewChapterName('');
    setShowAddChapter(false);
    setNotice(`Added chapter "${clean}".`);
  };

  const handleDeleteOrHideChapter = async (ch: MergedChapter) => {
    if (ch.isCustom) {
      await deleteSyllabusChapter(profile.uid, ch.id);
      setNotice(`Deleted custom chapter "${ch.nameEn}".`);
    } else {
      await upsertSyllabusChapter(
        profile.uid,
        {
          id: ch.id,
          subjectKey: ch.subjectKey,
          chapterName: ch.nameEn,
          chapterNameHi: ch.nameHi,
          completed: ch.completed,
          completedTopics: ch.completedTopics,
          customTopics: ch.customTopics,
          timeSpentSeconds: ch.timeSpentSeconds,
          nextRevisionDate: ch.nextRevisionDate,
          notes: ch.notes,
          isCustom: false,
          hidden: true,
        },
        ch.hasDoc
      );
      setNotice(`Removed "${ch.nameEn}" from your active syllabus.`);
    }
  };

  const handleRenameChapter = async (ch: MergedChapter) => {
    const clean = editingChapterName.trim();
    if (!clean) return;
    await saveChapter(ch, { nameEn: clean, nameHi: clean });
    setEditingChapterId(null);
    setEditingChapterName('');
  };

  const handleToggleTopic = async (ch: MergedChapter, topicId: string) => {
    const has = ch.completedTopics.includes(topicId);
    const next = has ? ch.completedTopics.filter((t) => t !== topicId) : [...ch.completedTopics, topicId];
    await saveChapter(ch, { completedTopics: next });
  };

  const handleAddTopic = async (e: React.FormEvent, ch: MergedChapter) => {
    e.preventDefault();
    const raw = (newTopicText[ch.id] || '').trim();
    if (!raw) return;
    if (!ch.customTopics.includes(raw)) {
      await saveChapter(ch, { customTopics: [...ch.customTopics, raw] });
    }
    setNewTopicText((prev) => ({ ...prev, [ch.id]: '' }));
  };

  const handleSaveNotes = async (ch: MergedChapter) => {
    await saveChapter(ch, {
      nextRevisionDate: draftRevDate[ch.id] ?? ch.nextRevisionDate,
      notes: draftNotes[ch.id] ?? ch.notes,
    });
    setNotice(`Saved revision date & notes for "${ch.nameEn}".`);
  };

  const handleStartChapterTimer = async (ch: MergedChapter) => {
    const subjLabel = formatSubjectLabel(activeSubject, displayMode);
    const chapLabel = formatChapterLabel(ch, displayMode);
    await startTimer(subjLabel, '', '', {
      subjectKey: activeSubject.key,
      chapterId: ch.id,
      chapterName: chapLabel,
    });
    onNavigate('timer');
  };

  const handleUploadChapterPdf = async (e: React.ChangeEvent<HTMLInputElement>, ch: MergedChapter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyId(ch.id);
    try {
      const synced = await uploadPdfFile(
        profile.uid,
        activeSubject.nameEn,
        file.name.replace(/\.pdf$/i, ''),
        file,
        {
          subjectKey: activeSubject.key,
          chapterId: ch.id,
          chapterName: ch.nameEn,
        }
      );
      setNotice(
        synced
          ? `Linked "${file.name}" to ${ch.nameEn} (cloud synced).`
          : `Linked "${file.name}" to ${ch.nameEn} (offline cache).`
      );
    } finally {
      setBusyId(null);
      e.target.value = '';
    }
  };

  const handleOpenPdf = async (pdf: PdfFile) => {
    const localBlob = await getLocalFileBlob(`pdf_${pdf.id}`);
    if (localBlob) {
      setViewerUrl(URL.createObjectURL(localBlob));
      setViewerTitle(pdf.title);
      return;
    }
    if (pdf.downloadUrl.startsWith('http')) {
      setViewerUrl(pdf.downloadUrl);
      setViewerTitle(pdf.title);
      return;
    }
    setNotice('This PDF was cached on another device. Sync via Firebase Storage to open it here.');
  };

  const handleDownloadPdf = async (pdf: PdfFile) => {
    const localBlob = await getLocalFileBlob(`pdf_${pdf.id}`);
    if (localBlob) {
      const url = URL.createObjectURL(localBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdf.fileName || `${pdf.title}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (pdf.downloadUrl.startsWith('http')) {
      const a = document.createElement('a');
      a.href = pdf.downloadUrl;
      a.download = pdf.fileName || `${pdf.title}.pdf`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      return;
    }
    setNotice('PDF file is not available on this device yet.');
  };

  const isPink = profile.persona === 'amrisha';
  const accentHex = isPink ? '#DB2777' : '#356AE6';

  return (
    <div className="space-y-5">
      {/* Overall Progress Summary */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172554]">Overall Syllabus Progress</h2>
            <p className="text-xs text-[#788195] mt-0.5 tabular-nums">
              {overallStats.completed} completed · {overallStats.pending} pending · {resolvedSubjects.length} subjects
            </p>
          </div>
          <span className="font-mono text-2xl font-bold tabular-nums text-[#172554]">
            {overallStats.pct}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#F8F9FC] overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${overallStats.pct}%`, backgroundColor: accentHex }}
          />
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-[#EAF1FF] border border-[#C6DAFF] px-4 py-2.5 text-xs text-[#172554] flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-[#172554]/60 hover:text-[#172554]">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subject Filter Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {resolvedSubjects.map((subj) => {
          const st = overallStats.perSubject.get(subj.key) || { total: 0, completed: 0 };
          const active = subj.key === activeSubject.key;
          return (
            <button
              key={subj.key}
              onClick={() => {
                setActiveSubjectKey(subj.key);
                setExpandedId(null);
              }}
              className={`px-3.5 min-h-[40px] rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#172554] text-white border-[#172554]'
                  : 'bg-white text-[#172033] border-slate-200 hover:bg-slate-50'
              }`}
            >
              {formatSubjectLabel(subj, displayMode)}
              <span className={`ml-1.5 font-mono tabular-nums ${active ? 'text-white/75' : 'text-[#788195]'}`}>
                {st.completed}/{st.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Subject Chapters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#172554]">
              {formatSubjectLabel(activeSubject, displayMode)}
            </h3>
            <div className="text-xs text-[#788195] mt-0.5">
              {activeSubject.isCustom ? 'Custom' : KIND_LABELS[activeSubject.kind]} · {activeSubject.mappedExams.join(', ')} · {activePct}% complete
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('exams')}
              className="px-3 min-h-[38px] rounded-xl border border-slate-200 text-xs font-medium text-[#788195] hover:text-[#172554]"
            >
              Edit Exams
            </button>
            <button
              onClick={() => setShowAddChapter(!showAddChapter)}
              className="px-3.5 min-h-[38px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Chapter
            </button>
          </div>
        </div>

        <div className="h-2 rounded-full bg-[#F8F9FC] overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${activePct}%`, backgroundColor: accentHex }}
          />
        </div>

        {showAddChapter && (
          <form onSubmit={handleAddChapter} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newChapterName}
              onChange={(e) => setNewChapterName(e.target.value)}
              placeholder="New chapter name..."
              className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              required
            />
            <button type="submit" className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium">
              Save
            </button>
          </form>
        )}

        {chapters.length === 0 ? (
          <p className="text-xs text-[#788195] py-6 text-center">
            No chapters yet for this subject. Tap Add Chapter to build your syllabus.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {chapters.map((ch) => {
              const isExpanded = expandedId === ch.id;
              const linkedPdfs = myPdfs.filter((p) => p.chapterId === ch.id);
              const totalTopics = ch.templateTopics.length + ch.customTopics.length;
              const doneTopics =
                ch.templateTopics.filter((t) => ch.completedTopics.includes(t.id)).length +
                ch.customTopics.filter((t) => ch.completedTopics.includes(`custom:${t}`)).length;

              return (
                <div key={ch.id} className="py-3.5 space-y-3">
                  <div className="flex items-start gap-3">
                    <button
                      disabled={busyId === ch.id}
                      onClick={() => void saveChapter(ch, { completed: !ch.completed })}
                      aria-label={ch.completed ? 'Mark pending' : 'Mark completed'}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        ch.completed
                          ? 'bg-[#172554] border-[#172554] text-white'
                          : 'bg-white border-slate-300 text-transparent hover:border-[#172554]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex-1 min-w-0">
                      {editingChapterId === ch.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingChapterName}
                            onChange={(e) => setEditingChapterName(e.target.value)}
                            className="flex-1 min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-sm"
                          />
                          <button
                            onClick={() => void handleRenameChapter(ch)}
                            className="px-3 min-h-[34px] rounded-lg bg-[#172554] text-white text-xs font-medium"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingChapterId(null)}
                            className="px-2 min-h-[34px] text-xs text-[#788195]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setExpandedId(isExpanded ? null : ch.id);
                            if (!isExpanded) {
                              setDraftRevDate((prev) => ({ ...prev, [ch.id]: ch.nextRevisionDate }));
                              setDraftNotes((prev) => ({ ...prev, [ch.id]: ch.notes }));
                            }
                          }}
                          className="text-left w-full"
                        >
                          <div
                            className={`text-sm font-medium ${
                              ch.completed ? 'line-through text-[#788195]' : 'text-[#172033]'
                            }`}
                          >
                            {ch.isCustom ? ch.nameEn : formatChapterLabel(ch, displayMode)}
                          </div>
                          <div className="text-xs text-[#788195] mt-0.5 tabular-nums">
                            {totalTopics > 0 ? `Topics ${doneTopics}/${totalTopics}` : 'No topics yet'}
                            {ch.timeSpentSeconds > 0 ? ` · Studied ${formatHoursMinutes(ch.timeSpentSeconds)}` : ''}
                            {linkedPdfs.length > 0 ? ` · ${linkedPdfs.length} PDF${linkedPdfs.length > 1 ? 's' : ''}` : ''}
                            {ch.nextRevisionDate ? ` · Rev ${ch.nextRevisionDate}` : ''}
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => void handleStartChapterTimer(ch)}
                        title="Start timer for this chapter"
                        className="px-2.5 min-h-[34px] rounded-lg bg-[#EAF1FF] text-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#dce8ff]"
                      >
                        <Play className="w-3 h-3" /> Timer
                      </button>
                      <button
                        onClick={() => {
                          setExpandedId(isExpanded ? null : ch.id);
                          if (!isExpanded) {
                            setDraftRevDate((prev) => ({ ...prev, [ch.id]: ch.nextRevisionDate }));
                            setDraftNotes((prev) => ({ ...prev, [ch.id]: ch.notes }));
                          }
                        }}
                        aria-label="Toggle chapter details"
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="ml-9 rounded-xl bg-[#F8F9FC] border border-slate-200/80 p-4 space-y-4">
                      {/* Chapter actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
                        <span className="text-xs font-semibold text-[#172554]">Topics &amp; Checklist</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingChapterId(ch.id);
                              setEditingChapterName(ch.nameEn);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-[#172033] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" /> Rename
                          </button>
                          <button
                            onClick={() => void handleDeleteOrHideChapter(ch)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-red-600 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> {ch.isCustom ? 'Delete' : 'Remove'}
                          </button>
                        </div>
                      </div>

                      {/* Topics List */}
                      <div className="space-y-2">
                        {ch.templateTopics.map((t) => {
                          const done = ch.completedTopics.includes(t.id);
                          const label =
                            displayMode === 'Hindi'
                              ? t.nameHi
                              : displayMode === 'Bilingual' && t.nameHi !== t.nameEn
                                ? `${t.nameEn} (${t.nameHi})`
                                : t.nameEn;
                          return (
                            <label key={t.id} className="flex items-center gap-2.5 text-xs text-[#172033] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => void handleToggleTopic(ch, t.id)}
                                className="rounded border-slate-300 text-[#172554]"
                              />
                              <span className={done ? 'line-through text-[#788195]' : ''}>{label}</span>
                            </label>
                          );
                        })}
                        {ch.customTopics.map((topic) => {
                          const topicKey = `custom:${topic}`;
                          const done = ch.completedTopics.includes(topicKey);
                          return (
                            <label key={topicKey} className="flex items-center gap-2.5 text-xs text-[#172033] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => void handleToggleTopic(ch, topicKey)}
                                className="rounded border-slate-300 text-[#172554]"
                              />
                              <span className={done ? 'line-through text-[#788195]' : ''}>{topic}</span>
                            </label>
                          );
                        })}
                        <form onSubmit={(e) => void handleAddTopic(e, ch)} className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={newTopicText[ch.id] || ''}
                            onChange={(e) => setNewTopicText((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                            placeholder="Add custom topic..."
                            className="flex-1 min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                          />
                          <button
                            type="submit"
                            className="px-3 min-h-[36px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#172554]"
                          >
                            Add
                          </button>
                        </form>
                      </div>

                      {/* Linked PDFs */}
                      <div className="pt-3 border-t border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#172554]">Linked PDFs ({linkedPdfs.length})</span>
                          <label className="px-3 py-1.5 rounded-lg bg-[#172554] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3" /> Link PDF
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={(e) => void handleUploadChapterPdf(e, ch)}
                            />
                          </label>
                        </div>
                        {linkedPdfs.length === 0 ? (
                          <p className="text-[11px] text-[#788195]">No PDFs linked to this chapter yet.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {linkedPdfs.map((pdf) => (
                              <div
                                key={pdf.id}
                                className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2"
                              >
                                <button
                                  onClick={() => void handleOpenPdf(pdf)}
                                  className="flex items-center gap-2 min-w-0 text-left flex-1"
                                >
                                  <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                                  <span className="text-xs font-medium text-[#172033] truncate">{pdf.title}</span>
                                  <span className="text-[10px] text-[#788195] shrink-0">{formatBytes(pdf.sizeBytes)}</span>
                                </button>
                                <button
                                  onClick={() => void handleDownloadPdf(pdf)}
                                  aria-label="Download PDF"
                                  className="p-1.5 rounded-lg text-[#788195] hover:text-[#172554] hover:bg-slate-100"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Revision Date & Notes */}
                      <div className="pt-3 border-t border-slate-200/70 space-y-2.5">
                        <div className="text-xs font-semibold text-[#172554]">Revision Date &amp; Notes</div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="date"
                            value={draftRevDate[ch.id] ?? ch.nextRevisionDate}
                            onChange={(e) => setDraftRevDate((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            value={draftNotes[ch.id] ?? ch.notes}
                            onChange={(e) => setDraftNotes((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                            placeholder="Key formulas, weak areas, or page numbers..."
                            className="sm:col-span-2 min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                          />
                        </div>
                        <button
                          disabled={busyId === ch.id}
                          onClick={() => void handleSaveNotes(ch)}
                          className="px-3.5 min-h-[36px] rounded-lg bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Save className="w-3.5 h-3.5" /> Save Notes &amp; Revision Date
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PDF Viewer Modal */}
      {viewerUrl && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/90 p-3 sm:p-6">
          <div className="flex items-center justify-between text-white pb-3">
            <span className="text-sm font-medium truncate pr-4">{viewerTitle}</span>
            <button
              onClick={() => {
                if (viewerUrl.startsWith('blob:')) URL.revokeObjectURL(viewerUrl);
                setViewerUrl(null);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-white/15 text-xs font-medium hover:bg-white/25"
            >
              Close
            </button>
          </div>
          <iframe src={viewerUrl} title={viewerTitle} className="flex-1 w-full rounded-2xl bg-white" />
        </div>
      )}
    </div>
  );
}
