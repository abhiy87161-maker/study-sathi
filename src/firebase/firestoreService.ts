import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  AppNotification,
  AttendanceRecord,
  ChatMessage,
  LibraryFee,
  LiveStatus,
  MockTest,
  NotificationPrefs,
  PartnerInvite,
  PdfFile,
  PdfFolder,
  Persona,
  RevisionItem,
  StudyLanguage,
  StudySession,
  SyllabusChapterProgress,
  ThemeAccent,
  TodoItem,
  UserProfile,
  WeeklyChallenge,
} from '../types/models';
import { generateDocId, generatePartnerCode, getLocalDateKey } from '../utils/date';
import { deleteLocalFileBlob, saveLocalFileBlob } from '../utils/offlineFiles';

export const DEFAULT_LIVE_STATUS: LiveStatus = {
  isStudying: false,
  isPaused: false,
  isOnBreak: false,
  subject: '',
  taskTitle: '',
  startedAtMs: 0,
  accumulatedSec: 0,
  activeTaskId: '',
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  partnerStudying: true,
  partnerTargetDone: true,
  dailyReminder: true,
  pendingTasks: true,
  revisionReminders: true,
  feeDueDate: true,
  weeklyReport: true,
};

export async function createOrEnsureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  persona: Persona,
  photoURL = ''
): Promise<UserProfile> {
  const profilePath = `userProfiles/${uid}`;
  try {
    const existingSnap = await getDoc(doc(db, 'userProfiles', uid));
    if (existingSnap.exists()) {
      return existingSnap.data() as UserProfile;
    }

    const partnerCode = generatePartnerCode();
    const themeAccent: ThemeAccent = persona === 'amrisha' ? 'pink' : persona === 'abhishek' ? 'blue' : 'navy';
    const cleanName = displayName.trim().slice(0, 60) || (persona === 'abhishek' ? 'Abhishek' : persona === 'amrisha' ? 'Amrisha' : 'Student');

    const profile: UserProfile = {
      uid,
      displayName: cleanName,
      persona,
      photoURL: photoURL.slice(0, 500),
      partnerCode,
      partnerUid: '',
      partnerName: '',
      partnerInviteId: '',
      dailyTargetMinutes: 360,
      studyLanguage: 'English',
      themeAccent,
      selectedExams: [],
      customSubjects: [],
      shareFinancials: false,
      sharePrivateNotes: false,
      shareMockTests: true,
      shareTodos: true,
      shareRevisions: true,
      shareAttendance: true,
      todayDate: getLocalDateKey(),
      todayStudySeconds: 0,
      streakDays: 0,
      liveStatus: DEFAULT_LIVE_STATUS,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
      isOnline: true,
      lastSeenMs: Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'userProfiles', uid), profile);
    await setDoc(doc(db, 'partnerCodes', partnerCode), {
      code: partnerCode,
      ownerId: uid,
      displayName: cleanName,
      persona,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'usersPrivate', uid), {
      uid,
      email: email.slice(0, 200),
      privateNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserProfileFields(
  uid: string,
  fields: Partial<{
    displayName: string;
    persona: Persona;
    photoURL: string;
    dailyTargetMinutes: number;
    studyLanguage: StudyLanguage;
    themeAccent: ThemeAccent;
    selectedExams: string[];
    customSubjects: string[];
    teachingStream: 'math_science' | 'social_studies';
    optionalLanguages: string[];
    bankingLanguage: 'English' | 'Hindi';
    subjectDisplayMode: 'English' | 'Hindi' | 'Bilingual';
    shareFinancials: boolean;
    sharePrivateNotes: boolean;
    shareMockTests: boolean;
    shareTodos: boolean;
    shareRevisions: boolean;
    shareAttendance: boolean;
    notificationPrefs: NotificationPrefs;
  }>
): Promise<void> {
  const path = `userProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'userProfiles', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLiveStudyStatus(
  uid: string,
  liveStatus: LiveStatus,
  todayDate: string,
  todayStudySeconds: number,
  streakDays: number,
  isOnline = true
): Promise<void> {
  const path = `userProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'userProfiles', uid), {
      liveStatus: {
        isStudying: !!liveStatus.isStudying,
        isPaused: !!liveStatus.isPaused,
        isOnBreak: !!liveStatus.isOnBreak,
        subject: (liveStatus.subject || '').slice(0, 80),
        taskTitle: (liveStatus.taskTitle || '').slice(0, 200),
        startedAtMs: Math.max(0, Math.floor(liveStatus.startedAtMs || 0)),
        accumulatedSec: Math.max(0, Math.floor(liveStatus.accumulatedSec || 0)),
        activeTaskId: (liveStatus.activeTaskId || '').slice(0, 128),
      },
      todayDate,
      todayStudySeconds: Math.min(86400, Math.max(0, Math.floor(todayStudySeconds))),
      streakDays: Math.min(5000, Math.max(0, Math.floor(streakDays))),
      isOnline,
      lastSeenMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePrivateNotes(uid: string, email: string, privateNotes: string): Promise<void> {
  const path = `usersPrivate/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'usersPrivate', uid));
    if (!snap.exists()) {
      await setDoc(doc(db, 'usersPrivate', uid), {
        uid,
        email: email.slice(0, 200),
        privateNotes: privateNotes.slice(0, 10000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(doc(db, 'usersPrivate', uid), {
      email: email.slice(0, 200),
      privateNotes: privateNotes.slice(0, 10000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Partner Invite Flow ----------
export async function sendPartnerInviteByCode(
  sender: UserProfile,
  rawCode: string
): Promise<{ ok: boolean; message: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,16}$/.test(code)) {
    return { ok: false, message: 'Please enter a valid Study Partner code (e.g. SS-ABC123).' };
  }
  if (code === sender.partnerCode) {
    return { ok: false, message: 'You cannot invite your own Study Partner code.' };
  }

  try {
    const codeSnap = await getDoc(doc(db, 'partnerCodes', code));
    if (!codeSnap.exists()) {
      return { ok: false, message: 'No account found with that Study Partner code.' };
    }
    const target = codeSnap.data() as { ownerId: string; displayName: string; code: string };
    if (target.ownerId === sender.uid) {
      return { ok: false, message: 'You cannot invite yourself.' };
    }

    const inviteId = generateDocId('inv');
    const invite: PartnerInvite = {
      id: inviteId,
      fromUid: sender.uid,
      fromName: sender.displayName.slice(0, 60),
      fromPersona: sender.persona,
      fromCode: sender.partnerCode,
      toUid: target.ownerId,
      toName: (target.displayName || 'Study Partner').slice(0, 60),
      toCode: target.code,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'partnerInvites', inviteId), invite);
    return { ok: true, message: `Invitation sent to ${target.displayName}. Waiting for approval.` };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'partnerInvites');
  }
}

export async function respondToPartnerInvite(
  invite: PartnerInvite,
  action: 'accepted' | 'declined' | 'cancelled',
  currentUser: UserProfile
): Promise<void> {
  const invPath = `partnerInvites/${invite.id}`;
  try {
    await updateDoc(doc(db, 'partnerInvites', invite.id), {
      status: action,
      updatedAt: serverTimestamp(),
    });
    if (action === 'accepted') {
      await updateDoc(doc(db, 'userProfiles', currentUser.uid), {
        partnerUid: invite.fromUid,
        partnerName: invite.fromName.slice(0, 60),
        partnerInviteId: invite.id,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, invPath);
  }
}

export async function finalizeAcceptedPartnerLink(
  uid: string,
  partnerUid: string,
  partnerName: string,
  inviteId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'userProfiles', uid), {
      partnerUid,
      partnerName: partnerName.slice(0, 60),
      partnerInviteId: inviteId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userProfiles/${uid}`);
  }
}

export async function unlinkPartner(uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'userProfiles', uid), {
      partnerUid: '',
      partnerName: '',
      partnerInviteId: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userProfiles/${uid}`);
  }
}

// ---------- Todos ----------
export async function addTodoItem(
  uid: string,
  title: string,
  subject: string,
  date: string,
  notes = '',
  carriedFromDate = ''
): Promise<void> {
  const id = generateDocId('todo');
  const path = `userProfiles/${uid}/todos/${id}`;
  try {
    const payload: TodoItem = {
      id,
      ownerId: uid,
      title: title.trim().slice(0, 200),
      subject: subject.trim().slice(0, 80),
      date,
      completed: false,
      timeSpentSeconds: 0,
      carriedFromDate: carriedFromDate.slice(0, 16),
      notes: notes.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'userProfiles', uid, 'todos', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTodoItem(
  uid: string,
  todoId: string,
  updates: Partial<Pick<TodoItem, 'title' | 'subject' | 'date' | 'completed' | 'timeSpentSeconds' | 'notes' | 'carriedFromDate'>>
): Promise<void> {
  const path = `userProfiles/${uid}/todos/${todoId}`;
  try {
    await updateDoc(doc(db, 'userProfiles', uid, 'todos', todoId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTodoItem(uid: string, todoId: string): Promise<void> {
  const path = `userProfiles/${uid}/todos/${todoId}`;
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'todos', todoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Study Sessions ----------
export async function saveStudySession(
  uid: string,
  data: Omit<StudySession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = generateDocId('ses');
  const path = `userProfiles/${uid}/studySessions/${id}`;
  try {
    const safeDuration = Math.max(1, Math.min(86400, Math.round(data.durationSeconds)));
    const safeBreak = Math.max(0, Math.min(43200, Math.round(data.breakDurationSeconds)));
    const payload: StudySession = {
      id,
      ownerId: uid,
      subject: data.subject.trim().slice(0, 80) || 'General Study',
      subjectKey: (data.subjectKey || '').slice(0, 80),
      chapterId: (data.chapterId || '').slice(0, 128),
      chapterName: (data.chapterName || '').slice(0, 160),
      taskId: (data.taskId || '').slice(0, 128),
      taskTitle: (data.taskTitle || '').slice(0, 200),
      startTimeMs: data.startTimeMs,
      endTimeMs: Math.max(data.startTimeMs, data.endTimeMs),
      durationSeconds: safeDuration,
      breakDurationSeconds: safeBreak,
      date: data.date,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'userProfiles', uid, 'studySessions', id), payload);

    if (data.taskId) {
      await updateDoc(doc(db, 'userProfiles', uid, 'todos', data.taskId), {
        timeSpentSeconds: increment(safeDuration),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Ignore if task was deleted while timer was running
      });
    }

    if (data.chapterId && data.subjectKey) {
      const chRef = doc(db, 'userProfiles', uid, 'syllabusProgress', data.chapterId);
      const chSnap = await getDoc(chRef).catch(() => null);
      if (chSnap && chSnap.exists()) {
        await updateDoc(chRef, {
          timeSpentSeconds: increment(safeDuration),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else {
        await setDoc(chRef, {
          id: data.chapterId,
          ownerId: uid,
          subjectKey: data.subjectKey.slice(0, 80),
          chapterName: (data.chapterName || data.chapterId).slice(0, 160),
          chapterNameHi: '',
          completed: false,
          completedTopics: [],
          customTopics: [],
          timeSpentSeconds: safeDuration,
          nextRevisionDate: '',
          notes: '',
          isCustom: false,
          hidden: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Syllabus Chapter Progress ----------
export async function upsertSyllabusChapter(
  uid: string,
  chapter: Omit<SyllabusChapterProgress, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isExisting: boolean
): Promise<void> {
  const path = `userProfiles/${uid}/syllabusProgress/${chapter.id}`;
  try {
    const clean = {
      chapterName: chapter.chapterName.trim().slice(0, 160) || 'Chapter',
      chapterNameHi: (chapter.chapterNameHi || '').trim().slice(0, 160),
      completed: !!chapter.completed,
      completedTopics: (chapter.completedTopics || []).slice(0, 80),
      customTopics: (chapter.customTopics || []).slice(0, 60),
      timeSpentSeconds: Math.max(0, Math.min(8640000, Math.round(chapter.timeSpentSeconds || 0))),
      nextRevisionDate: (chapter.nextRevisionDate || '').slice(0, 16),
      notes: (chapter.notes || '').slice(0, 2000),
      hidden: !!chapter.hidden,
    };
    if (isExisting) {
      await updateDoc(doc(db, 'userProfiles', uid, 'syllabusProgress', chapter.id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'userProfiles', uid, 'syllabusProgress', chapter.id), {
        id: chapter.id,
        ownerId: uid,
        subjectKey: chapter.subjectKey.slice(0, 80),
        isCustom: !!chapter.isCustom,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSyllabusChapter(uid: string, chapterId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'syllabusProgress', chapterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/syllabusProgress/${chapterId}`);
  }
}

export async function deleteStudySession(uid: string, sessionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'studySessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/studySessions/${sessionId}`);
  }
}

// ---------- Mock Tests ----------
export async function saveMockTest(
  uid: string,
  data: Omit<MockTest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id = existingId || generateDocId('mock');
  const path = `userProfiles/${uid}/mockTests/${id}`;
  try {
    const cleanData = {
      examName: data.examName.trim().slice(0, 80),
      mockName: data.mockName.trim().slice(0, 120),
      testDate: data.testDate,
      platform: data.platform.trim().slice(0, 80),
      totalMarks: Math.max(1, Math.min(2000, Number(data.totalMarks))),
      obtainedMarks: Math.max(-500, Math.min(2000, Number(data.obtainedMarks))),
      totalQuestions: Math.max(1, Math.min(500, Math.round(Number(data.totalQuestions)))),
      correctQuestions: Math.max(0, Math.min(500, Math.round(Number(data.correctQuestions)))),
      wrongQuestions: Math.max(0, Math.min(500, Math.round(Number(data.wrongQuestions)))),
      skippedQuestions: Math.max(0, Math.min(500, Math.round(Number(data.skippedQuestions)))),
      timeTakenMinutes: Math.max(0, Math.min(600, Number(data.timeTakenMinutes))),
      accuracyPercent: Math.max(0, Math.min(100, Number(data.accuracyPercent))),
      analysisCompleted: !!data.analysisCompleted,
      weakTopics: data.weakTopics.trim().slice(0, 1000),
      mistakeNotes: data.mistakeNotes.trim().slice(0, 4000),
      mistakeEntries: (data.mistakeEntries || []).slice(0, 50),
      subjectBreakdown: (data.subjectBreakdown || []).slice(0, 20),
    };

    if (existingId) {
      await updateDoc(doc(db, 'userProfiles', uid, 'mockTests', id), {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'userProfiles', uid, 'mockTests', id), {
        id,
        ownerId: uid,
        ...cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMockTest(uid: string, mockId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'mockTests', mockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/mockTests/${mockId}`);
  }
}

// ---------- Revisions ----------
export async function saveRevision(
  uid: string,
  data: Omit<RevisionItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id = existingId || generateDocId('rev');
  const path = `userProfiles/${uid}/revisions/${id}`;
  try {
    const clean = {
      subject: data.subject.trim().slice(0, 80),
      chapter: data.chapter.trim().slice(0, 120),
      topic: data.topic.trim().slice(0, 160),
      revisionDate: data.revisionDate,
      revisionNumber: Math.max(1, Math.min(100, Math.round(data.revisionNumber))),
      nextRevisionDate: data.nextRevisionDate.slice(0, 10),
      confidence: data.confidence,
      completed: !!data.completed,
      notes: data.notes.trim().slice(0, 2000),
    };
    if (existingId) {
      await updateDoc(doc(db, 'userProfiles', uid, 'revisions', id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'userProfiles', uid, 'revisions', id), {
        id,
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteRevision(uid: string, revisionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'revisions', revisionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/revisions/${revisionId}`);
  }
}

// ---------- Library Attendance ----------
export async function saveAttendance(
  uid: string,
  data: Omit<AttendanceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  isExisting: boolean
): Promise<void> {
  const dateKey = data.date;
  const path = `userProfiles/${uid}/attendance/${dateKey}`;
  try {
    const clean = {
      status: data.status,
      entryTime: data.entryTime.slice(0, 10),
      exitTime: data.exitTime.slice(0, 10),
      hours: Math.max(0, Math.min(24, Number(data.hours))),
      reason: data.reason.trim().slice(0, 400),
    };
    if (isExisting) {
      await updateDoc(doc(db, 'userProfiles', uid, 'attendance', dateKey), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'userProfiles', uid, 'attendance', dateKey), {
        id: dateKey,
        ownerId: uid,
        date: dateKey,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAttendance(uid: string, dateKey: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'attendance', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/attendance/${dateKey}`);
  }
}

// ---------- Library Fees ----------
export async function saveLibraryFee(
  uid: string,
  data: Omit<LibraryFee, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  receiptFile?: File | null
): Promise<void> {
  const id = existingId || generateDocId('fee');
  const path = `userProfiles/${uid}/libraryFees/${id}`;
  let receiptName = data.receiptName;
  let receiptUrl = data.receiptUrl;

  if (receiptFile) {
    receiptName = receiptFile.name.slice(0, 200);
    await saveLocalFileBlob(`receipt_${id}`, receiptFile).catch(() => {});
    try {
      const ref = storageRef(storage, `users/${uid}/receipts/${id}_${receiptFile.name}`);
      await uploadBytes(ref, receiptFile);
      receiptUrl = (await getDownloadURL(ref)).slice(0, 1000);
    } catch {
      receiptUrl = `local://receipt_${id}`;
    }
  }

  try {
    const clean = {
      monthKey: data.monthKey,
      monthlyFee: Math.max(0, Math.min(500000, Number(data.monthlyFee))),
      amountPaid: Math.max(0, Math.min(500000, Number(data.amountPaid))),
      remainingAmount: Math.max(0, Math.min(500000, Number(data.remainingAmount))),
      dueDate: data.dueDate.slice(0, 10),
      paymentDate: data.paymentDate.slice(0, 10),
      status: data.status,
      paymentMethod: data.paymentMethod.trim().slice(0, 60),
      receiptName: receiptName.slice(0, 200),
      receiptUrl: receiptUrl.slice(0, 1000),
      notes: data.notes.trim().slice(0, 500),
    };
    if (existingId) {
      await updateDoc(doc(db, 'userProfiles', uid, 'libraryFees', id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'userProfiles', uid, 'libraryFees', id), {
        id,
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteLibraryFee(uid: string, feeId: string): Promise<void> {
  await deleteLocalFileBlob(`receipt_${feeId}`).catch(() => {});
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'libraryFees', feeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/libraryFees/${feeId}`);
  }
}

// ---------- PDF Library ----------
export async function addPdfFolder(uid: string, name: string): Promise<void> {
  const id = generateDocId('fld');
  const path = `userProfiles/${uid}/pdfFolders/${id}`;
  try {
    const payload: PdfFolder = {
      id,
      ownerId: uid,
      name: name.trim().slice(0, 80),
      isCustom: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'userProfiles', uid, 'pdfFolders', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePdfFolder(uid: string, folderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'pdfFolders', folderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/pdfFolders/${folderId}`);
  }
}

export async function uploadPdfFile(
  uid: string,
  folderName: string,
  title: string,
  file: File,
  linkMeta?: { subjectKey?: string; chapterId?: string; chapterName?: string }
): Promise<boolean> {
  const id = generateDocId('pdf');
  const path = `userProfiles/${uid}/pdfFiles/${id}`;
  await saveLocalFileBlob(`pdf_${id}`, file);

  let downloadUrl = '';
  let storagePath = '';
  let cloudSynced = false;

  try {
    storagePath = `users/${uid}/pdfs/${id}.pdf`;
    const ref = storageRef(storage, storagePath);
    await uploadBytes(ref, file, { contentType: file.type || 'application/pdf' });
    downloadUrl = (await getDownloadURL(ref)).slice(0, 1200);
    cloudSynced = true;
  } catch {
    storagePath = '';
    downloadUrl = `local://pdf_${id}`;
    cloudSynced = false;
  }

  try {
    const payload: PdfFile = {
      id,
      ownerId: uid,
      folderName: folderName.trim().slice(0, 80),
      subjectKey: (linkMeta?.subjectKey || '').slice(0, 80),
      chapterId: (linkMeta?.chapterId || '').slice(0, 128),
      chapterName: (linkMeta?.chapterName || '').slice(0, 160),
      title: (title.trim() || file.name.replace(/\.pdf$/i, '')).slice(0, 180),
      fileName: file.name.slice(0, 200),
      sizeBytes: file.size,
      storagePath,
      downloadUrl,
      cloudSynced,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'userProfiles', uid, 'pdfFiles', id), payload);
    return cloudSynced;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePdfFileMeta(
  uid: string,
  fileId: string,
  updates: Partial<Pick<PdfFile, 'title' | 'folderName' | 'subjectKey' | 'chapterId' | 'chapterName'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'userProfiles', uid, 'pdfFiles', fileId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userProfiles/${uid}/pdfFiles/${fileId}`);
  }
}

export async function renamePdfFile(uid: string, fileId: string, title: string): Promise<void> {
  await updatePdfFileMeta(uid, fileId, { title: title.trim().slice(0, 180) });
}

export async function deletePdfFile(uid: string, file: PdfFile): Promise<void> {
  await deleteLocalFileBlob(`pdf_${file.id}`).catch(() => {});
  if (file.storagePath) {
    await deleteObject(storageRef(storage, file.storagePath)).catch(() => {});
  }
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'pdfFiles', file.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/pdfFiles/${file.id}`);
  }
}

// ---------- Profile Avatar Upload ----------
export async function uploadProfileAvatar(uid: string, file: File): Promise<string> {
  const path = `users/${uid}/avatar/profile_${Date.now()}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, file, { contentType: file.type || 'image/jpeg' });
  const url = await getDownloadURL(ref);
  await updateUserProfileFields(uid, { photoURL: url.slice(0, 500) });
  return url;
}

// ---------- Notifications ----------
export async function createNotification(
  targetUid: string,
  type: AppNotification['type'],
  title: string,
  body: string
): Promise<void> {
  const id = generateDocId('ntf');
  try {
    await setDoc(doc(db, 'userProfiles', targetUid, 'notifications', id), {
      id,
      ownerId: targetUid,
      type,
      title: title.slice(0, 120),
      body: body.slice(0, 400),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification failure
  }
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'userProfiles', uid, 'notifications', notifId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userProfiles/${uid}/notifications/${notifId}`);
  }
}

export async function clearNotification(uid: string, notifId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userProfiles', uid, 'notifications', notifId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userProfiles/${uid}/notifications/${notifId}`);
  }
}

// ---------- Pair Chat ----------
export async function sendChatMessage(
  pairId: string,
  senderId: string,
  senderName: string,
  text: string
): Promise<void> {
  const id = generateDocId('msg');
  const path = `pairs/${pairId}/messages/${id}`;
  try {
    const payload: ChatMessage = {
      id,
      pairId,
      senderId,
      senderName: senderName.slice(0, 60),
      text: text.trim().slice(0, 2000),
      status: 'sent',
      clientTimeMs: Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(collection(db, 'pairs', pairId, 'messages'), id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markMessageRead(pairId: string, messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'pairs', pairId, 'messages', messageId), {
      status: 'read',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Silently skip read receipt contention
  }
}

// ---------- Shared Weekly Challenges ----------
export async function addWeeklyChallenge(
  pairId: string,
  createdBy: string,
  title: string,
  targetHours: number,
  weekStart: string
): Promise<void> {
  const id = generateDocId('chg');
  try {
    const payload: WeeklyChallenge = {
      id,
      pairId,
      createdBy,
      title: title.trim().slice(0, 120),
      targetHours: Math.max(1, Math.min(200, Number(targetHours))),
      weekStart,
      completed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'pairs', pairId, 'challenges', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pairs/${pairId}/challenges/${id}`);
  }
}

export async function toggleWeeklyChallenge(
  pairId: string,
  challengeId: string,
  completed: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'pairs', pairId, 'challenges', challengeId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pairs/${pairId}/challenges/${challengeId}`);
  }
}

export async function deleteWeeklyChallenge(pairId: string, challengeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pairs', pairId, 'challenges', challengeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pairs/${pairId}/challenges/${challengeId}`);
  }
}
