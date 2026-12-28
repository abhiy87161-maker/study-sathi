export type Persona = 'abhishek' | 'amrisha' | 'member';
export type ThemeAccent = 'blue' | 'pink' | 'navy';
export type StudyLanguage = 'English' | 'Hindi';

export interface LiveStatus {
  isStudying: boolean;
  isPaused: boolean;
  isOnBreak: boolean;
  subject: string;
  taskTitle: string;
  startedAtMs: number;
  accumulatedSec: number;
  activeTaskId?: string;
}

export interface NotificationPrefs {
  partnerStudying: boolean;
  partnerTargetDone: boolean;
  dailyReminder: boolean;
  pendingTasks: boolean;
  revisionReminders: boolean;
  feeDueDate: boolean;
  weeklyReport: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  persona: Persona;
  photoURL?: string;
  partnerCode: string;
  partnerUid?: string;
  partnerName?: string;
  partnerInviteId?: string;
  dailyTargetMinutes: number;
  studyLanguage: StudyLanguage;
  themeAccent: ThemeAccent;
  selectedExams: string[];
  customSubjects: string[];
  teachingStream?: 'math_science' | 'social_studies';
  optionalLanguages?: string[];
  bankingLanguage?: 'English' | 'Hindi';
  subjectDisplayMode?: 'English' | 'Hindi' | 'Bilingual';
  shareFinancials: boolean;
  sharePrivateNotes: boolean;
  shareMockTests: boolean;
  shareTodos: boolean;
  shareRevisions: boolean;
  shareAttendance: boolean;
  todayDate: string;
  todayStudySeconds: number;
  streakDays: number;
  liveStatus: LiveStatus;
  notificationPrefs: NotificationPrefs;
  isOnline: boolean;
  lastSeenMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  privateNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PartnerInvite {
  id: string;
  fromUid: string;
  fromName: string;
  fromPersona: Persona;
  fromCode: string;
  toUid: string;
  toName: string;
  toCode: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TodoItem {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  date: string;
  completed: boolean;
  timeSpentSeconds: number;
  carriedFromDate?: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  ownerId: string;
  subject: string;
  subjectKey?: string;
  chapterId?: string;
  chapterName?: string;
  taskId?: string;
  taskTitle?: string;
  startTimeMs: number;
  endTimeMs: number;
  durationSeconds: number;
  breakDurationSeconds: number;
  date: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusChapterProgress {
  id: string;
  ownerId: string;
  subjectKey: string;
  chapterName: string;
  chapterNameHi?: string;
  completed: boolean;
  completedTopics: string[];
  customTopics: string[];
  timeSpentSeconds: number;
  nextRevisionDate: string;
  notes: string;
  isCustom: boolean;
  hidden?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MistakeEntry {
  question: string;
  correctAnswer: string;
  weakTopic: string;
  reason: string;
  reviseTopic: string;
}

export interface SubjectScoreBreakdown {
  subject: string;
  correct: number;
  wrong: number;
  skipped: number;
  marks: number;
}

export interface MockTest {
  id: string;
  ownerId: string;
  examName: string;
  mockName: string;
  testDate: string;
  platform: string;
  totalMarks: number;
  obtainedMarks: number;
  totalQuestions: number;
  correctQuestions: number;
  wrongQuestions: number;
  skippedQuestions: number;
  timeTakenMinutes: number;
  accuracyPercent: number;
  analysisCompleted: boolean;
  weakTopics: string;
  mistakeNotes: string;
  mistakeEntries?: MistakeEntry[];
  subjectBreakdown?: SubjectScoreBreakdown[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RevisionItem {
  id: string;
  ownerId: string;
  subject: string;
  chapter: string;
  topic: string;
  revisionDate: string;
  revisionNumber: number;
  nextRevisionDate: string;
  confidence: 'Low' | 'Medium' | 'High';
  completed: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Partial';
  entryTime: string;
  exitTime: string;
  hours: number;
  reason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LibraryFee {
  id: string;
  ownerId: string;
  monthKey: string;
  monthlyFee: number;
  amountPaid: number;
  remainingAmount: number;
  dueDate: string;
  paymentDate: string;
  status: 'Paid' | 'Unpaid' | 'Partial';
  paymentMethod: string;
  receiptName: string;
  receiptUrl: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PdfFolder {
  id: string;
  ownerId: string;
  name: string;
  isCustom: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PdfFile {
  id: string;
  ownerId: string;
  folderName: string;
  subjectKey?: string;
  chapterId?: string;
  chapterName?: string;
  title: string;
  fileName: string;
  sizeBytes: number;
  storagePath: string;
  downloadUrl: string;
  cloudSynced: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  pairId: string;
  senderId: string;
  senderName: string;
  text: string;
  status: 'sent' | 'delivered' | 'read';
  clientTimeMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyChallenge {
  id: string;
  pairId: string;
  createdBy: string;
  title: string;
  targetHours: number;
  weekStart: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  ownerId: string;
  type: 'partner' | 'target' | 'revision' | 'fee' | 'todo' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppRoute =
  | 'home'
  | 'reports'
  | 'together'
  | 'more'
  | 'dashboard-me'
  | 'dashboard-partner'
  | 'timer'
  | 'todos'
  | 'mocks'
  | 'attendance'
  | 'pdfs'
  | 'revisions'
  | 'fees'
  | 'chat'
  | 'settings'
  | 'exams'
  | 'syllabus'
  | 'apk-guide'
  | 'notifications'
  | 'private-notes';
