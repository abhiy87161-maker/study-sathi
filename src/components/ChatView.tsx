import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Send, Wifi } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { sendChatMessage } from '../firebase/firestoreService';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { formatTimestampTime } from '../utils/date';
import { AvatarBadge } from './AvatarBadge';

export function ChatView() {
  const { profile, partnerProfile, chatMessages, pairId } = useStudy();
  const isOnline = useOnlineStatus();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  if (!profile) return null;

  if (!pairId || !partnerProfile) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center">
        <h2 className="font-display text-lg font-bold text-[#172554]">Private Chat</h2>
        <p className="mt-2 text-sm text-[#788195]">Connect Abhishek and Amrisha through Partner Invitation in Settings to start messaging.</p>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msg = text.trim();
    setText('');
    setSending(true);
    try {
      await sendChatMessage(pairId, profile.uid, profile.displayName, msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200 flex flex-col h-[calc(100vh-200px)] min-h-[460px] overflow-hidden">
      {/* Chat Header */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarBadge name={partnerProfile.displayName} persona={partnerProfile.persona} photoURL={partnerProfile.photoURL} size="sm" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#172554] truncate">{partnerProfile.displayName}</div>
            <div className="text-[11px] text-[#788195]">
              {partnerProfile.liveStatus.isStudying
                ? `Studying ${partnerProfile.liveStatus.subject}`
                : isOnline
                  ? 'Cloud synced private chat'
                  : 'Offline — queued locally'}
            </div>
          </div>
        </div>
        <Wifi className={`w-4 h-4 ${isOnline ? 'text-emerald-600' : 'text-amber-500'}`} />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8F9FC]/60">
        {chatMessages.length === 0 ? (
          <div className="text-center text-xs text-[#788195] py-10">
            No messages yet. Say hello to {partnerProfile.displayName}.
          </div>
        ) : (
          chatMessages.map((m) => {
            const isMine = m.senderId === profile.uid;
            return (
              <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                    isMine
                      ? 'bg-[#172554] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-[#172033] rounded-bl-sm'
                  }`}
                >
                  <div className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</div>
                  <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${isMine ? 'text-slate-300' : 'text-[#788195]'}`}>
                    <span>{formatTimestampTime(m.clientTimeMs)}</span>
                    {isMine && (m.status === 'read' ? <CheckCheck className="w-3 h-3 text-[#93C5FD]" /> : <Check className="w-3 h-3" />)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Nearby Offline Note */}
      <div className="px-4 py-1.5 bg-[#F8F9FC] border-t border-slate-100 text-[11px] text-[#788195] text-center">
        Messages sync online and queue locally offline. Distant offline chat is not supported without internet; nearby Bluetooth/Wi-Fi Direct requires the native Android APK plugin.
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          maxLength={2000}
          className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#356AE6]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#172554] text-white flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
