import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FileText,
  Folder,
  FolderPlus,
  Search,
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
  addPdfFolder,
  deletePdfFile,
  renamePdfFile,
  uploadPdfFile,
} from '../firebase/firestoreService';
import { PdfFile } from '../types/models';
import { formatBytes } from '../utils/date';
import { getLocalFileBlob } from '../utils/offlineFiles';

export function PdfLibraryView() {
  const { profile, resolvedSubjects, mySyllabusProgress, myFolders, myPdfs } = useStudy();
  const displayMode: SubjectDisplayMode = profile?.subjectDisplayMode || profile?.studyLanguage || 'English';

  const [selectedExam, setSelectedExam] = useState<string>('All');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('All');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadSubjectKey, setUploadSubjectKey] = useState<string>('');
  const [uploadChapterId, setUploadChapterId] = useState<string>('');
  const [uploadFolder, setUploadFolder] = useState<string>('General');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerTitle, setViewerTitle] = useState('');
  const [renaming, setRenaming] = useState<PdfFile | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const selectedExams = profile?.selectedExams || [];

  // Deduplicated subjects mapped to the selected exam
  const visibleSubjects = useMemo(() => {
    if (selectedExam === 'All') return resolvedSubjects;
    if (selectedExam === 'Custom') return resolvedSubjects.filter((s) => s.isCustom);
    return resolvedSubjects.filter((s) => s.mappedExams.includes(selectedExam));
  }, [resolvedSubjects, selectedExam]);

  const activeSubject = useMemo(
    () => resolvedSubjects.find((s) => s.key === selectedSubjectKey) || null,
    [resolvedSubjects, selectedSubjectKey]
  );

  const chapterOptionsFor = (subjectKey: string) => {
    const subj = resolvedSubjects.find((s) => s.key === subjectKey);
    if (!subj) return [];
    const hiddenSet = new Set(mySyllabusProgress.filter((d) => d.hidden).map((d) => d.id));
    const tpls = subj.chapters
      .filter((c) => !hiddenSet.has(c.id))
      .map((c) => {
        const override = mySyllabusProgress.find((d) => d.id === c.id);
        return {
          id: c.id,
          name: override?.chapterName || c.nameEn,
          label: override?.chapterName || formatChapterLabel(c, displayMode),
        };
      });
    const customs = mySyllabusProgress
      .filter((d) => d.subjectKey === subjectKey && d.isCustom && !d.hidden)
      .map((d) => ({
        id: d.id,
        name: d.chapterName,
        label: d.chapterName,
      }));
    return [...tpls, ...customs];
  };

  const activeChapters = useMemo(
    () => (activeSubject ? chapterOptionsFor(activeSubject.key) : []),
    [activeSubject, mySyllabusProgress, displayMode, resolvedSubjects]
  );

  const uploadChapters = useMemo(
    () => (uploadSubjectKey ? chapterOptionsFor(uploadSubjectKey) : []),
    [uploadSubjectKey, mySyllabusProgress, displayMode, resolvedSubjects]
  );

  const customFolderNames = useMemo(
    () => myFolders.map((f) => f.name),
    [myFolders]
  );

  const filteredPdfs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myPdfs.filter((p) => {
      // Exam filter via mapped subjects
      if (selectedExam !== 'All' && selectedExam !== 'Custom') {
        const mappedKeys = new Set(visibleSubjects.map((s) => s.key));
        const mappedNames = new Set(visibleSubjects.map((s) => s.nameEn.toLowerCase()));
        const matchesKey = p.subjectKey ? mappedKeys.has(p.subjectKey) : false;
        const matchesFolder = mappedNames.has((p.folderName || '').toLowerCase());
        if (!matchesKey && !matchesFolder) return false;
      }
      if (selectedExam === 'Custom') {
        const isCustomFolder = customFolderNames.includes(p.folderName);
        const matchesCustomSubject = visibleSubjects.some((s) => s.key === p.subjectKey);
        if (!isCustomFolder && !matchesCustomSubject) return false;
      }

      // Subject filter
      if (selectedSubjectKey !== 'All') {
        if (selectedSubjectKey.startsWith('folder:')) {
          const fname = selectedSubjectKey.slice(7);
          if (p.folderName !== fname) return false;
        } else if (activeSubject) {
          const matchByKey = p.subjectKey === activeSubject.key;
          const matchByLegacyFolder =
            !p.subjectKey && p.folderName.toLowerCase() === activeSubject.nameEn.toLowerCase();
          if (!matchByKey && !matchByLegacyFolder) return false;
        }
      }

      // Chapter filter
      if (selectedChapterId !== 'All' && p.chapterId !== selectedChapterId) return false;

      if (q) {
        const hay = `${p.title} ${p.fileName} ${p.folderName} ${p.chapterName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [myPdfs, selectedExam, selectedSubjectKey, selectedChapterId, search, visibleSubjects, activeSubject, customFolderNames]);

  if (!profile) return null;

  const openUploadDialog = () => {
    if (activeSubject) {
      setUploadSubjectKey(activeSubject.key);
      setUploadFolder(activeSubject.nameEn);
      setUploadChapterId(selectedChapterId !== 'All' ? selectedChapterId : '');
    } else if (selectedSubjectKey.startsWith('folder:')) {
      setUploadSubjectKey('');
      setUploadFolder(selectedSubjectKey.slice(7));
      setUploadChapterId('');
    } else if (resolvedSubjects.length > 0) {
      setUploadSubjectKey(resolvedSubjects[0].key);
      setUploadFolder(resolvedSubjects[0].nameEn);
      setUploadChapterId('');
    } else {
      setUploadSubjectKey('');
      setUploadFolder(customFolderNames[0] || 'General');
      setUploadChapterId('');
    }
    setShowUploadPanel((v) => !v);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setNotice('');
    try {
      const targetSubj = resolvedSubjects.find((s) => s.key === uploadSubjectKey);
      const chap = uploadChapters.find((c) => c.id === uploadChapterId);
      const folderName = targetSubj ? targetSubj.nameEn : uploadFolder || 'General';
      const synced = await uploadPdfFile(
        profile.uid,
        folderName,
        file.name.replace(/\.pdf$/i, ''),
        file,
        {
          subjectKey: targetSubj?.key || '',
          chapterId: chap?.id || '',
          chapterName: chap?.name || '',
        }
      );
      setNotice(
        synced
          ? `Uploaded "${file.name}" to cloud & offline cache.`
          : `Saved "${file.name}" locally in offline cache. Enable Firebase Storage rules for cloud PDF backup.`
      );
      setShowUploadPanel(false);
    } finally {
      setBusy(false);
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
    setNotice('PDF file is not available for download on this device yet.');
  };

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await addPdfFolder(profile.uid, newFolderName.trim());
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renaming || !renameVal.trim()) return;
    await renamePdfFile(profile.uid, renaming.id, renameVal.trim());
    setRenaming(null);
    setRenameVal('');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#788195] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PDFs, folders, or chapters..."
            className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewFolder(!showNewFolder)}
            className="px-3.5 min-h-[42px] rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#172554] inline-flex items-center gap-1.5"
          >
            <FolderPlus className="w-4 h-4" />
            New Folder
          </button>
          <button
            onClick={openUploadDialog}
            className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Upload PDF
          </button>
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

      {/* New Custom Folder */}
      {showNewFolder && (
        <form onSubmit={handleAddFolder} className="rounded-2xl bg-white border border-slate-200 p-4 flex gap-2">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Custom folder name (e.g. Current Affairs 2026)"
            className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            required
          />
          <button type="submit" className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium">
            Create
          </button>
        </form>
      )}

      {/* Upload PDF Destination Panel */}
      {showUploadPanel && (
        <div className="rounded-2xl bg-white border border-[#C6DAFF] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#172554]">Upload PDF to Folder</h3>
            <button onClick={() => setShowUploadPanel(false)} className="text-[#788195]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#788195] mb-1">Subject / Folder</label>
              <select
                value={uploadSubjectKey ? `subj:${uploadSubjectKey}` : `fld:${uploadFolder}`}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith('subj:')) {
                    const key = val.slice(5);
                    setUploadSubjectKey(key);
                    const s = resolvedSubjects.find((r) => r.key === key);
                    setUploadFolder(s?.nameEn || 'General');
                    setUploadChapterId('');
                  } else {
                    setUploadSubjectKey('');
                    setUploadFolder(val.slice(4));
                    setUploadChapterId('');
                  }
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
              >
                {resolvedSubjects.map((s) => (
                  <option key={s.key} value={`subj:${s.key}`}>
                    {formatSubjectLabel(s, displayMode)}
                  </option>
                ))}
                {customFolderNames.map((f) => (
                  <option key={`fld:${f}`} value={`fld:${f}`}>
                    {f} (Custom Folder)
                  </option>
                ))}
                {resolvedSubjects.length === 0 && customFolderNames.length === 0 && (
                  <option value="fld:General">General</option>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#788195] mb-1">Link Chapter (optional)</label>
              <select
                value={uploadChapterId}
                disabled={!uploadSubjectKey || uploadChapters.length === 0}
                onChange={(e) => setUploadChapterId(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs disabled:opacity-50"
              >
                <option value="">No specific chapter</option>
                {uploadChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="w-full min-h-[44px] rounded-xl bg-[#172554] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            {busy ? 'Uploading...' : 'Choose PDF File'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => void handleUpload(e)}
            />
          </label>
        </div>
      )}

      {/* Level 1: Exam Filter */}
      {selectedExams.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#788195]">Exam</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {['All', ...selectedExams, ...(customFolderNames.length > 0 ? ['Custom'] : [])].map((exam) => (
              <button
                key={exam}
                onClick={() => {
                  setSelectedExam(exam);
                  setSelectedSubjectKey('All');
                  setSelectedChapterId('All');
                }}
                className={`px-3 min-h-[34px] rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                  selectedExam === exam
                    ? 'bg-[#172554] text-white border-[#172554]'
                    : 'bg-white text-[#788195] border-slate-200'
                }`}
              >
                {exam}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Level 2: Deduplicated Subject / Folder Row */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#788195]">
          Subject &amp; Folders
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setSelectedSubjectKey('All');
              setSelectedChapterId('All');
            }}
            className={`px-3.5 min-h-[38px] rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 ${
              selectedSubjectKey === 'All'
                ? 'bg-[#172554] text-white border-[#172554]'
                : 'bg-white text-[#788195] border-slate-200'
            }`}
          >
            All ({filteredPdfs.length})
          </button>

          {visibleSubjects.map((subj) => {
            const count = myPdfs.filter(
              (p) =>
                p.subjectKey === subj.key ||
                (!p.subjectKey && p.folderName.toLowerCase() === subj.nameEn.toLowerCase())
            ).length;
            const active = selectedSubjectKey === subj.key;
            return (
              <button
                key={subj.key}
                onClick={() => {
                  setSelectedSubjectKey(subj.key);
                  setSelectedChapterId('All');
                }}
                className={`px-3.5 min-h-[38px] rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#172554] text-white border-[#172554]'
                    : 'bg-white text-[#172033] border-slate-200'
                }`}
              >
                <Folder className="w-3.5 h-3.5 opacity-75" />
                {formatSubjectLabel(subj, displayMode)}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}

          {customFolderNames.map((fname) => {
            const count = myPdfs.filter((p) => p.folderName === fname).length;
            const active = selectedSubjectKey === `folder:${fname}`;
            return (
              <button
                key={`folder:${fname}`}
                onClick={() => {
                  setSelectedSubjectKey(`folder:${fname}`);
                  setSelectedChapterId('All');
                }}
                className={`px-3.5 min-h-[38px] rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#172554] text-white border-[#172554]'
                    : 'bg-white text-[#172033] border-slate-200'
                }`}
              >
                <Folder className="w-3.5 h-3.5 opacity-75" />
                {fname}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level 3: Shared Subject Mapping & Chapter Filter */}
      {activeSubject && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#788195]">
          <span>
            Mapped exams: <span className="text-[#172033] font-medium">{activeSubject.mappedExams.join(' · ')}</span>
          </span>
          {activeChapters.length > 0 && (
            <div className="flex items-center gap-2">
              <span>Chapter:</span>
              <select
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#172033]"
              >
                <option value="All">All Chapters</option>
                {activeChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* File List */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        {filteredPdfs.length === 0 ? (
          <p className="text-xs text-[#788195] py-6 text-center">
            No PDFs here yet. Tap Upload PDF to link notes or books to a subject or chapter.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPdfs.map((pdf) => (
              <div key={pdf.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  onClick={() => void handleOpenPdf(pdf)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#172033] truncate">{pdf.title}</div>
                    <div className="text-xs text-[#788195] truncate">
                      {pdf.folderName}
                      {pdf.chapterName ? ` · ${pdf.chapterName}` : ''}
                      {' · '}
                      {formatBytes(pdf.sizeBytes)} · {pdf.cloudSynced ? 'Cloud synced' : 'Local cache'}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => void handleDownloadPdf(pdf)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:text-[#172554] hover:bg-slate-100"
                    aria-label="Download PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setRenaming(pdf);
                      setRenameVal(pdf.title);
                    }}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:bg-slate-100"
                    aria-label="Rename PDF"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => void deletePdfFile(profile.uid, pdf)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600"
                    aria-label="Delete PDF"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rename Modal */}
      {renaming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <form onSubmit={handleRenameSubmit} className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="font-display text-base font-bold text-[#172554]">Rename PDF</h3>
            <input
              type="text"
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenaming(null)}
                className="px-4 min-h-[40px] rounded-xl border border-slate-200 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 min-h-[40px] rounded-xl bg-[#172554] text-white text-xs font-medium">
                Rename
              </button>
            </div>
          </form>
        </div>
      )}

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
