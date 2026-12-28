import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Layers, Plus, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  EXAM_CATALOG,
  EXAM_CATEGORIES,
  OptionalTeachingLanguage,
  SYLLABUS_CATALOG_VERSION,
  SubjectDisplayMode,
  TeachingStream,
  formatSubjectLabel,
} from '../data/examCatalog';
import { updateUserProfileFields } from '../firebase/firestoreService';
import { AppRoute } from '../types/models';

const OPTIONAL_TEACHING_LANGS: OptionalTeachingLanguage[] = ['English', 'Sanskrit', 'Urdu'];

const KIND_LABELS: Record<'compulsory' | 'optional' | 'stream', string> = {
  compulsory: 'Compulsory',
  optional: 'Optional',
  stream: 'Stream-specific',
};

export function ExamTargetsView({ onNavigate }: { onNavigate?: (route: AppRoute) => void }) {
  const { profile, resolvedSubjects } = useStudy();
  const [customExam, setCustomExam] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedExams = profile?.selectedExams || [];
  const displayMode: SubjectDisplayMode = profile?.subjectDisplayMode || profile?.studyLanguage || 'English';
  const teachingStream: TeachingStream = profile?.teachingStream || 'math_science';
  const optionalLanguages = profile?.optionalLanguages || ['English'];
  const bankingLanguage = profile?.bankingLanguage || 'English';

  const flags = useMemo(() => {
    const selectedDefs = EXAM_CATALOG.filter((e) => selectedExams.includes(e.id));
    return {
      hasPaper2Stream: selectedDefs.some((e) =>
        e.subjects.some((s) => s.streamGroup === 'math_science' || s.streamGroup === 'social_studies')
      ),
      hasTeachingLang2: selectedDefs.some((e) => e.subjects.some((s) => s.streamGroup === 'teaching_lang2')),
      hasBankingLang: selectedDefs.some((e) => e.subjects.some((s) => s.streamGroup === 'banking_lang')),
    };
  }, [selectedExams]);

  const customExamEntries = useMemo(
    () => selectedExams.filter((id) => !EXAM_CATALOG.some((e) => e.id === id)),
    [selectedExams]
  );

  if (!profile) return null;

  const toggleExam = async (examId: string) => {
    setSaving(true);
    try {
      const next = selectedExams.includes(examId)
        ? selectedExams.filter((e) => e !== examId)
        : [...selectedExams, examId];
      await updateUserProfileFields(profile.uid, { selectedExams: next });
    } finally {
      setSaving(false);
    }
  };

  const toggleOptionalLang = async (lang: OptionalTeachingLanguage) => {
    setSaving(true);
    try {
      let next: string[];
      if (optionalLanguages.includes(lang)) {
        next = optionalLanguages.filter((l) => l !== lang);
        if (next.length === 0) next = [lang];
      } else {
        next = [...optionalLanguages, lang];
      }
      await updateUserProfileFields(profile.uid, { optionalLanguages: next });
    } finally {
      setSaving(false);
    }
  };

  const addCustomExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customExam.trim();
    if (!clean) return;
    if (!selectedExams.includes(clean)) {
      await updateUserProfileFields(profile.uid, {
        selectedExams: [...selectedExams, clean],
      });
    }
    setCustomExam('');
  };

  const addCustomSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customSubject.trim();
    if (!clean) return;
    if (!profile.customSubjects.includes(clean)) {
      await updateUserProfileFields(profile.uid, {
        customSubjects: [...profile.customSubjects, clean],
      });
    }
    setCustomSubject('');
  };

  const removeCustomSubject = async (subj: string) => {
    await updateUserProfileFields(profile.uid, {
      customSubjects: profile.customSubjects.filter((s) => s !== subj),
    });
  };

  return (
    <div className="space-y-5">
      {/* Language & Subject Display Preferences */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172554]">Subject Display Mode</h2>
            <p className="text-xs text-[#788195] mt-0.5">
              Choose English, Hindi, or Bilingual labels across Timer, Syllabus, PDFs, and Reports.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl">
            {(['English', 'Hindi', 'Bilingual'] as SubjectDisplayMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() =>
                  void updateUserProfileFields(profile.uid, {
                    subjectDisplayMode: mode,
                    studyLanguage: mode === 'Hindi' ? 'Hindi' : 'English',
                  })
                }
                className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                  displayMode === mode ? 'bg-[#172554] text-white' : 'text-[#788195]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Exam Selection */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172554]">Select Target Exams</h2>
            <p className="text-xs text-[#788195] mt-0.5">
              Selecting exams automatically loads matching subjects into your Study Timer, PDF Library, Syllabus Tracker, and Reports without duplicating shared subjects.
            </p>
          </div>
          {onNavigate && resolvedSubjects.length > 0 && (
            <button
              onClick={() => onNavigate('syllabus')}
              className="px-3.5 min-h-[38px] rounded-xl bg-[#EAF1FF] text-[#1D4ED8] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#dce8ff] shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              Open Syllabus Tracker
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="space-y-5">
          {EXAM_CATEGORIES.map((category) => {
            const items = EXAM_CATALOG.filter((e) => e.category === category);
            const selectedCount = items.filter((e) => selectedExams.includes(e.id)).length;
            return (
              <div key={category} className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#788195]">
                    {category}
                  </h3>
                  {selectedCount > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[#1D4ED8]">
                      {selectedCount} selected
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {items.map((exam) => {
                    const active = selectedExams.includes(exam.id);
                    return (
                      <button
                        key={exam.id}
                        disabled={saving}
                        onClick={() => void toggleExam(exam.id)}
                        className={`min-h-[44px] px-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#172554] text-white border-[#172554]'
                            : 'bg-white text-[#172033] border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{exam.name}</div>
                          <div
                            className={`text-[10px] truncate ${
                              active ? 'text-white/70' : 'text-[#788195]'
                            }`}
                          >
                            {exam.syllabusVersion}
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Exam Entries */}
        {customExamEntries.length > 0 && (
          <div className="pt-2 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#788195]">
              Custom Exams
            </div>
            <div className="flex flex-wrap gap-2">
              {customExamEntries.map((exam) => (
                <button
                  key={exam}
                  onClick={() => void toggleExam(exam)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172554] text-white text-xs font-medium"
                >
                  {exam} <X className="w-3 h-3 opacity-80" />
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={addCustomExam} className="flex gap-2 pt-2 border-t border-slate-100">
          <input
            type="text"
            value={customExam}
            onChange={(e) => setCustomExam(e.target.value)}
            placeholder="Add other custom exam..."
            className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
          />
          <button
            type="submit"
            className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
      </div>

      {/* Conditional Stream & Optional Language Selectors */}
      {(flags.hasPaper2Stream || flags.hasTeachingLang2 || flags.hasBankingLang) && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <h2 className="font-display text-sm font-semibold text-[#172554]">
            Stream &amp; Optional Language Settings
          </h2>

          {flags.hasPaper2Stream && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#172033]">
                  UPTET / CTET Paper 2 Stream
                </div>
                <div className="text-[11px] text-[#788195]">
                  Only your chosen stream subjects are loaded.
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl">
                <button
                  disabled={saving}
                  onClick={() =>
                    void updateUserProfileFields(profile.uid, { teachingStream: 'math_science' })
                  }
                  className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${
                    teachingStream === 'math_science'
                      ? 'bg-[#172554] text-white'
                      : 'text-[#788195]'
                  }`}
                >
                  Maths &amp; Science
                </button>
                <button
                  disabled={saving}
                  onClick={() =>
                    void updateUserProfileFields(profile.uid, { teachingStream: 'social_studies' })
                  }
                  className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${
                    teachingStream === 'social_studies'
                      ? 'bg-[#172554] text-white'
                      : 'text-[#788195]'
                  }`}
                >
                  Social Studies
                </button>
              </div>
            </div>
          )}

          {flags.hasTeachingLang2 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 first:pt-0 first:border-t-0">
              <div>
                <div className="text-xs font-semibold text-[#172033]">
                  Teaching Optional Language II
                </div>
                <div className="text-[11px] text-[#788195]">
                  Choose English, Sanskrit, or Urdu for TET exams.
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5">
                {OPTIONAL_TEACHING_LANGS.map((lang) => {
                  const active = optionalLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      disabled={saving}
                      onClick={() => void toggleOptionalLang(lang)}
                      className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold border ${
                        active
                          ? 'bg-[#172554] text-white border-[#172554]'
                          : 'bg-white text-[#788195] border-slate-200'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {flags.hasBankingLang && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 first:pt-0 first:border-t-0">
              <div>
                <div className="text-xs font-semibold text-[#172033]">
                  RRB / SSC GD Language Choice
                </div>
                <div className="text-[11px] text-[#788195]">
                  Select either Hindi or English for optional language section.
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl">
                {(['English', 'Hindi'] as const).map((lang) => (
                  <button
                    key={lang}
                    disabled={saving}
                    onClick={() =>
                      void updateUserProfileFields(profile.uid, { bankingLanguage: lang })
                    }
                    className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${
                      bankingLanguage === lang ? 'bg-[#172554] text-white' : 'text-[#788195]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Auto-Loaded Subject Preview & Custom Subjects */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172554]">
              Auto-Loaded Subjects ({resolvedSubjects.length})
            </h2>
            <p className="text-xs text-[#788195] mt-0.5">
              Shared subjects across multiple exams are merged automatically so folders never duplicate.
            </p>
          </div>
          <span className="text-[11px] text-[#788195] tabular-nums">
            Templates v{SYLLABUS_CATALOG_VERSION}
          </span>
        </div>

        {resolvedSubjects.length === 0 ? (
          <p className="text-xs text-[#788195] py-4">
            Select at least one target exam above to automatically load its subjects and chapter-wise syllabus.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {resolvedSubjects.map((subj) => (
              <div key={subj.key} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#172033] truncate">
                    {formatSubjectLabel(subj, displayMode)}
                  </div>
                  <div className="text-xs text-[#788195] mt-0.5 truncate">
                    {subj.isCustom ? 'Custom' : KIND_LABELS[subj.kind]} ·{' '}
                    {subj.mappedExams.join(', ')} · {subj.chapters.length} template chapters
                  </div>
                </div>
                {subj.isCustom && (
                  <button
                    onClick={() => void removeCustomSubject(subj.nameEn)}
                    aria-label={`Remove ${subj.nameEn}`}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600 hover:bg-red-50 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={addCustomSubject} className="flex gap-2 pt-2 border-t border-slate-100">
          <input
            type="text"
            value={customSubject}
            onChange={(e) => setCustomSubject(e.target.value)}
            placeholder="Add custom subject..."
            className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
          />
          <button
            type="submit"
            className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-xs font-medium text-[#172554] hover:bg-slate-50"
          >
            Add Subject
          </button>
        </form>
      </div>
    </div>
  );
}
