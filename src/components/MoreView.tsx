import React from 'react';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  MessageCircle,
  Receipt,
  RefreshCw,
  Settings,
  Smartphone,
} from 'lucide-react';
import { AppRoute } from '../types/models';

const MENU_ITEMS: { route: AppRoute; title: string; subtitle: string; icon: React.FC<{ className?: string }> }[] = [
  { route: 'timer', title: 'Study Timer', subtitle: 'Timestamp-accurate sessions & breaks', icon: Clock },
  { route: 'todos', title: 'Daily To-Do List', subtitle: 'Abhishek & Amrisha task lists', icon: CheckSquare },
  { route: 'mocks', title: 'Mock Test Tracker', subtitle: 'Manual scores & mistake notebook', icon: BookOpen },
  { route: 'attendance', title: 'Library Attendance', subtitle: 'Monthly calendar & hours', icon: CalendarCheck },
  { route: 'pdfs', title: 'PDF Library', subtitle: 'Subject folders & offline cache', icon: FileText },
  { route: 'revisions', title: 'Revision Tracker', subtitle: 'Spaced revision schedule', icon: RefreshCw },
  { route: 'fees', title: 'Library Fees', subtitle: 'Private monthly fee & receipt tracker', icon: Receipt },
  { route: 'chat', title: 'Private Chat', subtitle: 'Direct messaging between partners', icon: MessageCircle },
  { route: 'exams', title: 'Exam Targets', subtitle: 'SSC, Banking, Railway, Teaching & Language', icon: GraduationCap },
  { route: 'syllabus', title: 'Syllabus Tracker', subtitle: 'Chapter-wise progress, topics & linked PDFs', icon: Layers },
  { route: 'private-notes', title: 'Private Notes', subtitle: 'Owner-only confidential notes', icon: Lock },
  { route: 'notifications', title: 'Notifications', subtitle: 'Activity & reminder feed', icon: Bell },
  { route: 'settings', title: 'Settings & Backup', subtitle: 'Partner code, privacy, CSV export', icon: Settings },
  { route: 'apk-guide', title: 'Android APK & Setup Guide', subtitle: 'Install guide, Capacitor APK & QA checklist', icon: Smartphone },
];

export function MoreView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
      {MENU_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.route}
            onClick={() => onNavigate(item.route)}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8F9FC] transition-colors text-left min-h-[60px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#F8F9FC] text-[#172554] flex items-center justify-center shrink-0">
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#172033] truncate">{item.title}</div>
                <div className="text-xs text-[#788195] truncate">{item.subtitle}</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#788195] shrink-0" />
          </button>
        );
      })}
    </div>
  );
}
