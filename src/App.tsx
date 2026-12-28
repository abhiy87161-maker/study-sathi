import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Home,
  LayoutGrid,
  Settings,
  Users,
} from 'lucide-react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { OfflineBanner } from './components/OfflineBanner';
import { useNativeAndroid } from './hooks/useNativeAndroid';
import { HomeView } from './components/HomeView';
import { PersonalDashboard } from './components/PersonalDashboard';
import { StudyTimerView } from './components/StudyTimerView';
import { TodoListView } from './components/TodoListView';
import { MockTestView } from './components/MockTestView';
import { AttendanceView } from './components/AttendanceView';
import { LibraryFeesView } from './components/LibraryFeesView';
import { RevisionTrackerView } from './components/RevisionTrackerView';
import { PdfLibraryView } from './components/PdfLibraryView';
import { ReportsView } from './components/ReportsView';
import { TogetherView } from './components/TogetherView';
import { ChatView } from './components/ChatView';
import { ExamTargetsView } from './components/ExamTargetsView';
import { SyllabusTrackerView } from './components/SyllabusTrackerView';
import { PrivateNotesView } from './components/PrivateNotesView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { ApkGuideView } from './components/ApkGuideView';
import { MoreView } from './components/MoreView';
import { AppRoute } from './types/models';

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: 'Study Sathi',
  reports: 'Reports',
  together: 'Together',
  more: 'More',
  'dashboard-me': 'My Dashboard',
  'dashboard-partner': 'Partner Dashboard',
  timer: 'Study Timer',
  todos: 'Daily To-Do List',
  mocks: 'Mock Test Tracker',
  attendance: 'Library Attendance',
  pdfs: 'PDF Library',
  revisions: 'Revision Tracker',
  fees: 'Library Fees',
  chat: 'Private Chat',
  settings: 'Settings',
  exams: 'Exam Targets',
  syllabus: 'Syllabus Tracker',
  'apk-guide': 'Android APK & Setup',
  notifications: 'Notifications',
  'private-notes': 'Private Notes',
};

const PRIMARY_TABS: { id: AppRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'together', label: 'Together', icon: Users },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

function AppShell() {
  const { authReady, user, profile, needsOnboarding, unreadNotifCount } = useStudy();
  const [route, setRoute] = useState<AppRoute>('home');

  useNativeAndroid(route, setRoute);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <img src="/pwa-192x192.png" alt="Study Sathi" className="w-14 h-14 rounded-2xl shadow-sm" />
          <div className="text-sm font-medium text-[#788195]">Loading Study Sathi...</div>
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified || needsOnboarding || !profile) {
    return <AuthScreen />;
  }

  const isPrimaryTab = PRIMARY_TABS.some((t) => t.id === route);

  const renderContent = () => {
    switch (route) {
      case 'home':
        return <HomeView onNavigate={setRoute} />;
      case 'reports':
        return <ReportsView />;
      case 'together':
        return <TogetherView onNavigate={setRoute} />;
      case 'more':
        return <MoreView onNavigate={setRoute} />;
      case 'dashboard-me':
        return (
          <PersonalDashboard
            mode="me"
            onSwitch={(m) => setRoute(m === 'me' ? 'dashboard-me' : 'dashboard-partner')}
            onNavigate={setRoute}
          />
        );
      case 'dashboard-partner':
        return (
          <PersonalDashboard
            mode="partner"
            onSwitch={(m) => setRoute(m === 'me' ? 'dashboard-me' : 'dashboard-partner')}
            onNavigate={setRoute}
          />
        );
      case 'timer':
        return <StudyTimerView onNavigate={setRoute} />;
      case 'todos':
        return <TodoListView onNavigate={setRoute} />;
      case 'mocks':
        return <MockTestView />;
      case 'attendance':
        return <AttendanceView />;
      case 'pdfs':
        return <PdfLibraryView />;
      case 'revisions':
        return <RevisionTrackerView />;
      case 'fees':
        return <LibraryFeesView />;
      case 'chat':
        return <ChatView />;
      case 'exams':
        return <ExamTargetsView onNavigate={setRoute} />;
      case 'syllabus':
        return <SyllabusTrackerView onNavigate={setRoute} />;
      case 'private-notes':
        return <PrivateNotesView />;
      case 'notifications':
        return <NotificationsView />;
      case 'settings':
        return <SettingsView onNavigate={setRoute} />;
      case 'apk-guide':
        return <ApkGuideView />;
      default:
        return <HomeView onNavigate={setRoute} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#172033] flex flex-col">
      <OfflineBanner />

      {/* Compact Sticky Header (<= 56px) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {!isPrimaryTab ? (
            <button
              onClick={() => setRoute('home')}
              aria-label="Back to Home"
              className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-xl text-[#172554] hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button onClick={() => setRoute('home')} className="shrink-0" aria-label="Study Sathi Home">
              <img src="/pwa-192x192.png" alt="Study Sathi" className="w-8 h-8 rounded-lg" />
            </button>
          )}
          <span className="font-display text-base font-bold tracking-tight text-[#172554] truncate whitespace-nowrap">
            {ROUTE_TITLES[route]}
          </span>
        </div>

        {/* Desktop navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#788195]">
          {PRIMARY_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRoute(tab.id)}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                route === tab.id ? 'text-[#172554] font-semibold' : 'hover:text-[#172554]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setRoute('notifications')}
            aria-label="Notifications"
            className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#172554] hover:bg-slate-100"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#DB2777] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadNotifCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setRoute('settings')}
            aria-label="Settings"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#172554] hover:bg-slate-100"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 pt-5 pb-24 lg:pb-12">
        {renderContent()}
      </main>

      {/* 4-Tab Mobile Bottom Navigation (Home, Reports, Together, More) */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-4 h-16 pb-safe"
      >
        {PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setRoute(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                active ? 'text-[#172554]' : 'text-[#788195]'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" />
              <span className={`text-[11px] mt-1 ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyProvider>
        <AppShell />
      </StudyProvider>
    </ErrorBoundary>
  );
}
