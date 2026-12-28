import React, { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { updatePrivateNotes } from '../firebase/firestoreService';

export function PrivateNotesView() {
  const { profile, user, privateData } = useStudy();
  const [notes, setNotes] = useState(privateData?.privateNotes || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNotes(privateData?.privateNotes || '');
  }, [privateData?.privateNotes]);

  if (!profile) return null;

  const handleSave = async () => {
    setBusy(true);
    setSavedMsg('');
    try {
      await updatePrivateNotes(profile.uid, user?.email || '', notes);
      setSavedMsg('Private notes saved securely.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#172554]">Private Notes</h2>
          <p className="text-xs text-[#788195] mt-0.5 flex items-center gap-1">
            <Lock className="w-3.5 h-3.5" /> Stored in an isolated owner-only record. Your partner cannot read this.
          </p>
        </div>
        <button
          disabled={busy}
          onClick={() => void handleSave()}
          className="px-4 min-h-[40px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          {busy ? 'Saving...' : 'Save'}
        </button>
      </div>

      <textarea
        rows={14}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Write personal reminders, exam strategy, or confidential notes..."
        className="w-full rounded-2xl border border-slate-200 p-4 text-sm leading-relaxed focus:outline-none focus:border-[#356AE6]"
      />
      {savedMsg && <p className="text-xs text-emerald-700 font-medium">{savedMsg}</p>}
    </div>
  );
}
