import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import {
  AppNotification,
  AttendanceRecord,
  ChatMessage,
  LibraryFee,
  MockTest,
  PartnerInvite,
  PdfFile,
  PdfFolder,
  Persona,
  RevisionItem,
  StudySession,
  SyllabusChapterProgress,
  TodoItem,
  UserPrivate,
  UserProfile,
  WeeklyChallenge,
} from '../types/models';
import { ResolvedSubject, resolveExamSubjects } from '../data/examCatalog';
import {
  DEFAULT_LIVE_STATUS,
  createNotification,
  createOrEnsureUserProfile,
  finalizeAcceptedPartnerLink,
  markMessageRead,
  saveStudySession,
  updateLiveStudyStatus,
} from '../firebase/firestoreService';
import { getLocalDateKey, getPairId, shiftDateKey } from '../utils/date';

interface LocalTimerState {
  phase: 'idle' | 'studying' | 'paused' | 'break';
  subject: string;
  subjectKey: string;
  chapterId: string;
  chapterName: string;
  taskId: string;
  taskTitle: string;
  sessionStartMs: number;
  segmentStartMs: number;
  accumulatedStudySec: number;
  accumulatedBreakSec: number;
  breakSegmentStartMs: number;
}

const DEFAULT_TIMER: LocalTimerState = {
  phase: 'idle',
  subject: '',
  subjectKey: '',
  chapterId: '',
  chapterName: '',
  taskId: '',
  taskTitle: '',
  sessionStartMs: 0,
  segmentStartMs: 0,
  accumulatedStudySec: 0,
  accumulatedBreakSec: 0,
  breakSegmentStartMs: 0,
};

interface StudyContextValue {
  user: User | null;
  authReady: boolean;
  needsOnboarding: boolean;
  profile: UserProfile | null;
  partnerProfile: UserProfile | null;
  privateData: UserPrivate | null;
  incomingInvites: PartnerInvite[];
  outgoingInvites: PartnerInvite[];
  myTodos: TodoItem[];
  partnerTodos: TodoItem[];
  mySessions: StudySession[];
  partnerSessions: StudySession[];
  myMocks: MockTest[];
  partnerMocks: MockTest[];
  myRevisions: RevisionItem[];
  partnerRevisions: RevisionItem[];
  myAttendance: AttendanceRecord[];
  partnerAttendance: AttendanceRecord[];
  myFees: LibraryFee[];
  partnerFees: LibraryFee[];
  myFolders: PdfFolder[];
  myPdfs: PdfFile[];
  mySyllabusProgress: SyllabusChapterProgress[];
  resolvedSubjects: ResolvedSubject[];
  notifications: AppNotification[];
  chatMessages: ChatMessage[];
  challenges: WeeklyChallenge[];
  pairId: string | null;
  unreadNotifCount: number;
  myTodaySeconds: number;
  myStreakDays: number;
  partnerTodaySeconds: number;
  // Timer
  timerState: LocalTimerState;
  elapsedStudySec: number;
  elapsedBreakSec: number;
  startTimer: (
    subject: string,
    taskId?: string,
    taskTitle?: string,
    chapterMeta?: { subjectKey?: string; chapterId?: string; chapterName?: string }
  ) => Promise<void>;
  pauseTimer: () => Promise<void>;
  resumeTimer: () => Promise<void>;
  startBreak: () => Promise<void>;
  endBreak: () => Promise<void>;
  stopAndSaveTimer: () => Promise<number>;
  discardTimer: () => Promise<void>;
  // Auth
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string, persona: Persona) => Promise<void>;
  completeOnboarding: (name: string, persona: Persona) => Promise<void>;
  changeAccountPassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0;
  const dates = new Set(sessions.filter((s) => s.durationSeconds >= 60).map((s) => s.date));
  let streak = 0;
  let cursor = getLocalDateKey();
  if (!dates.has(cursor)) {
    cursor = shiftDateKey(cursor, -1);
  }
  while (dates.has(cursor)) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

function getTimerStorageKey(uid: string): string {
  return `study_sathi_timer_${uid}`;
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<UserProfile | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivate | null>(null);
  const [incomingInvites, setIncomingInvites] = useState<PartnerInvite[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<PartnerInvite[]>([]);

  const [myTodos, setMyTodos] = useState<TodoItem[]>([]);
  const [partnerTodos, setPartnerTodos] = useState<TodoItem[]>([]);
  const [mySessions, setMySessions] = useState<StudySession[]>([]);
  const [partnerSessions, setPartnerSessions] = useState<StudySession[]>([]);
  const [myMocks, setMyMocks] = useState<MockTest[]>([]);
  const [partnerMocks, setPartnerMocks] = useState<MockTest[]>([]);
  const [myRevisions, setMyRevisions] = useState<RevisionItem[]>([]);
  const [partnerRevisions, setPartnerRevisions] = useState<RevisionItem[]>([]);
  const [myAttendance, setMyAttendance] = useState<AttendanceRecord[]>([]);
  const [partnerAttendance, setPartnerAttendance] = useState<AttendanceRecord[]>([]);
  const [myFees, setMyFees] = useState<LibraryFee[]>([]);
  const [partnerFees, setPartnerFees] = useState<LibraryFee[]>([]);
  const [myFolders, setMyFolders] = useState<PdfFolder[]>([]);
  const [myPdfs, setMyPdfs] = useState<PdfFile[]>([]);
  const [mySyllabusProgress, setMySyllabusProgress] = useState<SyllabusChapterProgress[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [challenges, setChallenges] = useState<WeeklyChallenge[]>([]);

  const [timerState, setTimerState] = useState<LocalTimerState>(DEFAULT_TIMER);
  const [tick, setTick] = useState(0);
  const autoLinkedRef = useRef<Set<string>>(new Set());

  const uid = user?.uid || null;
  const partnerUid = profile?.partnerUid || '';
  const pairId = useMemo(() => (uid && partnerUid ? getPairId(uid, partnerUid) : null), [uid, partnerUid]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setPartnerProfile(null);
        setPrivateData(null);
        setNeedsOnboarding(false);
        setMyTodos([]);
        setPartnerTodos([]);
        setMySessions([]);
        setPartnerSessions([]);
        setMyMocks([]);
        setPartnerMocks([]);
        setMyRevisions([]);
        setPartnerRevisions([]);
        setMyAttendance([]);
        setPartnerAttendance([]);
        setMyFees([]);
        setPartnerFees([]);
        setMyFolders([]);
        setMyPdfs([]);
        setMySyllabusProgress([]);
        setNotifications([]);
        setChatMessages([]);
        setChallenges([]);
        setIncomingInvites([]);
        setOutgoingInvites([]);
        setTimerState(DEFAULT_TIMER);
      }
    });
    return unsub;
  }, []);

  // Load persisted timer state on sign-in
  useEffect(() => {
    if (!uid) return;
    try {
      const saved = localStorage.getItem(getTimerStorageKey(uid));
      if (saved) {
        const parsed = JSON.parse(saved) as LocalTimerState;
        if (parsed && parsed.phase) {
          setTimerState(parsed);
        }
      }
    } catch {
      // Ignore corrupt timer storage
    }
  }, [uid]);

  // Persist timer state changes
  useEffect(() => {
    if (!uid) return;
    try {
      localStorage.setItem(getTimerStorageKey(uid), JSON.stringify(timerState));
    } catch {
      // Ignore quota errors
    }
  }, [uid, timerState]);

  // Live 1-second UI tick only while timer is active (timestamps are source of truth)
  useEffect(() => {
    if (timerState.phase !== 'studying' && timerState.phase !== 'break') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerState.phase]);

  const elapsedStudySec = useMemo(() => {
    void tick;
    if (timerState.phase === 'studying' && timerState.segmentStartMs > 0) {
      return timerState.accumulatedStudySec + Math.max(0, Math.floor((Date.now() - timerState.segmentStartMs) / 1000));
    }
    return timerState.accumulatedStudySec;
  }, [timerState, tick]);

  const elapsedBreakSec = useMemo(() => {
    void tick;
    if (timerState.phase === 'break' && timerState.breakSegmentStartMs > 0) {
      return timerState.accumulatedBreakSec + Math.max(0, Math.floor((Date.now() - timerState.breakSegmentStartMs) / 1000));
    }
    return timerState.accumulatedBreakSec;
  }, [timerState, tick]);

  // Own profile listener
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsub = onSnapshot(
      doc(db, 'userProfiles', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
          setNeedsOnboarding(false);
        } else {
          setProfile(null);
          setNeedsOnboarding(true);
        }
      },
      (error) => {
        if (!error.message.includes('offline')) {
          handleFirestoreError(error, OperationType.GET, `userProfiles/${uid}`);
        }
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Own private data listener
  useEffect(() => {
    if (!authReady || !uid || !profile) return;
    const unsub = onSnapshot(
      doc(db, 'usersPrivate', uid),
      (snap) => {
        if (snap.exists()) setPrivateData(snap.data() as UserPrivate);
      },
      (error) => {
        if (!error.message.includes('offline')) {
          handleFirestoreError(error, OperationType.GET, `usersPrivate/${uid}`);
        }
      }
    );
    return unsub;
  }, [authReady, uid, !!profile]);

  // Own collections listeners
  useEffect(() => {
    if (!authReady || !uid || !profile) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'todos'), limit(300)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as TodoItem);
          items.sort((a, b) => b.date.localeCompare(a.date));
          setMyTodos(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/todos`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'studySessions'), limit(400)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as StudySession);
          items.sort((a, b) => b.startTimeMs - a.startTimeMs);
          setMySessions(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/studySessions`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'mockTests'), limit(200)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as MockTest);
          items.sort((a, b) => b.testDate.localeCompare(a.testDate));
          setMyMocks(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/mockTests`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'revisions'), limit(200)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as RevisionItem);
          items.sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate));
          setMyRevisions(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/revisions`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'attendance'), limit(400)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as AttendanceRecord);
          items.sort((a, b) => b.date.localeCompare(a.date));
          setMyAttendance(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/attendance`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'libraryFees'), limit(120)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as LibraryFee);
          items.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
          setMyFees(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/libraryFees`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'pdfFolders'), limit(100)),
        (snap) => setMyFolders(snap.docs.map((d) => d.data() as PdfFolder)),
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/pdfFolders`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'pdfFiles'), limit(200)),
        (snap) => setMyPdfs(snap.docs.map((d) => d.data() as PdfFile)),
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/pdfFiles`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'syllabusProgress'), limit(400)),
        (snap) => setMySyllabusProgress(snap.docs.map((d) => d.data() as SyllabusChapterProgress)),
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/syllabusProgress`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', uid, 'notifications'), limit(100)),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as AppNotification);
          items.sort((a, b) => b.id.localeCompare(a.id));
          setNotifications(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `userProfiles/${uid}/notifications`)
      )
    );

    // Partner Invites
    unsubs.push(
      onSnapshot(
        query(collection(db, 'partnerInvites'), where('toUid', '==', uid), limit(30)),
        (snap) => setIncomingInvites(snap.docs.map((d) => d.data() as PartnerInvite)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'partnerInvites')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'partnerInvites'), where('fromUid', '==', uid), limit(30)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as PartnerInvite);
          setOutgoingInvites(list);
          // Auto-finalize sender side when recipient approves
          const accepted = list.find((inv) => inv.status === 'accepted');
          if (accepted && (!profile.partnerUid || profile.partnerUid === '') && !autoLinkedRef.current.has(accepted.id)) {
            autoLinkedRef.current.add(accepted.id);
            void finalizeAcceptedPartnerLink(uid, accepted.toUid, accepted.toName, accepted.id);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'partnerInvites')
      )
    );

    return () => unsubs.forEach((fn) => fn());
  }, [authReady, uid, !!profile, profile?.partnerUid]);

  // Partner profile listener
  useEffect(() => {
    if (!authReady || !uid || !partnerUid) {
      setPartnerProfile(null);
      setPartnerTodos([]);
      setPartnerSessions([]);
      setPartnerMocks([]);
      setPartnerRevisions([]);
      setPartnerAttendance([]);
      setPartnerFees([]);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'userProfiles', partnerUid),
      (snap) => {
        if (snap.exists()) {
          setPartnerProfile(snap.data() as UserProfile);
        } else {
          setPartnerProfile(null);
        }
      },
      () => {
        // Partner may not have finished linking back yet
        setPartnerProfile(null);
      }
    );
    return unsub;
  }, [authReady, uid, partnerUid]);

  // Partner permitted collections (only when partner mutually links back!)
  const partnerMutuallyLinked = !!(partnerProfile && partnerProfile.partnerUid === uid);
  const pShareTodos = !!partnerProfile?.shareTodos;
  const pShareMocks = !!partnerProfile?.shareMockTests;
  const pShareRevisions = !!partnerProfile?.shareRevisions;
  const pShareAttendance = !!partnerProfile?.shareAttendance;
  const pShareFinancials = !!partnerProfile?.shareFinancials;

  useEffect(() => {
    if (!authReady || !uid || !partnerUid || !partnerMutuallyLinked) {
      setPartnerTodos([]);
      setPartnerSessions([]);
      setPartnerMocks([]);
      setPartnerRevisions([]);
      setPartnerAttendance([]);
      setPartnerFees([]);
      return;
    }
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userProfiles', partnerUid, 'studySessions'), limit(300)),
        (snap) => setPartnerSessions(snap.docs.map((d) => d.data() as StudySession)),
        () => setPartnerSessions([])
      )
    );

    if (pShareTodos) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'userProfiles', partnerUid, 'todos'), limit(200)),
          (snap) => setPartnerTodos(snap.docs.map((d) => d.data() as TodoItem)),
          () => setPartnerTodos([])
        )
      );
    } else {
      setPartnerTodos([]);
    }

    if (pShareMocks) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'userProfiles', partnerUid, 'mockTests'), limit(150)),
          (snap) => setPartnerMocks(snap.docs.map((d) => d.data() as MockTest)),
          () => setPartnerMocks([])
        )
      );
    } else {
      setPartnerMocks([]);
    }

    if (pShareRevisions) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'userProfiles', partnerUid, 'revisions'), limit(150)),
          (snap) => setPartnerRevisions(snap.docs.map((d) => d.data() as RevisionItem)),
          () => setPartnerRevisions([])
        )
      );
    } else {
      setPartnerRevisions([]);
    }

    if (pShareAttendance) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'userProfiles', partnerUid, 'attendance'), limit(200)),
          (snap) => setPartnerAttendance(snap.docs.map((d) => d.data() as AttendanceRecord)),
          () => setPartnerAttendance([])
        )
      );
    } else {
      setPartnerAttendance([]);
    }

    if (pShareFinancials) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'userProfiles', partnerUid, 'libraryFees'), limit(100)),
          (snap) => setPartnerFees(snap.docs.map((d) => d.data() as LibraryFee)),
          () => setPartnerFees([])
        )
      );
    } else {
      setPartnerFees([]);
    }

    return () => unsubs.forEach((fn) => fn());
  }, [authReady, uid, partnerUid, partnerMutuallyLinked, pShareTodos, pShareMocks, pShareRevisions, pShareAttendance, pShareFinancials]);

  // Pair chat & challenges listeners
  useEffect(() => {
    if (!authReady || !uid || !pairId || !partnerMutuallyLinked) {
      setChatMessages([]);
      setChallenges([]);
      return;
    }

    const unsubChat = onSnapshot(
      query(collection(db, 'pairs', pairId, 'messages'), orderBy('clientTimeMs', 'asc'), limit(200)),
      (snap) => {
        const msgs = snap.docs.map((d) => d.data() as ChatMessage);
        setChatMessages(msgs);
        // Mark incoming unread messages as read
        msgs.forEach((m) => {
          if (m.senderId !== uid && m.status !== 'read') {
            void markMessageRead(pairId, m.id);
          }
        });
      },
      () => setChatMessages([])
    );

    const unsubChallenges = onSnapshot(
      query(collection(db, 'pairs', pairId, 'challenges'), limit(50)),
      (snap) => setChallenges(snap.docs.map((d) => d.data() as WeeklyChallenge)),
      () => setChallenges([])
    );

    return () => {
      unsubChat();
      unsubChallenges();
    };
  }, [authReady, uid, pairId, partnerMutuallyLinked]);

  // Derived today totals & streak
  const todayKey = getLocalDateKey();
  const myTodaySeconds = useMemo(
    () => mySessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.durationSeconds, 0),
    [mySessions, todayKey]
  );
  const myStreakDays = useMemo(() => computeStreak(mySessions), [mySessions]);
  const partnerTodaySeconds = useMemo(
    () => partnerSessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.durationSeconds, 0),
    [partnerSessions, todayKey]
  );
  const resolvedSubjects = useMemo(() => {
    if (!profile) return [];
    return resolveExamSubjects({
      selectedExams: profile.selectedExams || [],
      teachingStream: profile.teachingStream || 'math_science',
      optionalLanguages: profile.optionalLanguages || ['English'],
      bankingLanguage: profile.bankingLanguage || 'English',
      customSubjects: profile.customSubjects || [],
    });
  }, [
    profile?.selectedExams,
    profile?.teachingStream,
    profile?.optionalLanguages,
    profile?.bankingLanguage,
    profile?.customSubjects,
  ]);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // ---------- Timer Actions ----------
  const syncLiveToCloud = async (next: LocalTimerState, extraSeconds = 0) => {
    if (!uid || !profile) return;
    await updateLiveStudyStatus(
      uid,
      {
        isStudying: next.phase === 'studying',
        isPaused: next.phase === 'paused',
        isOnBreak: next.phase === 'break',
        subject: next.subject,
        taskTitle: next.taskTitle,
        startedAtMs: next.phase === 'studying' ? next.segmentStartMs : next.sessionStartMs,
        accumulatedSec: next.accumulatedStudySec,
        activeTaskId: next.taskId,
      },
      todayKey,
      myTodaySeconds + extraSeconds,
      myStreakDays,
      true
    );
  };

  const startTimer = async (
    subject: string,
    taskId = '',
    taskTitle = '',
    chapterMeta?: { subjectKey?: string; chapterId?: string; chapterName?: string }
  ) => {
    const now = Date.now();
    const next: LocalTimerState = {
      phase: 'studying',
      subject: subject || 'General Study',
      subjectKey: chapterMeta?.subjectKey || '',
      chapterId: chapterMeta?.chapterId || '',
      chapterName: chapterMeta?.chapterName || '',
      taskId,
      taskTitle,
      sessionStartMs: now,
      segmentStartMs: now,
      accumulatedStudySec: 0,
      accumulatedBreakSec: 0,
      breakSegmentStartMs: 0,
    };
    setTimerState(next);
    await syncLiveToCloud(next);

    if (partnerMutuallyLinked && partnerUid && profile) {
      await createNotification(
        partnerUid,
        'partner',
        `${profile.displayName} started studying`,
        `${profile.displayName} is studying ${next.subject}${next.chapterName ? ` (${next.chapterName})` : ''}${taskTitle ? ` — ${taskTitle}` : ''}.`
      );
    }
  };

  const pauseTimer = async () => {
    if (timerState.phase !== 'studying') return;
    const now = Date.now();
    const added = Math.max(0, Math.floor((now - timerState.segmentStartMs) / 1000));
    const next: LocalTimerState = {
      ...timerState,
      phase: 'paused',
      segmentStartMs: 0,
      accumulatedStudySec: timerState.accumulatedStudySec + added,
    };
    setTimerState(next);
    await syncLiveToCloud(next);
  };

  const resumeTimer = async () => {
    if (timerState.phase !== 'paused') return;
    const now = Date.now();
    const next: LocalTimerState = {
      ...timerState,
      phase: 'studying',
      segmentStartMs: now,
    };
    setTimerState(next);
    await syncLiveToCloud(next);
  };

  const startBreak = async () => {
    const now = Date.now();
    let accStudy = timerState.accumulatedStudySec;
    if (timerState.phase === 'studying' && timerState.segmentStartMs > 0) {
      accStudy += Math.max(0, Math.floor((now - timerState.segmentStartMs) / 1000));
    }
    const next: LocalTimerState = {
      ...timerState,
      phase: 'break',
      segmentStartMs: 0,
      accumulatedStudySec: accStudy,
      breakSegmentStartMs: now,
    };
    setTimerState(next);
    await syncLiveToCloud(next);
  };

  const endBreak = async () => {
    if (timerState.phase !== 'break') return;
    const now = Date.now();
    const addedBreak = Math.max(0, Math.floor((now - timerState.breakSegmentStartMs) / 1000));
    const next: LocalTimerState = {
      ...timerState,
      phase: 'studying',
      segmentStartMs: now,
      accumulatedBreakSec: timerState.accumulatedBreakSec + addedBreak,
      breakSegmentStartMs: 0,
    };
    setTimerState(next);
    await syncLiveToCloud(next);
  };

  const stopAndSaveTimer = async (): Promise<number> => {
    if (!uid || !profile || timerState.phase === 'idle') return 0;
    const now = Date.now();
    let totalStudy = timerState.accumulatedStudySec;
    if (timerState.phase === 'studying' && timerState.segmentStartMs > 0) {
      totalStudy += Math.max(0, Math.floor((now - timerState.segmentStartMs) / 1000));
    }
    let totalBreak = timerState.accumulatedBreakSec;
    if (timerState.phase === 'break' && timerState.breakSegmentStartMs > 0) {
      totalBreak += Math.max(0, Math.floor((now - timerState.breakSegmentStartMs) / 1000));
    }

    const startMs = timerState.sessionStartMs || now - totalStudy * 1000;
    const prevToday = myTodaySeconds;
    const savedState = timerState;
    setTimerState({ ...DEFAULT_TIMER, subject: timerState.subject });

    if (totalStudy >= 1) {
      await saveStudySession(uid, {
        subject: savedState.subject,
        subjectKey: savedState.subjectKey,
        chapterId: savedState.chapterId,
        chapterName: savedState.chapterName,
        taskId: savedState.taskId,
        taskTitle: savedState.taskTitle,
        startTimeMs: startMs,
        endTimeMs: now,
        durationSeconds: totalStudy,
        breakDurationSeconds: totalBreak,
        date: todayKey,
      });

      const targetSec = (profile.dailyTargetMinutes || 360) * 60;
      if (partnerMutuallyLinked && partnerUid && prevToday < targetSec && prevToday + totalStudy >= targetSec) {
        await createNotification(
          partnerUid,
          'partner',
          `${profile.displayName} reached their daily target`,
          `Completed daily study goal of ${Math.round(profile.dailyTargetMinutes / 60 * 10) / 10} hours.`
        );
      }
    }

    await updateLiveStudyStatus(uid, DEFAULT_LIVE_STATUS, todayKey, prevToday + totalStudy, Math.max(myStreakDays, totalStudy >= 60 ? 1 : 0), true);
    return totalStudy;
  };

  const discardTimer = async () => {
    setTimerState({ ...DEFAULT_TIMER, subject: timerState.subject });
    if (uid && profile) {
      await updateLiveStudyStatus(uid, DEFAULT_LIVE_STATUS, todayKey, myTodaySeconds, myStreakDays, true);
    }
  };

  // ---------- Auth Actions ----------
  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signUpWithEmail = async (email: string, password: string, name: string, persona: Persona) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Ignore if email verification couldn't dispatch immediately
    }
    if (cred.user.emailVerified) {
      await createOrEnsureUserProfile(cred.user.uid, email.trim(), name, persona, '');
    }
  };

  const completeOnboarding = async (name: string, persona: Persona) => {
    if (!user) return;
    await createOrEnsureUserProfile(user.uid, user.email || '', name, persona, user.photoURL || '');
    setNeedsOnboarding(false);
  };

  const changeAccountPassword = async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value: StudyContextValue = {
    user,
    authReady,
    needsOnboarding,
    profile,
    partnerProfile,
    privateData,
    incomingInvites,
    outgoingInvites,
    myTodos,
    partnerTodos,
    mySessions,
    partnerSessions,
    myMocks,
    partnerMocks,
    myRevisions,
    partnerRevisions,
    myAttendance,
    partnerAttendance,
    myFees,
    partnerFees,
    myFolders,
    myPdfs,
    mySyllabusProgress,
    resolvedSubjects,
    notifications,
    chatMessages,
    challenges,
    pairId,
    unreadNotifCount,
    myTodaySeconds,
    myStreakDays,
    partnerTodaySeconds,
    timerState,
    elapsedStudySec,
    elapsedBreakSec,
    startTimer,
    pauseTimer,
    resumeTimer,
    startBreak,
    endBreak,
    stopAndSaveTimer,
    discardTimer,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    completeOnboarding,
    changeAccountPassword,
    resendVerificationEmail,
    logout,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
