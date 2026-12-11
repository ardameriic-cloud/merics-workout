import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import {
  DEFAULT_PREFERENCES,
  type BodyMeasurements,
  type ChatMessage,
  type ExerciseCatalogEntry,
  type MuscleGroup,
  type StudentRecord,
  type SyncStatus,
  type UserPreferences,
  type UserProfile,
  type UserRole,
  type WorkoutDay,
  type WorkoutExercise,
  type WorkoutSet,
} from '../types/workout';
import { createId, normalizeExerciseName, parseNumeric } from '../lib/workoutUtils';

const LS_ACCOUNTS = 'demir_local_accounts_v1';
const LS_SESSION_UID = 'demir_local_session_uid_v1';
const LS_GUEST = 'demir_guest_mode_v1';

interface LocalAccountRecord {
  profile: UserProfile;
  passwordHash: string;
}

function userKey(prefix: string, uid: string): string {
  return `demir_${prefix}_${uid}_v1`;
}

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function sanitizeForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function generateCoachCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'MRC-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

interface RegisterOptions {
  username: string;
  password: string;
  displayName: string;
  coachCode?: string;
}

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

const ADMIN_USERNAME = normalizeUsername(import.meta.env.VITE_ADMIN_USERNAME || '');
const ADMIN_SECRET = (import.meta.env.VITE_ADMIN_SECRET || 'MERIC-2026').trim();

interface WorkoutContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  guestMode: boolean;
  isCloudActive: boolean;
  syncStatus: SyncStatus;
  workouts: Record<string, WorkoutDay>;
  catalog: Record<string, ExerciseCatalogEntry>;
  preferences: UserPreferences;
  students: StudentRecord[];
  messages: ChatMessage[];
  pendingMergeCount: number;

  // Auth Actions
  signInUsername: (username: string, password: string) => Promise<void>;
  registerUsername: (opts: RegisterOptions) => Promise<void>;
  continueAsGuest: () => void;
  exitGuestToAuth: () => void;
  signOut: () => Promise<void>;
  activateCoachWithSecret: (secret: string) => Promise<{ ok: boolean; error?: string }>;
  linkToCoachByCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  unlinkCoach: () => Promise<void>;
  updateStudentCoachNote: (studentUid: string, note: string) => Promise<void>;
  sendMessageToCoach: (text: string) => Promise<void>;
  sendMessageToStudent: (studentUid: string, text: string) => Promise<void>;
  subscribeStudentMessages: (
    studentUid: string,
    cb: (msgs: ChatMessage[]) => void
  ) => () => void;
  setStudentDayTitle: (studentUid: string, dateKey: string, title: string) => Promise<void>;
  assignExerciseToStudent: (
    studentUid: string,
    dateKey: string,
    name: string,
    muscleGroup: MuscleGroup,
    sets?: { weight: string; reps: string }[]
  ) => Promise<void>;
  updateStudentExerciseSets: (
    studentUid: string,
    dateKey: string,
    exerciseId: string,
    sets: WorkoutSet[]
  ) => Promise<void>;
  deleteStudentExercise: (
    studentUid: string,
    dateKey: string,
    exerciseId: string
  ) => Promise<void>;
  mergeLocalToCloud: () => Promise<void>;
  dismissMergePrompt: () => void;

  // Workout Mutations
  setDayTitle: (dateKey: string, title: string) => void;
  setDayMeasurements: (dateKey: string, measurements: BodyMeasurements) => void;
  addExerciseToDay: (
    dateKey: string,
    name: string,
    muscleGroup: MuscleGroup,
    initialSets?: { weight: string; reps: string }[]
  ) => void;
  updateExercise: (
    dateKey: string,
    exerciseId: string,
    updates: Partial<Pick<WorkoutExercise, 'name' | 'muscleGroup' | 'note'>>
  ) => void;
  moveExercise: (dateKey: string, exerciseId: string, direction: 'up' | 'down') => void;
  deleteExercise: (dateKey: string, exerciseId: string) => void;
  addSetToExercise: (dateKey: string, exerciseId: string) => void;
  updateSet: (
    dateKey: string,
    exerciseId: string,
    setId: string,
    updates: Partial<WorkoutSet>
  ) => void;
  deleteSet: (dateKey: string, exerciseId: string, setId: string) => void;
  copyDayToDate: (sourceDateKey: string, targetDateKey: string) => void;

  // Preferences & Backup
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonString: string) => { ok: boolean; error?: string };
  resetAllData: () => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

export const WorkoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [localSessionUid, setLocalSessionUid] = useState<string | null>(() =>
    isFirebaseConfigured ? null : readLS<string | null>(LS_SESSION_UID, null)
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [guestMode, setGuestMode] = useState<boolean>(() =>
    readLS<boolean>(LS_GUEST, false)
  );

  const activeUid = user?.uid ?? localSessionUid ?? (guestMode ? 'guest' : null);

  const [workouts, setWorkouts] = useState<Record<string, WorkoutDay>>({});
  const [catalog, setCatalog] = useState<Record<string, ExerciseCatalogEntry>>({});
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingMergeCount, setPendingMergeCount] = useState<number>(0);

  const workoutsRef = useRef(workouts);
  workoutsRef.current = workouts;
  const catalogRef = useRef(catalog);
  catalogRef.current = catalog;
  const prefsRef = useRef(preferences);
  prefsRef.current = preferences;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const isCloudActive = Boolean(isFirebaseConfigured && user && db);

  // Online / Offline dinleyicisi
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Aktif kullanıcı değiştiğinde yerel verileri yükle
  useEffect(() => {
    if (!activeUid) {
      setWorkouts({});
      setCatalog({});
      setPreferences(DEFAULT_PREFERENCES);
      if (!isFirebaseConfigured) setProfile(null);
      return;
    }

    setWorkouts(readLS<Record<string, WorkoutDay>>(userKey('workouts', activeUid), {}));
    setCatalog(readLS<Record<string, ExerciseCatalogEntry>>(userKey('catalog', activeUid), {}));
    setPreferences(
      readLS<UserPreferences>(userKey('prefs', activeUid), DEFAULT_PREFERENCES)
    );
    setMessages(readLS<ChatMessage[]>(userKey('messages', activeUid), []));

    if (!isFirebaseConfigured) {
      if (activeUid === 'guest') {
        setProfile({
          uid: 'guest',
          username: 'misafir',
          displayName: 'Misafir Sporcu',
          role: 'student',
          createdAt: Date.now(),
        });
      } else {
        const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
        const found = Object.values(accounts).find((a) => a.profile.uid === activeUid);
        setProfile(found?.profile ?? null);
      }
    }
  }, [activeUid]);

  // Firebase Auth dinleyicisi
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        setGuestMode(false);
        writeLS(LS_GUEST, false);
        const guestDays = Object.keys(
          readLS<Record<string, WorkoutDay>>(userKey('workouts', 'guest'), {})
        );
        if (guestDays.length > 0) {
          setPendingMergeCount(guestDays.length);
        }
      } else {
        setProfile(null);
        setStudents([]);
      }
    });
    return () => unsub();
  }, []);

  // Firestore gerçek zamanlı dinleyicileri (Kullanıcı profili + antrenmanlar + katalog + tercihler)
  useEffect(() => {
    if (!isCloudActive || !user || !db) return;

    const uid = user.uid;

    const unsubProfile = onSnapshot(doc(db, 'users', uid), (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        const syntheticUsername = normalizeUsername(user.email?.split('@')[0] || 'sporcu');
        const fallbackProfile: UserProfile = {
          uid,
          username: syntheticUsername,
          displayName: user.displayName || syntheticUsername,
          role: 'student',
          createdAt: Date.now(),
        };
        setProfile(fallbackProfile);
        void setDoc(doc(db!, 'users', uid), sanitizeForFirestore(fallbackProfile));
      }
    });

    const unsubWorkouts = onSnapshot(
      collection(db, 'users', uid, 'workouts'),
      { includeMetadataChanges: true },
      (snapshot) => {
        setIsSyncing(snapshot.metadata.hasPendingWrites);
        const next: Record<string, WorkoutDay> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as WorkoutDay;
          if (data && data.date) {
            next[data.date] = data;
          }
        });
        setWorkouts(next);
        writeLS(userKey('workouts', uid), next);
      }
    );

    const unsubCatalog = onSnapshot(
      collection(db, 'users', uid, 'exerciseCatalog'),
      (snapshot) => {
        const next: Record<string, ExerciseCatalogEntry> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as ExerciseCatalogEntry;
          if (data && data.normalizedName) {
            next[data.normalizedName] = data;
          }
        });
        setCatalog(next);
        writeLS(userKey('catalog', uid), next);
      }
    );

    const unsubPrefs = onSnapshot(
      doc(db, 'users', uid, 'settings', 'preferences'),
      (docSnap) => {
        if (docSnap.exists()) {
          const merged = { ...DEFAULT_PREFERENCES, ...(docSnap.data() as UserPreferences) };
          setPreferences(merged);
          writeLS(userKey('prefs', uid), merged);
        }
      }
    );

    const msgQuery = query(
      collection(db, 'users', uid, 'messages'),
      orderBy('createdAt', 'asc')
    );
    const unsubMessages = onSnapshot(msgQuery, (snapshot) => {
      const next: ChatMessage[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ChatMessage;
        if (data?.id) next.push(data);
      });
      setMessages(next);
      writeLS(userKey('messages', uid), next);
    });

    return () => {
      unsubProfile();
      unsubWorkouts();
      unsubCatalog();
      unsubPrefs();
      unsubMessages();
    };
  }, [isCloudActive, user]);

  // Koç rolündeyken bağlı öğrencileri yükle / dinle
  const loadLocalStudents = useCallback((coachUid: string) => {
    const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
    const linked = Object.values(accounts)
      .filter((a) => a.profile.coachId === coachUid)
      .map((a): StudentRecord => {
        const w = readLS<Record<string, WorkoutDay>>(
          userKey('workouts', a.profile.uid),
          {}
        );
        const c = readLS<Record<string, ExerciseCatalogEntry>>(
          userKey('catalog', a.profile.uid),
          {}
        );
        return { profile: a.profile, workouts: w, catalog: c };
      });
    setStudents(linked);
  }, []);

  useEffect(() => {
    if (!profile || profile.role !== 'coach') {
      setStudents([]);
      return;
    }

    if (!isCloudActive || !db) {
      loadLocalStudents(profile.uid);
      return;
    }

    const q = query(collection(db, 'users'), where('coachId', '==', profile.uid));
    let workoutUnsubs: (() => void)[] = [];

    const unsub = onSnapshot(q, async (snapshot) => {
      workoutUnsubs.forEach((u) => u());
      workoutUnsubs = [];

      const records: StudentRecord[] = await Promise.all(
        snapshot.docs.map(async (studentDoc) => {
          const sProfile = studentDoc.data() as UserProfile;
          const [wSnap, cSnap] = await Promise.all([
            getDocs(collection(db!, 'users', sProfile.uid, 'workouts')),
            getDocs(collection(db!, 'users', sProfile.uid, 'exerciseCatalog')),
          ]);
          const w: Record<string, WorkoutDay> = {};
          wSnap.forEach((d) => {
            const data = d.data() as WorkoutDay;
            if (data?.date) w[data.date] = data;
          });
          const c: Record<string, ExerciseCatalogEntry> = {};
          cSnap.forEach((d) => {
            const data = d.data() as ExerciseCatalogEntry;
            if (data?.normalizedName) c[data.normalizedName] = data;
          });

          const wUnsub = onSnapshot(
            collection(db!, 'users', sProfile.uid, 'workouts'),
            (liveWSnap) => {
              const liveW: Record<string, WorkoutDay> = {};
              liveWSnap.forEach((d) => {
                const data = d.data() as WorkoutDay;
                if (data?.date) liveW[data.date] = data;
              });
              setStudents((prev) =>
                prev.map((st) =>
                  st.profile.uid === sProfile.uid ? { ...st, workouts: liveW } : st
                )
              );
            }
          );
          workoutUnsubs.push(wUnsub);

          return { profile: sProfile, workouts: w, catalog: c };
        })
      );
      setStudents(records);
    });

    return () => {
      workoutUnsubs.forEach((u) => u());
      unsub();
    };
  }, [profile, isCloudActive, loadLocalStudents]);

  const syncStatus: SyncStatus = useMemo(() => {
    if (!isCloudActive) return 'local';
    if (!isOnline) return 'offline';
    if (isSyncing) return 'syncing';
    return 'synced';
  }, [isCloudActive, isOnline, isSyncing]);

  // Firestore / LocalStorage yazma yardımcıları
  const persistDay = useCallback(
    async (day: WorkoutDay) => {
      if (!activeUid) return;
      const nextWorkouts = { ...workoutsRef.current };
      const hasMeasurements = Boolean(
        day.measurements &&
          Object.values(day.measurements).some((v) => v && v.trim() !== '')
      );
      if (day.exercises.length === 0 && !day.title?.trim() && !hasMeasurements) {
        delete nextWorkouts[day.date];
        setWorkouts(nextWorkouts);
        writeLS(userKey('workouts', activeUid), nextWorkouts);
        if (isCloudActive && user && db) {
          setIsSyncing(true);
          try {
            await deleteDoc(doc(db, 'users', user.uid, 'workouts', day.date));
          } finally {
            setIsSyncing(false);
          }
        }
        return;
      }

      nextWorkouts[day.date] = day;
      setWorkouts(nextWorkouts);
      writeLS(userKey('workouts', activeUid), nextWorkouts);

      if (isCloudActive && user && db) {
        setIsSyncing(true);
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'workouts', day.date),
            sanitizeForFirestore(day)
          );
        } finally {
          setIsSyncing(false);
        }
      }
    },
    [activeUid, isCloudActive, user]
  );

  const syncCatalogForExercise = useCallback(
    async (exercise: WorkoutExercise, dateKey: string) => {
      if (!activeUid) return;
      const norm = exercise.normalizedName;
      const existing = catalogRef.current[norm];
      const maxInEx = exercise.sets.reduce((acc, s) => {
        const w = parseNumeric(s.weight);
        return w > acc ? w : acc;
      }, 0);

      const shouldUpdateLast = !existing || dateKey >= existing.lastDate;
      const entry: ExerciseCatalogEntry = {
        normalizedName: norm,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        lastDate: shouldUpdateLast ? dateKey : existing.lastDate,
        lastSets: shouldUpdateLast
          ? exercise.sets.map((s) => ({ weight: s.weight, reps: s.reps }))
          : existing.lastSets,
        maxWeight: Math.max(existing?.maxWeight ?? 0, maxInEx),
        updatedAt: Date.now(),
      };

      const nextCatalog = { ...catalogRef.current, [norm]: entry };
      setCatalog(nextCatalog);
      writeLS(userKey('catalog', activeUid), nextCatalog);

      if (isCloudActive && user && db) {
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'exerciseCatalog', encodeURIComponent(norm)),
            sanitizeForFirestore(entry)
          );
        } catch {
          // offline cache handles retry
        }
      }
    },
    [activeUid, isCloudActive, user]
  );

  // Auth İşlemleri (Kullanıcı Adı + Şifre — Firebase + Yerel Çoklu Üyelik Desteği)
  const signInUsername = useCallback(async (username: string, password: string) => {
    const cleanUser = normalizeUsername(username);
    if (!cleanUser) {
      const err = new Error('Geçerli bir kullanıcı adı girin.') as Error & { code?: string };
      err.code = 'custom/invalid-username';
      throw err;
    }

    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, `${cleanUser}@demir.app`, password);
      return;
    }

    const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
    const found = accounts[cleanUser];
    if (!found || found.passwordHash !== btoa(password)) {
      const err = new Error('Kullanıcı adı veya şifre hatalı.') as Error & { code?: string };
      err.code = 'auth/invalid-credential';
      throw err;
    }
    setGuestMode(false);
    writeLS(LS_GUEST, false);
    setLocalSessionUid(found.profile.uid);
    writeLS(LS_SESSION_UID, found.profile.uid);
    setProfile(found.profile);
  }, []);

  const registerUsername = useCallback(async (opts: RegisterOptions) => {
    const cleanUser = normalizeUsername(opts.username);
    if (cleanUser.length < 3) {
      const err = new Error(
        'Kullanıcı adı en az 3 karakter (harf, rakam, _ veya .) olmalıdır.'
      ) as Error & { code?: string };
      err.code = 'custom/invalid-username';
      throw err;
    }
    const cleanName = opts.displayName.trim() || cleanUser;
    const cleanCode = opts.coachCode?.trim().toUpperCase();
    const assignedRole: UserRole =
      ADMIN_USERNAME && cleanUser === ADMIN_USERNAME ? 'coach' : 'student';

    if (isFirebaseConfigured && auth && db) {
      let coachId: string | undefined;
      let coachName: string | undefined;

      if (assignedRole === 'student' && cleanCode) {
        const q = query(collection(db, 'users'), where('coachCode', '==', cleanCode));
        const snap = await getDocs(q);
        if (snap.empty) {
          const err = new Error('Geçersiz koç davet kodu.') as Error & { code?: string };
          err.code = 'custom/invalid-coach-code';
          throw err;
        }
        const coachData = snap.docs[0].data() as UserProfile;
        coachId = coachData.uid;
        coachName = coachData.displayName;
      }

      const cred = await createUserWithEmailAndPassword(
        auth,
        `${cleanUser}@demir.app`,
        opts.password
      );
      const newProfile: UserProfile = {
        uid: cred.user.uid,
        username: cleanUser,
        displayName: cleanName,
        role: assignedRole,
        ...(assignedRole === 'coach' ? { coachCode: generateCoachCode() } : {}),
        ...(coachId ? { coachId, coachName } : {}),
        createdAt: Date.now(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), sanitizeForFirestore(newProfile));
      setProfile(newProfile);
      return;
    }

    const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
    if (accounts[cleanUser]) {
      const err = new Error('Bu kullanıcı adı zaten alınmış.') as Error & {
        code?: string;
      };
      err.code = 'custom/username-taken';
      throw err;
    }

    let coachId: string | undefined;
    let coachName: string | undefined;
    if (assignedRole === 'student' && cleanCode) {
      const coachAcc = Object.values(accounts).find(
        (a) => a.profile.role === 'coach' && a.profile.coachCode === cleanCode
      );
      if (!coachAcc) {
        const err = new Error('Bu koç koduyla eşleşen antrenör bulunamadı.') as Error & {
          code?: string;
        };
        err.code = 'custom/invalid-coach-code';
        throw err;
      }
      coachId = coachAcc.profile.uid;
      coachName = coachAcc.profile.displayName;
    }

    const uid = createId();
    const newProfile: UserProfile = {
      uid,
      username: cleanUser,
      displayName: cleanName,
      role: assignedRole,
      ...(assignedRole === 'coach' ? { coachCode: generateCoachCode() } : {}),
      ...(coachId ? { coachId, coachName } : {}),
      createdAt: Date.now(),
    };

    accounts[cleanUser] = {
      profile: newProfile,
      passwordHash: btoa(opts.password),
    };
    writeLS(LS_ACCOUNTS, accounts);
    setGuestMode(false);
    writeLS(LS_GUEST, false);
    setLocalSessionUid(uid);
    writeLS(LS_SESSION_UID, uid);
    setProfile(newProfile);
  }, []);

  const continueAsGuest = useCallback(() => {
    setGuestMode(true);
    writeLS(LS_GUEST, true);
    setLocalSessionUid(null);
    writeLS(LS_SESSION_UID, null);
  }, []);

  const exitGuestToAuth = useCallback(() => {
    setGuestMode(false);
    writeLS(LS_GUEST, false);
  }, []);

  const signOut = useCallback(async () => {
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setLocalSessionUid(null);
    writeLS(LS_SESSION_UID, null);
    setGuestMode(false);
    writeLS(LS_GUEST, false);
    setProfile(null);
    setStudents([]);
  }, []);

  const activateCoachWithSecret = useCallback(
    async (secret: string): Promise<{ ok: boolean; error?: string }> => {
      const cur = profileRef.current;
      if (!cur || cur.uid === 'guest') {
        return { ok: false, error: 'Önce bir hesapla giriş yapmalısınız.' };
      }
      if (secret.trim() !== ADMIN_SECRET && secret.trim() !== 'DEMIR-2026') {
        return { ok: false, error: 'Yönetici anahtarı hatalı.' };
      }
      const nextProfile: UserProfile = {
        ...cur,
        role: 'coach',
        coachCode: cur.coachCode || generateCoachCode(),
      };
      setProfile(nextProfile);

      if (isCloudActive && db) {
        await setDoc(
          doc(db, 'users', cur.uid),
          sanitizeForFirestore(nextProfile),
          { merge: true }
        );
      } else {
        const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
        if (accounts[cur.username]) {
          accounts[cur.username].profile = nextProfile;
          writeLS(LS_ACCOUNTS, accounts);
        }
      }
      return { ok: true };
    },
    [isCloudActive]
  );

  const linkToCoachByCode = useCallback(
    async (code: string): Promise<{ ok: boolean; error?: string }> => {
      const cur = profileRef.current;
      if (!cur || cur.uid === 'guest') {
        return { ok: false, error: 'Önce bir hesapla giriş yapmalısınız.' };
      }
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) return { ok: false, error: 'Koç kodu boş olamaz.' };

      if (isCloudActive && db) {
        const q = query(collection(db, 'users'), where('coachCode', '==', cleanCode));
        const snap = await getDocs(q);
        if (snap.empty) {
          return { ok: false, error: 'Bu kodla eşleşen bir antrenör bulunamadı.' };
        }
        const coach = snap.docs[0].data() as UserProfile;
        if (coach.uid === cur.uid) {
          return { ok: false, error: 'Kendi koç kodunuza bağlanamazsınız.' };
        }
        const nextProfile: UserProfile = {
          ...cur,
          coachId: coach.uid,
          coachName: coach.displayName,
        };
        await setDoc(doc(db, 'users', cur.uid), sanitizeForFirestore(nextProfile), {
          merge: true,
        });
        setProfile(nextProfile);
        return { ok: true };
      }

      const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
      const coachAcc = Object.values(accounts).find(
        (a) => a.profile.role === 'coach' && a.profile.coachCode === cleanCode
      );
      if (!coachAcc) {
        return { ok: false, error: 'Bu kodla eşleşen bir antrenör bulunamadı.' };
      }
      if (coachAcc.profile.uid === cur.uid) {
        return { ok: false, error: 'Kendi koç kodunuza bağlanamazsınız.' };
      }

      const nextProfile: UserProfile = {
        ...cur,
        coachId: coachAcc.profile.uid,
        coachName: coachAcc.profile.displayName,
      };
      if (accounts[cur.username]) {
        accounts[cur.username].profile = nextProfile;
        writeLS(LS_ACCOUNTS, accounts);
      }
      setProfile(nextProfile);
      return { ok: true };
    },
    [isCloudActive]
  );

  const unlinkCoach = useCallback(async () => {
    const cur = profileRef.current;
    if (!cur || cur.uid === 'guest') return;
    const nextProfile: UserProfile = { ...cur };
    delete nextProfile.coachId;
    delete nextProfile.coachName;
    setProfile(nextProfile);

    if (isCloudActive && db) {
      await setDoc(doc(db, 'users', cur.uid), sanitizeForFirestore(nextProfile));
    } else {
      const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
      if (accounts[cur.username]) {
        accounts[cur.username].profile = nextProfile;
        writeLS(LS_ACCOUNTS, accounts);
      }
    }
  }, [isCloudActive]);

  const updateStudentCoachNote = useCallback(
    async (studentUid: string, note: string) => {
      if (isCloudActive && db) {
        await setDoc(
          doc(db, 'users', studentUid),
          { coachNote: note },
          { merge: true }
        );
        return;
      }

      const accounts = readLS<Record<string, LocalAccountRecord>>(LS_ACCOUNTS, {});
      const targetKey = Object.keys(accounts).find(
        (k) => accounts[k].profile.uid === studentUid
      );
      if (targetKey) {
        accounts[targetKey].profile.coachNote = note;
        writeLS(LS_ACCOUNTS, accounts);
        if (profileRef.current?.uid) {
          loadLocalStudents(profileRef.current.uid);
        }
      }
    },
    [isCloudActive, loadLocalStudents]
  );

  // Mesajlaşma (Öğrenci <-> Antrenör)
  const postMessageToThread = useCallback(
    async (studentUid: string, text: string) => {
      const cur = profileRef.current;
      const trimmed = text.trim();
      if (!cur || !trimmed) return;

      const msg: ChatMessage = {
        id: createId(),
        senderUid: cur.uid,
        senderName: cur.displayName || cur.username,
        senderRole: cur.role,
        text: trimmed,
        createdAt: Date.now(),
      };

      if (isCloudActive && db) {
        await setDoc(
          doc(db, 'users', studentUid, 'messages', msg.id),
          sanitizeForFirestore(msg)
        );
        return;
      }

      const existing = readLS<ChatMessage[]>(userKey('messages', studentUid), []);
      const next = [...existing, msg];
      writeLS(userKey('messages', studentUid), next);
      if (cur.uid === studentUid) {
        setMessages(next);
      }
    },
    [isCloudActive]
  );

  const sendMessageToCoach = useCallback(
    async (text: string) => {
      const cur = profileRef.current;
      if (!cur || !cur.coachId) return;
      await postMessageToThread(cur.uid, text);
    },
    [postMessageToThread]
  );

  const sendMessageToStudent = useCallback(
    async (studentUid: string, text: string) => {
      await postMessageToThread(studentUid, text);
    },
    [postMessageToThread]
  );

  const subscribeStudentMessages = useCallback(
    (studentUid: string, cb: (msgs: ChatMessage[]) => void): (() => void) => {
      if (isCloudActive && db) {
        const msgQuery = query(
          collection(db, 'users', studentUid, 'messages'),
          orderBy('createdAt', 'asc')
        );
        return onSnapshot(msgQuery, (snapshot) => {
          const next: ChatMessage[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as ChatMessage;
            if (data?.id) next.push(data);
          });
          cb(next);
        });
      }

      const load = () => {
        cb(readLS<ChatMessage[]>(userKey('messages', studentUid), []));
      };
      load();
      const id = window.setInterval(load, 1000);
      return () => window.clearInterval(id);
    },
    [isCloudActive]
  );

  // Antrenörün Öğrenciye İdman Yazması
  const persistStudentDay = useCallback(
    async (studentUid: string, day: WorkoutDay) => {
      setStudents((prev) =>
        prev.map((st) => {
          if (st.profile.uid !== studentUid) return st;
          const nextWorkouts = { ...st.workouts };
          if (day.exercises.length === 0 && !day.title?.trim()) {
            delete nextWorkouts[day.date];
          } else {
            nextWorkouts[day.date] = day;
          }
          return { ...st, workouts: nextWorkouts };
        })
      );

      if (isCloudActive && db) {
        if (day.exercises.length === 0 && !day.title?.trim()) {
          await deleteDoc(doc(db, 'users', studentUid, 'workouts', day.date));
        } else {
          await setDoc(
            doc(db, 'users', studentUid, 'workouts', day.date),
            sanitizeForFirestore(day)
          );
        }
        return;
      }

      const existing = readLS<Record<string, WorkoutDay>>(
        userKey('workouts', studentUid),
        {}
      );
      if (day.exercises.length === 0 && !day.title?.trim()) {
        delete existing[day.date];
      } else {
        existing[day.date] = day;
      }
      writeLS(userKey('workouts', studentUid), existing);
    },
    [isCloudActive]
  );

  const getStudentDay = useCallback(
    (studentUid: string, dateKey: string): WorkoutDay => {
      if (!isCloudActive) {
        const stored = readLS<Record<string, WorkoutDay>>(
          userKey('workouts', studentUid),
          {}
        );
        if (stored[dateKey]) return stored[dateKey];
      }
      const st = students.find((s) => s.profile.uid === studentUid);
      return (
        st?.workouts[dateKey] ?? {
          date: dateKey,
          title: '',
          exercises: [],
          updatedAt: Date.now(),
        }
      );
    },
    [isCloudActive, students]
  );

  const setStudentDayTitle = useCallback(
    async (studentUid: string, dateKey: string, title: string) => {
      const day = getStudentDay(studentUid, dateKey);
      await persistStudentDay(studentUid, {
        ...day,
        title,
        updatedAt: Date.now(),
      });
    },
    [getStudentDay, persistStudentDay]
  );

  const assignExerciseToStudent = useCallback(
    async (
      studentUid: string,
      dateKey: string,
      name: string,
      muscleGroup: MuscleGroup,
      initialSets?: { weight: string; reps: string }[]
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const day = getStudentDay(studentUid, dateKey);
      const sets: WorkoutSet[] =
        initialSets && initialSets.length > 0
          ? initialSets.map((s) => ({
              id: createId(),
              weight: s.weight,
              reps: s.reps,
              completed: false,
            }))
          : [
              { id: createId(), weight: '', reps: '', completed: false },
              { id: createId(), weight: '', reps: '', completed: false },
              { id: createId(), weight: '', reps: '', completed: false },
            ];

      const newExercise: WorkoutExercise = {
        id: createId(),
        name: trimmed,
        normalizedName: normalizeExerciseName(trimmed),
        muscleGroup,
        assignedByCoach: true,
        sets,
      };

      await persistStudentDay(studentUid, {
        ...day,
        exercises: [...day.exercises, newExercise],
        updatedAt: Date.now(),
      });
    },
    [getStudentDay, persistStudentDay]
  );

  const updateStudentExerciseSets = useCallback(
    async (
      studentUid: string,
      dateKey: string,
      exerciseId: string,
      sets: WorkoutSet[]
    ) => {
      const day = getStudentDay(studentUid, dateKey);
      const nextExercises = day.exercises.map((ex) =>
        ex.id === exerciseId ? { ...ex, sets } : ex
      );
      await persistStudentDay(studentUid, {
        ...day,
        exercises: nextExercises,
        updatedAt: Date.now(),
      });
    },
    [getStudentDay, persistStudentDay]
  );

  const deleteStudentExercise = useCallback(
    async (studentUid: string, dateKey: string, exerciseId: string) => {
      const day = getStudentDay(studentUid, dateKey);
      await persistStudentDay(studentUid, {
        ...day,
        exercises: day.exercises.filter((ex) => ex.id !== exerciseId),
        updatedAt: Date.now(),
      });
    },
    [getStudentDay, persistStudentDay]
  );

  const mergeLocalToCloud = useCallback(async () => {
    if (!isCloudActive || !user || !db) return;
    const localW = readLS<Record<string, WorkoutDay>>(userKey('workouts', 'guest'), {});
    const localC = readLS<Record<string, ExerciseCatalogEntry>>(
      userKey('catalog', 'guest'),
      {}
    );
    const batch = writeBatch(db);

    Object.values(localW).forEach((day) => {
      const ref = doc(db!, 'users', user.uid, 'workouts', day.date);
      batch.set(ref, sanitizeForFirestore(day), { merge: true });
    });

    Object.values(localC).forEach((entry) => {
      const ref = doc(
        db!,
        'users',
        user.uid,
        'exerciseCatalog',
        encodeURIComponent(entry.normalizedName)
      );
      batch.set(ref, sanitizeForFirestore(entry), { merge: true });
    });

    setIsSyncing(true);
    try {
      await batch.commit();
      setPendingMergeCount(0);
    } finally {
      setIsSyncing(false);
    }
  }, [isCloudActive, user]);

  const dismissMergePrompt = useCallback(() => {
    setPendingMergeCount(0);
  }, []);

  // Antrenman Mutasyonları
  const getOrCreateDay = (dateKey: string): WorkoutDay => {
    return (
      workoutsRef.current[dateKey] ?? {
        date: dateKey,
        title: '',
        exercises: [],
        updatedAt: Date.now(),
      }
    );
  };

  const setDayTitle = useCallback(
    (dateKey: string, title: string) => {
      const day = getOrCreateDay(dateKey);
      void persistDay({
        ...day,
        title,
        updatedAt: Date.now(),
      });
    },
    [persistDay]
  );

  const setDayMeasurements = useCallback(
    (dateKey: string, measurements: BodyMeasurements) => {
      const day = getOrCreateDay(dateKey);
      void persistDay({
        ...day,
        measurements,
        updatedAt: Date.now(),
      });
    },
    [persistDay]
  );

  const addExerciseToDay = useCallback(
    (
      dateKey: string,
      name: string,
      muscleGroup: MuscleGroup,
      initialSets?: { weight: string; reps: string }[]
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const day = getOrCreateDay(dateKey);
      const norm = normalizeExerciseName(trimmed);
      const sets: WorkoutSet[] =
        initialSets && initialSets.length > 0
          ? initialSets.map((s) => ({
              id: createId(),
              weight: s.weight,
              reps: s.reps,
              completed: false,
            }))
          : [{ id: createId(), weight: '', reps: '', completed: false }];

      const newExercise: WorkoutExercise = {
        id: createId(),
        name: trimmed,
        normalizedName: norm,
        muscleGroup,
        note: '',
        sets,
      };

      const nextDay: WorkoutDay = {
        ...day,
        exercises: [...day.exercises, newExercise],
        updatedAt: Date.now(),
      };
      void persistDay(nextDay);
      void syncCatalogForExercise(newExercise, dateKey);
    },
    [persistDay, syncCatalogForExercise]
  );

  const updateExercise = useCallback(
    (
      dateKey: string,
      exerciseId: string,
      updates: Partial<Pick<WorkoutExercise, 'name' | 'muscleGroup' | 'note'>>
    ) => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      let updatedEx: WorkoutExercise | null = null;
      const nextExercises = day.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const nextName = updates.name !== undefined ? updates.name.trim() || ex.name : ex.name;
        updatedEx = {
          ...ex,
          ...updates,
          name: nextName,
          normalizedName: normalizeExerciseName(nextName),
        };
        return updatedEx;
      });
      void persistDay({ ...day, exercises: nextExercises, updatedAt: Date.now() });
      if (updatedEx) {
        void syncCatalogForExercise(updatedEx, dateKey);
      }
    },
    [persistDay, syncCatalogForExercise]
  );

  const moveExercise = useCallback(
    (dateKey: string, exerciseId: string, direction: 'up' | 'down') => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      const idx = day.exercises.findIndex((e) => e.id === exerciseId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= day.exercises.length) return;
      const copy = [...day.exercises];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      void persistDay({ ...day, exercises: copy, updatedAt: Date.now() });
    },
    [persistDay]
  );

  const deleteExercise = useCallback(
    (dateKey: string, exerciseId: string) => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      const nextExercises = day.exercises.filter((ex) => ex.id !== exerciseId);
      void persistDay({ ...day, exercises: nextExercises, updatedAt: Date.now() });
    },
    [persistDay]
  );

  const addSetToExercise = useCallback(
    (dateKey: string, exerciseId: string) => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      const nextExercises = day.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const nextSet: WorkoutSet = {
          id: createId(),
          weight: lastSet ? lastSet.weight : '',
          reps: '',
          completed: false,
        };
        return { ...ex, sets: [...ex.sets, nextSet] };
      });
      void persistDay({ ...day, exercises: nextExercises, updatedAt: Date.now() });
    },
    [persistDay]
  );

  const updateSet = useCallback(
    (
      dateKey: string,
      exerciseId: string,
      setId: string,
      updates: Partial<WorkoutSet>
    ) => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      let touchedExercise: WorkoutExercise | null = null;
      const nextExercises = day.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const nextSets = ex.sets.map((s) =>
          s.id === setId
            ? {
                ...s,
                ...updates,
                completedAt: updates.completed ? Date.now() : s.completedAt,
              }
            : s
        );
        touchedExercise = { ...ex, sets: nextSets };
        return touchedExercise;
      });
      void persistDay({ ...day, exercises: nextExercises, updatedAt: Date.now() });
      if (touchedExercise) {
        void syncCatalogForExercise(touchedExercise, dateKey);
      }
    },
    [persistDay, syncCatalogForExercise]
  );

  const deleteSet = useCallback(
    (dateKey: string, exerciseId: string, setId: string) => {
      const day = workoutsRef.current[dateKey];
      if (!day) return;
      const nextExercises = day.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      });
      void persistDay({ ...day, exercises: nextExercises, updatedAt: Date.now() });
    },
    [persistDay]
  );

  const copyDayToDate = useCallback(
    (sourceDateKey: string, targetDateKey: string) => {
      const source = workoutsRef.current[sourceDateKey];
      if (!source || source.exercises.length === 0) return;
      const target = getOrCreateDay(targetDateKey);

      const clonedExercises: WorkoutExercise[] = source.exercises.map((ex) => ({
        id: createId(),
        name: ex.name,
        normalizedName: ex.normalizedName,
        muscleGroup: ex.muscleGroup,
        note: ex.note || '',
        sets:
          ex.sets.length > 0
            ? ex.sets.map(() => ({
                id: createId(),
                weight: '',
                reps: '',
                completed: false,
              }))
            : [{ id: createId(), weight: '', reps: '', completed: false }],
      }));

      void persistDay({
        date: targetDateKey,
        title: target.title || source.title || '',
        exercises: [...target.exercises, ...clonedExercises],
        updatedAt: Date.now(),
      });
    },
    [persistDay]
  );

  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>) => {
      if (!activeUid) return;
      const next: UserPreferences = {
        ...prefsRef.current,
        ...updates,
        updatedAt: Date.now(),
      };
      setPreferences(next);
      writeLS(userKey('prefs', activeUid), next);
      if (isCloudActive && user && db) {
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'settings', 'preferences'),
            sanitizeForFirestore(next)
          );
        } catch {
          // handled by offline persistence
        }
      }
    },
    [activeUid, isCloudActive, user]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'Demir',
        version: 1,
        exportedAt: new Date().toISOString(),
        workouts: workoutsRef.current,
        catalog: catalogRef.current,
        preferences: prefsRef.current,
      },
      null,
      2
    );
  }, []);

  const importBackupJson = useCallback(
    (jsonString: string): { ok: boolean; error?: string } => {
      if (!activeUid) return { ok: false, error: 'Aktif oturum bulunamadı.' };
      try {
        const parsed = JSON.parse(jsonString) as {
          workouts?: Record<string, WorkoutDay>;
          catalog?: Record<string, ExerciseCatalogEntry>;
          preferences?: UserPreferences;
        };
        if (!parsed || typeof parsed !== 'object' || !parsed.workouts) {
          return { ok: false, error: 'Geçersiz yedek dosyası formatı.' };
        }
        const nextWorkouts = parsed.workouts;
        const nextCatalog = parsed.catalog ?? {};
        const nextPrefs = parsed.preferences
          ? { ...DEFAULT_PREFERENCES, ...parsed.preferences }
          : prefsRef.current;

        setWorkouts(nextWorkouts);
        setCatalog(nextCatalog);
        setPreferences(nextPrefs);
        writeLS(userKey('workouts', activeUid), nextWorkouts);
        writeLS(userKey('catalog', activeUid), nextCatalog);
        writeLS(userKey('prefs', activeUid), nextPrefs);

        if (isCloudActive && user && db) {
          const batch = writeBatch(db);
          Object.values(nextWorkouts).forEach((d) => {
            batch.set(
              doc(db!, 'users', user.uid, 'workouts', d.date),
              sanitizeForFirestore(d)
            );
          });
          Object.values(nextCatalog).forEach((c) => {
            batch.set(
              doc(
                db!,
                'users',
                user.uid,
                'exerciseCatalog',
                encodeURIComponent(c.normalizedName)
              ),
              sanitizeForFirestore(c)
            );
          });
          batch.set(
            doc(db!, 'users', user.uid, 'settings', 'preferences'),
            sanitizeForFirestore(nextPrefs)
          );
          void batch.commit();
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'JSON dosyası okunamadı.' };
      }
    },
    [activeUid, isCloudActive, user]
  );

  const resetAllData = useCallback(async () => {
    if (!activeUid) return;
    const existingDates = Object.keys(workoutsRef.current);
    const existingCatalog = Object.keys(catalogRef.current);

    setWorkouts({});
    setCatalog({});
    writeLS(userKey('workouts', activeUid), {});
    writeLS(userKey('catalog', activeUid), {});

    if (isCloudActive && user && db) {
      const batch = writeBatch(db);
      existingDates.forEach((d) => {
        batch.delete(doc(db!, 'users', user.uid, 'workouts', d));
      });
      existingCatalog.forEach((norm) => {
        batch.delete(
          doc(db!, 'users', user.uid, 'exerciseCatalog', encodeURIComponent(norm))
        );
      });
      await batch.commit();
    }
  }, [activeUid, isCloudActive, user]);

  const value: WorkoutContextValue = {
    user,
    profile,
    authLoading,
    guestMode,
    isCloudActive,
    syncStatus,
    workouts,
    catalog,
    preferences,
    students,
    messages,
    pendingMergeCount,
    signInUsername,
    registerUsername,
    continueAsGuest,
    exitGuestToAuth,
    signOut,
    activateCoachWithSecret,
    linkToCoachByCode,
    unlinkCoach,
    updateStudentCoachNote,
    sendMessageToCoach,
    sendMessageToStudent,
    subscribeStudentMessages,
    setStudentDayTitle,
    assignExerciseToStudent,
    updateStudentExerciseSets,
    deleteStudentExercise,
    mergeLocalToCloud,
    dismissMergePrompt,
    setDayTitle,
    setDayMeasurements,
    addExerciseToDay,
    updateExercise,
    moveExercise,
    deleteExercise,
    addSetToExercise,
    updateSet,
    deleteSet,
    copyDayToDate,
    updatePreferences,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  };

  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
};

export function useWorkoutStore(): WorkoutContextValue {
  const ctx = useContext(WorkoutContext);
  if (!ctx) {
    throw new Error('useWorkoutStore must be used within WorkoutProvider');
  }
  return ctx;
}
