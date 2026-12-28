import React from 'react';
import { Bell, Check, Trash2 } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { clearNotification, markNotificationRead } from '../firebase/firestoreService';

export function NotificationsView() {
  const { profile, notifications } = useStudy();
  if (!profile) return null;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-[#172554]">Notifications</h2>
        <span className="text-xs text-[#788195]">{notifications.filter((n) => !n.read).length} unread</span>
      </div>

      {notifications.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#788195] flex flex-col items-center gap-2">
          <Bell className="w-6 h-6 opacity-40" />
          <span>You&apos;re all caught up.</span>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {notifications.map((n) => (
            <div key={n.id} className={`py-3.5 flex items-start justify-between gap-3 ${n.read ? 'opacity-70' : ''}`}>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#172033]">{n.title}</div>
                <div className="text-xs text-[#788195] mt-0.5">{n.body}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!n.read && (
                  <button
                    onClick={() => void markNotificationRead(profile.uid, n.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#356AE6] hover:bg-[#EAF1FF]"
                    aria-label="Mark read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => void clearNotification(profile.uid, n.id)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#788195] hover:text-red-600"
                  aria-label="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
