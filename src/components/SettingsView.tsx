import React, { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  LogOut,
  Unlink,
  UserPlus,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  respondToPartnerInvite,
  sendPartnerInviteByCode,
  unlinkPartner,
  updateUserProfileFields,
  uploadProfileAvatar,
} from '../firebase/firestoreService';
import { AppRoute, NotificationPrefs, ThemeAccent } from '../types/models';
import { exportAllRecordsCsv } from '../utils/export';
import { AvatarBadge } from './AvatarBadge';
import { PWAInstallButton } from './PWAInstallButton';

export function SettingsView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const {
    profile,
    partnerProfile,
    incomingInvites,
    outgoingInvites,
    mySessions,
    myTodos,
    myMocks,
    myRevisions,
    myAttendance,
    myFees,
    changeAccountPassword,
    logout,
  } = useStudy();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [dailyTargetHours, setDailyTargetHours] = useState(
    String(Math.round(((profile?.dailyTargetMinutes || 360) / 60) * 10) / 10)
  );
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!profile) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProfileMsg('');
    try {
      const targetMin = Math.max(30, Math.min(1080, Math.round((Number(dailyTargetHours) || 6) * 60)));
      await updateUserProfileFields(profile.uid, {
        displayName: displayName.trim() || profile.displayName,
        dailyTargetMinutes: targetMin,
      });
      setProfileMsg('Profile saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileMsg('');
    try {
      await uploadProfileAvatar(profile.uid, file);
      setProfileMsg('Profile photo updated.');
    } catch {
      setProfileMsg('Could not upload photo yet. Enable Firebase Storage rules in Console to store images.');
    }
    e.target.value = '';
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(profile.partnerCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteMsg('');
    setBusy(true);
    try {
      const res = await sendPartnerInviteByCode(profile, inviteCodeInput);
      setInviteMsg(res.message);
      if (res.ok) setInviteCodeInput('');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    if (newPassword.length < 6) {
      setPwMsg('Password must be at least 6 characters.');
      return;
    }
    try {
      await changeAccountPassword(newPassword);
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : 'Unable to change password.');
    }
  };

  const toggleNotif = (key: keyof NotificationPrefs) => {
    const next = { ...profile.notificationPrefs, [key]: !profile.notificationPrefs[key] };
    void updateUserProfileFields(profile.uid, { notificationPrefs: next });
  };

  const pendingIncoming = incomingInvites.filter((i) => i.status === 'pending');
  const pendingOutgoing = outgoingInvites.filter((i) => i.status === 'pending');

  return (
    <div className="space-y-5">
      {/* Profile Settings */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <AvatarBadge name={profile.displayName} persona={profile.persona} photoURL={profile.photoURL} size="lg" />
            <label
              title="Change profile photo"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#172554] text-white flex items-center justify-center cursor-pointer shadow-xs"
            >
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleAvatarUpload(e)} />
            </label>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#172554]">{profile.displayName}</h2>
            <p className="text-xs text-[#788195]">Study Partner ID: <span className="font-mono font-semibold text-[#172554]">{profile.partnerCode}</span></p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#788195] mb-1">Display Name</label>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" required />
          </div>
          <div>
            <label className="block text-xs text-[#788195] mb-1">Daily Study Target (hours)</label>
            <input type="number" step="0.5" min="0.5" max="18" value={dailyTargetHours} onChange={(e) => setDailyTargetHours(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm tabular-nums" />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#788195] mb-1.5">Theme Accent</label>
          <div className="flex gap-2">
            {([
              { id: 'blue', label: 'Soft Blue (Abhishek)' },
              { id: 'pink', label: 'Soft Pink (Amrisha)' },
              { id: 'navy', label: 'Classic Navy' },
            ] as { id: ThemeAccent; label: string }[]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void updateUserProfileFields(profile.uid, { themeAccent: t.id, persona: t.id === 'pink' ? 'amrisha' : t.id === 'blue' ? 'abhishek' : 'member' })}
                className={`px-3 min-h-[38px] rounded-xl text-xs font-medium border ${
                  profile.themeAccent === t.id ? 'bg-[#172554] text-white border-[#172554]' : 'border-slate-200 text-[#788195]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy} className="px-5 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium">
            Save Profile
          </button>
          {profileMsg && <span className="text-xs text-emerald-700">{profileMsg}</span>}
        </div>
      </form>

      {/* Partner Connection */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <h2 className="font-display text-sm font-semibold text-[#172554]">Study Partner Connection</h2>

        <div className="rounded-xl bg-[#F8F9FC] p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#788195]">Your invitation code</div>
            <div className="font-mono text-lg font-bold tracking-wider text-[#172554]">{profile.partnerCode}</div>
          </div>
          <button onClick={() => void handleCopyCode()} className="px-3.5 min-h-[38px] rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#172554] inline-flex items-center gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {partnerProfile ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#172554]">Connected with {partnerProfile.displayName}</div>
              <div className="text-xs text-emerald-800">Real-time sync active · Owner-only edit rules enforced</div>
            </div>
            <button onClick={() => void unlinkPartner(profile.uid)} className="px-3 min-h-[38px] rounded-xl bg-white border border-slate-200 text-xs text-rose-700 inline-flex items-center gap-1">
              <Unlink className="w-3.5 h-3.5" /> Unlink
            </button>
          </div>
        ) : (
          <form onSubmit={handleSendInvite} className="space-y-2.5">
            <label className="block text-xs text-[#788195]">Enter partner&apos;s Study Partner ID to invite</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                placeholder="SS-XXXXXX"
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono uppercase"
                required
              />
              <button type="submit" disabled={busy} className="px-4 min-h-[42px] rounded-xl bg-[#172554] text-white text-xs font-medium inline-flex items-center gap-1.5">
                <UserPlus className="w-4 h-4" /> Invite
              </button>
            </div>
            {inviteMsg && <p className="text-xs text-[#172554]">{inviteMsg}</p>}
          </form>
        )}

        {/* Incoming invites requiring approval */}
        {pendingIncoming.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-[#172554]">Incoming Invitations</div>
            {pendingIncoming.map((inv) => (
              <div key={inv.id} className="rounded-xl border border-[#C6DAFF] bg-[#EAF1FF]/50 p-3 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-semibold text-[#172554]">{inv.fromName}</span> ({inv.fromCode}) wants to connect.
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => void respondToPartnerInvite(inv, 'accepted', profile)} className="px-3 min-h-[34px] rounded-lg bg-[#172554] text-white text-xs font-medium">
                    Approve
                  </button>
                  <button onClick={() => void respondToPartnerInvite(inv, 'declined', profile)} className="px-3 min-h-[34px] rounded-lg border border-slate-200 bg-white text-xs text-[#788195]">
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {pendingOutgoing.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-[#788195]">Sent Invitations</div>
            {pendingOutgoing.map((inv) => (
              <div key={inv.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs">
                <span>Waiting for <strong>{inv.toName}</strong> ({inv.toCode}) to approve</span>
                <button onClick={() => void respondToPartnerInvite(inv, 'cancelled', profile)} className="text-rose-600 font-medium">Cancel</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy & Sharing Controls */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#172554]">Partner Privacy Controls</h2>
        <p className="text-xs text-[#788195]">Choose which sections your linked partner can view (read-only). Private notes are always hidden.</p>
        {[
          { key: 'shareTodos' as const, label: 'Share Daily To-Do List' },
          { key: 'shareMockTests' as const, label: 'Share Mock Test Tracker' },
          { key: 'shareRevisions' as const, label: 'Share Revision Tracker' },
          { key: 'shareAttendance' as const, label: 'Share Library Attendance' },
          { key: 'shareFinancials' as const, label: 'Share Library Fees (Financial)' },
        ].map((item) => (
          <label key={item.key} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0 text-sm cursor-pointer">
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={!!profile[item.key]}
              onChange={() => void updateUserProfileFields(profile.uid, { [item.key]: !profile[item.key] })}
              className="w-4 h-4 accent-[#172554]"
            />
          </label>
        ))}
      </div>

      {/* Notifications */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#172554]">Notification Controls</h2>
        {[
          { key: 'partnerStudying' as const, label: 'Partner starts studying' },
          { key: 'partnerTargetDone' as const, label: 'Partner completes daily target' },
          { key: 'dailyReminder' as const, label: 'Daily study reminders' },
          { key: 'pendingTasks' as const, label: 'Pending To-Do reminders' },
          { key: 'revisionReminders' as const, label: 'Revision reminders' },
          { key: 'feeDueDate' as const, label: 'Library fee due date' },
          { key: 'weeklyReport' as const, label: 'Weekly report summary' },
        ].map((item) => (
          <label key={item.key} className="flex items-center justify-between py-1.5 text-sm cursor-pointer">
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={!!profile.notificationPrefs[item.key]}
              onChange={() => toggleNotif(item.key)}
              className="w-4 h-4 accent-[#172554]"
            />
          </label>
        ))}
      </div>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#172554]">Change Password</h2>
        <div className="flex gap-2">
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (6+ chars)" className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm" />
          <button type="submit" className="px-4 min-h-[42px] rounded-xl border border-slate-200 text-xs font-medium text-[#172554]">Update</button>
        </div>
        {pwMsg && <p className="text-xs text-[#788195]">{pwMsg}</p>}
      </form>

      {/* Install, Backup & Logout */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#172554]">App &amp; Data Backup</h2>
        <PWAInstallButton />
        <button
          onClick={() => exportAllRecordsCsv(profile, mySessions, myTodos, myMocks, myRevisions, myAttendance, myFees)}
          className="w-full min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-[#172554] inline-flex items-center justify-center gap-2 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Export All Records (CSV Backup)
        </button>
        <button
          onClick={() => onNavigate('apk-guide')}
          className="w-full min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-[#172554] hover:bg-slate-50"
        >
          Android APK Build &amp; Setup Instructions
        </button>
        <button
          onClick={() => void logout()}
          className="w-full min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 text-sm font-medium text-rose-700 inline-flex items-center justify-center gap-2 hover:bg-rose-100"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    </div>
  );
}
