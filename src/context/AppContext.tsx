import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  BodyLog,
  CommunityPost,
  ConnectedDevice,
  JarvisMessage,
  LeaderboardEntry,
  MartialProgress,
  MealLog,
  NavPageId,
  SkincareLog,
  todayDateStr,
  UserChallenge,
  UserProfile,
  WorkoutLog,
} from '../types';
import { MARTIAL_DISCIPLINES } from '../data/martialArts';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  authError: string | null;
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  profile: UserProfile | null;
  bodyLogs: BodyLog[];
  mealLogs: MealLog[];
  workouts: WorkoutLog[];
  martialMap: Record<string, MartialProgress>;
  skincareLogs: SkincareLog[];
  jarvisChats: JarvisMessage[];
  devices: ConnectedDevice[];
  challenges: Record<string, UserChallenge>;
  communityPosts: CommunityPost[];
  leaderboard: LeaderboardEntry[];

  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshAllData: () => Promise<void>;

  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  addBodyLog: (entry: Omit<BodyLog, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  quickAddWater: (liters?: number) => Promise<void>;
  addMealLog: (entry: Omit<MealLog, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  deleteMealLog: (id: string) => Promise<void>;
  addWorkoutLog: (entry: Omit<WorkoutLog, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  deleteWorkoutLog: (id: string) => Promise<void>;
  saveMartialProgress: (
    disciplineId: string,
    updates: Partial<Omit<MartialProgress, 'uid' | 'disciplineId' | 'updatedAt'>>
  ) => Promise<void>;
  saveSkincareLog: (entry: Omit<SkincareLog, 'id' | 'uid' | 'updatedAt'>) => Promise<void>;
  appendJarvisMessage: (msg: Omit<JarvisMessage, 'id' | 'uid' | 'createdAt'>) => Promise<void>;
  clearJarvisHistory: () => Promise<void>;
  saveDeviceState: (
    deviceId: string,
    data: Omit<ConnectedDevice, 'id' | 'uid' | 'updatedAt'>
  ) => Promise<void>;
  removeDeviceState: (deviceId: string) => Promise<void>;
  createCommunityPost: (
    text: string,
    category: CommunityPost['category']
  ) => Promise<void>;
  likeCommunityPost: (postId: string) => Promise<void>;
  saveChallengeProgress: (
    challengeId: string,
    title: string,
    progress: number,
    target: number
  ) => Promise<void>;
  syncLeaderboardEntry: () => Promise<void>;
  exportAllDataJson: () => string;
  deleteAllUserData: () => Promise<void>;
  buildJarvisContext: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as Partial<T>;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<NavPageId>('home');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bodyLogs, setBodyLogs] = useState<BodyLog[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [martialMap, setMartialMap] = useState<Record<string, MartialProgress>>({});
  const [skincareLogs, setSkincareLogs] = useState<SkincareLog[]>([]);
  const [jarvisChats, setJarvisChats] = useState<JarvisMessage[]>([]);
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [challenges, setChallenges] = useState<Record<string, UserChallenge>>({});
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3400);
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const ensureProfile = useCallback(async (u: User): Promise<UserProfile> => {
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const fresh: UserProfile = {
      uid: u.uid,
      displayName: (u.displayName || u.email?.split('@')[0] || 'Athlete').slice(0, 100),
      email: u.email || undefined,
      goal: 'muscle_building',
      experienceLevel: 'intermediate',
      dietPreference: 'non_vegetarian',
      allergies: '',
      budget: 'moderate',
      activityLevel: 'moderate',
      equipment: 'Full gym access',
      heightCm: 175,
      targetWeightKg: 72,
      dailyCalorieTarget: 2400,
      dailyProteinTarget: 140,
      dailyWaterTargetL: 3.2,
      unitSystem: 'metric',
      sharePublicProfile: false,
      shareOnLeaderboard: false,
      rememberGoalsForJarvis: true,
      jarvisNotes: '',
      skincareReminderMorning: '07:30',
      skincareReminderNight: '22:00',
    };
    await setDoc(
      ref,
      cleanUndefined({
        ...fresh,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return fresh;
  }, []);

  const refreshAllData = useCallback(async () => {
    const u = auth.currentUser;
    if (!u) return;
    setDataLoading(true);
    try {
      const prof = await ensureProfile(u);
      setProfile(prof);

      const queries = [
        { name: 'bodyLogs', p: getDocs(query(collection(db, 'users', u.uid, 'bodyLogs'), where('uid', '==', u.uid), limit(60))) },
        { name: 'mealLogs', p: getDocs(query(collection(db, 'users', u.uid, 'mealLogs'), where('uid', '==', u.uid), limit(80))) },
        { name: 'workouts', p: getDocs(query(collection(db, 'users', u.uid, 'workouts'), where('uid', '==', u.uid), limit(50))) },
        { name: 'martialProgress', p: getDocs(query(collection(db, 'users', u.uid, 'martialProgress'), where('uid', '==', u.uid), limit(20))) },
        { name: 'skincareLogs', p: getDocs(query(collection(db, 'users', u.uid, 'skincareLogs'), where('uid', '==', u.uid), limit(30))) },
        { name: 'jarvisChats', p: getDocs(query(collection(db, 'users', u.uid, 'jarvisChats'), where('uid', '==', u.uid), limit(60))) },
        { name: 'connectedDevices', p: getDocs(query(collection(db, 'users', u.uid, 'connectedDevices'), where('uid', '==', u.uid), limit(20))) },
        { name: 'challenges', p: getDocs(query(collection(db, 'users', u.uid, 'challenges'), where('uid', '==', u.uid), limit(20))) },
        { name: 'communityPosts', p: getDocs(query(collection(db, 'communityPosts'), where('likesCount', '>=', 0), limit(30))) },
        { name: 'communityLeaderboard', p: getDocs(query(collection(db, 'communityLeaderboard'), where('points', '>=', 0), limit(25))) },
      ];

      const settled = await Promise.allSettled(queries.map((q) => q.p));
      const failedNames: string[] = [];
      const getDocsOrNull = (idx: number) => {
        const res = settled[idx];
        if (res.status === 'fulfilled') return res.value;
        failedNames.push(queries[idx].name);
        console.error(`Data load error [${queries[idx].name}]:`, res.reason);
        return null;
      };

      const bodySnap = getDocsOrNull(0);
      const mealSnap = getDocsOrNull(1);
      const workoutSnap = getDocsOrNull(2);
      const martialSnap = getDocsOrNull(3);
      const skinSnap = getDocsOrNull(4);
      const chatSnap = getDocsOrNull(5);
      const devSnap = getDocsOrNull(6);
      const chalSnap = getDocsOrNull(7);
      const postSnap = getDocsOrNull(8);
      const lbSnap = getDocsOrNull(9);

      if (bodySnap) {
        setBodyLogs(
          bodySnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as BodyLog) }))
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
      if (mealSnap) {
        setMealLogs(
          mealSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as MealLog) }))
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
      if (workoutSnap) {
        setWorkouts(
          workoutSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as WorkoutLog) }))
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
      if (martialSnap) {
        const mMap: Record<string, MartialProgress> = {};
        martialSnap.docs.forEach((d) => {
          const data = d.data() as MartialProgress;
          mMap[data.disciplineId] = data;
        });
        setMartialMap(mMap);
      }
      if (skinSnap) {
        setSkincareLogs(
          skinSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as SkincareLog) }))
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
      if (chatSnap) {
        setJarvisChats(
          chatSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as JarvisMessage) }))
            .sort((a, b) => {
              const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
              const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
              return ta - tb;
            })
        );
      }
      if (devSnap) {
        setDevices(devSnap.docs.map((d) => ({ id: d.id, ...(d.data() as ConnectedDevice) })));
      }
      if (chalSnap) {
        const cMap: Record<string, UserChallenge> = {};
        chalSnap.docs.forEach((d) => {
          const data = d.data() as UserChallenge;
          cMap[data.challengeId] = data;
        });
        setChallenges(cMap);
      }
      if (postSnap) {
        const posts = postSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as CommunityPost) }))
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
            const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
            return tb - ta;
          });
        setCommunityPosts(posts);
      }
      if (lbSnap) {
        setLeaderboard(
          lbSnap.docs
            .map((d) => d.data() as LeaderboardEntry)
            .sort((a, b) => b.points - a.points)
        );
      }
      if (failedNames.length > 0) {
        showToast(`Could not load: ${failedNames.join(', ')}.`);
      }
    } catch (error) {
      console.error('Data load error:', error);
      showToast('Some cloud records could not be loaded. Check connection or permissions.');
    } finally {
      setDataLoading(false);
    }
  }, [ensureProfile, showToast]);

  useEffect(() => {
    if (authReady && user) {
      void refreshAllData();
    } else if (authReady && !user) {
      setProfile(null);
      setBodyLogs([]);
      setMealLogs([]);
      setWorkouts([]);
      setMartialMap({});
      setSkincareLogs([]);
      setJarvisChats([]);
      setDevices([]);
      setChallenges({});
      setCommunityPosts([]);
      setLeaderboard([]);
    }
  }, [authReady, user, refreshAllData]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to ONE PIECE Body OS.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      setAuthError(msg);
      showToast('Google sign-in was cancelled or failed.');
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setActivePage('home');
    showToast('Signed out.');
  }, [showToast]);

  const saveProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user || !profile) return;
      const merged: UserProfile = { ...profile, ...updates, uid: user.uid };
      try {
        const ref = doc(db, 'users', user.uid);
        await updateDoc(
          ref,
          cleanUndefined({
            displayName: merged.displayName.slice(0, 100),
            email: merged.email,
            goal: merged.goal,
            experienceLevel: merged.experienceLevel,
            dietPreference: merged.dietPreference,
            allergies: (merged.allergies ?? '').slice(0, 300),
            budget: merged.budget,
            activityLevel: merged.activityLevel,
            equipment: (merged.equipment ?? '').slice(0, 300),
            heightCm: merged.heightCm,
            targetWeightKg: merged.targetWeightKg,
            dailyCalorieTarget: merged.dailyCalorieTarget,
            dailyProteinTarget: merged.dailyProteinTarget,
            dailyWaterTargetL: merged.dailyWaterTargetL,
            unitSystem: merged.unitSystem,
            sharePublicProfile: Boolean(merged.sharePublicProfile),
            shareOnLeaderboard: Boolean(merged.shareOnLeaderboard),
            rememberGoalsForJarvis: Boolean(merged.rememberGoalsForJarvis),
            jarvisNotes: (merged.jarvisNotes ?? '').slice(0, 1500),
            skincareReminderMorning: (merged.skincareReminderMorning ?? '').slice(0, 20),
            skincareReminderNight: (merged.skincareReminderNight ?? '').slice(0, 20),
            updatedAt: serverTimestamp(),
          })
        );
        setProfile(merged);
        showToast('Profile and preferences saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, profile, showToast]
  );

  const addBodyLog = useCallback(
    async (entry: Omit<BodyLog, 'id' | 'uid' | 'createdAt'>) => {
      if (!user) return;
      const id = makeId('body');
      const payload = cleanUndefined({
        ...entry,
        uid: user.uid,
        createdAt: serverTimestamp(),
      });
      try {
        await setDoc(doc(db, 'users', user.uid, 'bodyLogs', id), payload);
        setBodyLogs((prev) =>
          [{ id, ...entry, uid: user.uid }, ...prev].sort((a, b) => b.date.localeCompare(a.date))
        );
        showToast('Body log saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/bodyLogs/${id}`);
      }
    },
    [user, showToast]
  );

  const quickAddWater = useCallback(
    async (liters = 0.25) => {
      if (!user) return;
      const today = todayDateStr();
      const existing = bodyLogs.find((b) => b.date === today && b.source === 'manual');
      if (existing?.id) {
        const nextVal = Number(((existing.hydrationL ?? 0) + liters).toFixed(2));
        try {
          await updateDoc(doc(db, 'users', user.uid, 'bodyLogs', existing.id), {
            hydrationL: Math.min(15, nextVal),
          });
          setBodyLogs((prev) =>
            prev.map((b) => (b.id === existing.id ? { ...b, hydrationL: nextVal } : b))
          );
          showToast(`Added ${Math.round(liters * 1000)} ml water (${nextVal} L today).`);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/bodyLogs/${existing.id}`);
        }
      } else {
        await addBodyLog({ date: today, hydrationL: liters, source: 'manual' });
      }
    },
    [user, bodyLogs, addBodyLog, showToast]
  );

  const addMealLog = useCallback(
    async (entry: Omit<MealLog, 'id' | 'uid' | 'createdAt'>) => {
      if (!user) return;
      const id = makeId('meal');
      const cleanEntry = {
        uid: user.uid,
        date: entry.date,
        slot: entry.slot,
        name: entry.name.slice(0, 160),
        calories: Math.max(0, Math.min(6000, Number(entry.calories) || 0)),
        proteinG: Math.max(0, Math.min(400, Number(entry.proteinG) || 0)),
        carbsG: Math.max(0, Math.min(800, Number(entry.carbsG) || 0)),
        fatG: Math.max(0, Math.min(400, Number(entry.fatG) || 0)),
        fiberG: Math.max(0, Math.min(150, Number(entry.fiberG) || 0)),
        isVeg: Boolean(entry.isVeg),
        servingNote: entry.servingNote ? entry.servingNote.slice(0, 160) : undefined,
      };
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'mealLogs', id),
          cleanUndefined({ ...cleanEntry, createdAt: serverTimestamp() })
        );
        setMealLogs((prev) => [{ id, ...cleanEntry }, ...prev]);
        showToast(`Logged ${cleanEntry.name}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/mealLogs/${id}`);
      }
    },
    [user, showToast]
  );

  const deleteMealLog = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'mealLogs', id));
        setMealLogs((prev) => prev.filter((m) => m.id !== id));
        showToast('Meal removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/mealLogs/${id}`);
      }
    },
    [user, showToast]
  );

  const addWorkoutLog = useCallback(
    async (entry: Omit<WorkoutLog, 'id' | 'uid' | 'createdAt'>) => {
      if (!user) return;
      const id = makeId('wk');
      const cleanEntry = {
        uid: user.uid,
        date: entry.date,
        title: entry.title.slice(0, 140),
        split: entry.split.slice(0, 80),
        location: entry.location,
        durationMin: Math.max(1, Math.min(480, Number(entry.durationMin) || 30)),
        intensity: Math.max(1, Math.min(10, Number(entry.intensity) || 7)),
        totalVolumeKg: entry.totalVolumeKg !== undefined ? Math.max(0, Math.min(200000, entry.totalVolumeKg)) : undefined,
        exercisesSummary: entry.exercisesSummary.slice(0, 40).map((s) => String(s).slice(0, 120)),
        notes: entry.notes ? entry.notes.slice(0, 600) : undefined,
      };
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'workouts', id),
          cleanUndefined({ ...cleanEntry, createdAt: serverTimestamp() })
        );
        setWorkouts((prev) => [{ id, ...cleanEntry }, ...prev]);
        showToast(`Workout logged: ${cleanEntry.title}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/workouts/${id}`);
      }
    },
    [user, showToast]
  );

  const deleteWorkoutLog = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'workouts', id));
        setWorkouts((prev) => prev.filter((w) => w.id !== id));
        showToast('Workout removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/workouts/${id}`);
      }
    },
    [user, showToast]
  );

  const saveMartialProgress = useCallback(
    async (
      disciplineId: string,
      updates: Partial<Omit<MartialProgress, 'uid' | 'disciplineId' | 'updatedAt'>>
    ) => {
      if (!user) return;
      const existing = martialMap[disciplineId] ?? {
        uid: user.uid,
        disciplineId,
        enrolled: false,
        level: 1,
        sessionsCount: 0,
        totalMinutes: 0,
        completedTechniques: [],
      };
      const merged: MartialProgress = {
        ...existing,
        ...updates,
        uid: user.uid,
        disciplineId,
        level: Math.max(1, Math.min(5, Number(updates.level ?? existing.level) || 1)),
        sessionsCount: Math.max(0, Number(updates.sessionsCount ?? existing.sessionsCount) || 0),
        totalMinutes: Math.max(0, Number(updates.totalMinutes ?? existing.totalMinutes) || 0),
        completedTechniques: (updates.completedTechniques ?? existing.completedTechniques).slice(0, 50),
        notes: (updates.notes ?? existing.notes ?? '').slice(0, 600),
      };
      try {
        const ref = doc(db, 'users', user.uid, 'martialProgress', disciplineId);
        if (martialMap[disciplineId]) {
          await updateDoc(
            ref,
            cleanUndefined({
              enrolled: merged.enrolled,
              level: merged.level,
              sessionsCount: merged.sessionsCount,
              totalMinutes: merged.totalMinutes,
              completedTechniques: merged.completedTechniques,
              lastPracticed: merged.lastPracticed,
              notes: merged.notes,
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          await setDoc(ref, cleanUndefined({ ...merged, updatedAt: serverTimestamp() }));
        }
        setMartialMap((prev) => ({ ...prev, [disciplineId]: merged }));
        showToast('Martial arts progress updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/martialProgress/${disciplineId}`);
      }
    },
    [user, martialMap, showToast]
  );

  const saveSkincareLog = useCallback(
    async (entry: Omit<SkincareLog, 'id' | 'uid' | 'updatedAt'>) => {
      if (!user) return;
      const id = `${entry.date}_${entry.period}`;
      const existing = skincareLogs.find((s) => s.id === id);
      const cleanEntry = {
        uid: user.uid,
        date: entry.date,
        period: entry.period,
        completedSteps: entry.completedSteps.slice(0, 20),
        skinFeeling: (entry.skinFeeling ?? '').slice(0, 100),
        productNotes: (entry.productNotes ?? '').slice(0, 600),
      };
      try {
        const ref = doc(db, 'users', user.uid, 'skincareLogs', id);
        if (existing) {
          await updateDoc(ref, {
            completedSteps: cleanEntry.completedSteps,
            skinFeeling: cleanEntry.skinFeeling,
            productNotes: cleanEntry.productNotes,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, { ...cleanEntry, updatedAt: serverTimestamp() });
        }
        setSkincareLogs((prev) => {
          const rest = prev.filter((s) => s.id !== id);
          return [{ id, ...cleanEntry }, ...rest].sort((a, b) => b.date.localeCompare(a.date));
        });
        showToast(`${entry.period === 'morning' ? 'Morning' : 'Night'} skincare saved.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/skincareLogs/${id}`);
      }
    },
    [user, skincareLogs, showToast]
  );

  const appendJarvisMessage = useCallback(
    async (msg: Omit<JarvisMessage, 'id' | 'uid' | 'createdAt'>) => {
      if (!user) return;
      const id = makeId('msg');
      const cleanMsg = {
        uid: user.uid,
        role: msg.role,
        text: msg.text.slice(0, 6000),
        topic: (msg.topic || 'general').slice(0, 60),
        hasImage: Boolean(msg.hasImage),
      };
      try {
        await setDoc(doc(db, 'users', user.uid, 'jarvisChats', id), {
          ...cleanMsg,
          createdAt: serverTimestamp(),
        });
        setJarvisChats((prev) => [...prev, { id, ...cleanMsg }]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/jarvisChats/${id}`);
      }
    },
    [user]
  );

  const clearJarvisHistory = useCallback(async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      jarvisChats.forEach((m) => {
        if (m.id) batch.delete(doc(db, 'users', user.uid, 'jarvisChats', m.id));
      });
      await batch.commit();
      setJarvisChats([]);
      showToast('JARVIS chat history cleared.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/jarvisChats`);
    }
  }, [user, jarvisChats, showToast]);

  const saveDeviceState = useCallback(
    async (deviceId: string, data: Omit<ConnectedDevice, 'id' | 'uid' | 'updatedAt'>) => {
      if (!user) return;
      const exists = devices.some((d) => d.id === deviceId);
      const cleanData = cleanUndefined({
        uid: user.uid,
        provider: data.provider.slice(0, 60),
        label: data.label.slice(0, 120),
        status: data.status,
        lastSyncAt: data.lastSyncAt?.slice(0, 40),
        lastSummary: data.lastSummary?.slice(0, 400),
      });
      try {
        const ref = doc(db, 'users', user.uid, 'connectedDevices', deviceId);
        if (exists) {
          await updateDoc(ref, {
            label: cleanData.label,
            status: cleanData.status,
            ...(cleanData.lastSyncAt ? { lastSyncAt: cleanData.lastSyncAt } : {}),
            ...(cleanData.lastSummary ? { lastSummary: cleanData.lastSummary } : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, { ...cleanData, updatedAt: serverTimestamp() });
        }
        setDevices((prev) => {
          const rest = prev.filter((d) => d.id !== deviceId);
          return [{ id: deviceId, ...(cleanData as ConnectedDevice) }, ...rest];
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/connectedDevices/${deviceId}`);
      }
    },
    [user, devices]
  );

  const removeDeviceState = useCallback(
    async (deviceId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'connectedDevices', deviceId));
        setDevices((prev) => prev.filter((d) => d.id !== deviceId));
        showToast('Device disconnected.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/connectedDevices/${deviceId}`);
      }
    },
    [user, showToast]
  );

  const createCommunityPost = useCallback(
    async (text: string, category: CommunityPost['category']) => {
      if (!user || !profile) return;
      const id = makeId('post');
      const cleanName = (profile.displayName || 'Crew Member').slice(0, 80);
      const initial = cleanName.charAt(0).toUpperCase() || 'A';
      const entry = {
        authorId: user.uid,
        authorName: cleanName,
        authorInitial: initial,
        category,
        text: text.trim().slice(0, 1000),
        likesCount: 0,
      };
      try {
        await setDoc(doc(db, 'communityPosts', id), {
          ...entry,
          createdAt: serverTimestamp(),
        });
        setCommunityPosts((prev) => [{ id, ...entry }, ...prev]);
        showToast('Update posted to the crew.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `communityPosts/${id}`);
      }
    },
    [user, profile, showToast]
  );

  const likeCommunityPost = useCallback(
    async (postId: string) => {
      if (!user) return;
      try {
        const likeRef = doc(db, 'communityPosts', postId, 'likes', user.uid);
        const existing = await getDoc(likeRef);
        if (existing.exists()) {
          showToast('You already liked this update.');
          return;
        }
        const batch = writeBatch(db);
        batch.set(likeRef, { uid: user.uid, createdAt: serverTimestamp() });
        batch.update(doc(db, 'communityPosts', postId), { likesCount: increment(1) });
        await batch.commit();
        setCommunityPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, likesCount: (p.likesCount || 0) + 1 } : p))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `communityPosts/${postId}`);
      }
    },
    [user, showToast]
  );

  const saveChallengeProgress = useCallback(
    async (challengeId: string, title: string, progress: number, target: number) => {
      if (!user) return;
      const safeProgress = Math.max(0, Math.min(target, progress));
      const completed = safeProgress >= target;
      const exists = Boolean(challenges[challengeId]);
      const data: UserChallenge = {
        uid: user.uid,
        challengeId,
        title: title.slice(0, 140),
        progress: safeProgress,
        target,
        completed,
      };
      try {
        const ref = doc(db, 'users', user.uid, 'challenges', challengeId);
        if (exists) {
          await updateDoc(ref, {
            progress: safeProgress,
            completed,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, { ...data, updatedAt: serverTimestamp() });
        }
        setChallenges((prev) => ({ ...prev, [challengeId]: data }));
        showToast(completed ? `Challenge completed: ${title}` : 'Challenge progress saved.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/challenges/${challengeId}`);
      }
    },
    [user, challenges, showToast]
  );

  const syncLeaderboardEntry = useCallback(async () => {
    if (!user || !profile) return;
    if (!profile.shareOnLeaderboard) {
      try {
        await deleteDoc(doc(db, 'communityLeaderboard', user.uid)).catch(() => {});
        setLeaderboard((prev) => prev.filter((e) => e.uid !== user.uid));
      } catch {
        // Ignore if not present
      }
      return;
    }
    const martialSessions = Object.values(martialMap).reduce((sum, m) => sum + (m.sessionsCount || 0), 0);
    const points = workouts.length * 50 + martialSessions * 40 + skincareLogs.length * 10;
    const displayName = (profile.displayName || 'Crew Member').slice(0, 80);
    const entry: LeaderboardEntry = {
      uid: user.uid,
      displayName,
      initial: displayName.charAt(0).toUpperCase() || 'A',
      workoutsCount: workouts.length,
      martialSessions,
      streakDays: Math.min(30, bodyLogs.length),
      points,
    };
    try {
      const ref = doc(db, 'communityLeaderboard', user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          displayName: entry.displayName,
          initial: entry.initial,
          workoutsCount: entry.workoutsCount,
          martialSessions: entry.martialSessions,
          streakDays: entry.streakDays,
          points: entry.points,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, { ...entry, updatedAt: serverTimestamp() });
      }
      setLeaderboard((prev) =>
        [entry, ...prev.filter((e) => e.uid !== user.uid)].sort((a, b) => b.points - a.points)
      );
      showToast('Opt-in leaderboard score updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `communityLeaderboard/${user.uid}`);
    }
  }, [user, profile, martialMap, workouts.length, skincareLogs.length, bodyLogs.length, showToast]);

  const exportAllDataJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile,
        bodyLogs,
        mealLogs,
        workouts,
        martialProgress: martialMap,
        skincareLogs,
        devices,
        challenges,
      },
      null,
      2
    );
  }, [profile, bodyLogs, mealLogs, workouts, martialMap, skincareLogs, devices, challenges]);

  const deleteAllUserData = useCallback(async () => {
    if (!user) return;
    const batch = writeBatch(db);
    bodyLogs.forEach((b) => b.id && batch.delete(doc(db, 'users', user.uid, 'bodyLogs', b.id)));
    mealLogs.forEach((m) => m.id && batch.delete(doc(db, 'users', user.uid, 'mealLogs', m.id)));
    workouts.forEach((w) => w.id && batch.delete(doc(db, 'users', user.uid, 'workouts', w.id)));
    Object.keys(martialMap).forEach((id) => batch.delete(doc(db, 'users', user.uid, 'martialProgress', id)));
    skincareLogs.forEach((s) => s.id && batch.delete(doc(db, 'users', user.uid, 'skincareLogs', s.id)));
    jarvisChats.forEach((c) => c.id && batch.delete(doc(db, 'users', user.uid, 'jarvisChats', c.id)));
    devices.forEach((d) => d.id && batch.delete(doc(db, 'users', user.uid, 'connectedDevices', d.id)));
    Object.keys(challenges).forEach((id) => batch.delete(doc(db, 'users', user.uid, 'challenges', id)));
    batch.delete(doc(db, 'communityLeaderboard', user.uid));
    batch.delete(doc(db, 'users', user.uid));
    await batch.commit();
    setBodyLogs([]);
    setMealLogs([]);
    setWorkouts([]);
    setMartialMap({});
    setSkincareLogs([]);
    setJarvisChats([]);
    setDevices([]);
    setChallenges({});
    showToast('All personal data deleted from Firestore.');
    await signOut(auth);
  }, [user, bodyLogs, mealLogs, workouts, martialMap, skincareLogs, jarvisChats, devices, challenges, showToast]);

  const buildJarvisContext = useCallback(() => {
    if (!profile) return '';
    if (!profile.rememberGoalsForJarvis) {
      return `User name: ${profile.displayName}. Goal memory is currently disabled by user preference.`;
    }
    const today = todayDateStr();
    const todayMeals = mealLogs.filter((m) => m.date === today);
    const todayCal = Math.round(todayMeals.reduce((s, m) => s + m.calories, 0));
    const todayPro = Math.round(todayMeals.reduce((s, m) => s + m.proteinG, 0));
    const latestBody = bodyLogs[0];
    const enrolledArts = Object.values(martialMap)
      .filter((m) => m.enrolled)
      .map((m) => {
        const d = MARTIAL_DISCIPLINES.find((x) => x.id === m.disciplineId);
        return `${d?.name ?? m.disciplineId} (Level ${m.level}/5, ${m.sessionsCount} sessions)`;
      });
    return [
      `Name: ${profile.displayName}`,
      `Goal: ${profile.goal}, Experience: ${profile.experienceLevel ?? 'intermediate'}, Activity: ${profile.activityLevel ?? 'moderate'}`,
      `Diet: ${profile.dietPreference}, Budget: ${profile.budget ?? 'moderate'}, Allergies: ${profile.allergies || 'none noted'}`,
      `Targets: ${profile.dailyCalorieTarget ?? 2400} kcal, ${profile.dailyProteinTarget ?? 140}g protein, ${profile.dailyWaterTargetL ?? 3.2}L water`,
      `Equipment: ${profile.equipment || 'not specified'}`,
      latestBody
        ? `Latest Body Log (${latestBody.date}): weight=${latestBody.weightKg ?? 'n/a'}kg, bodyFat=${latestBody.bodyFatPct ?? 'n/a'}%, sleep=${latestBody.sleepHours ?? 'n/a'}h, restingHR=${latestBody.restingHr ?? 'n/a'}bpm, steps=${latestBody.steps ?? 'n/a'}, hydration=${latestBody.hydrationL ?? 'n/a'}L, fatigue=${latestBody.fatigueScore ?? 'n/a'}/10`
        : 'No body logs recorded yet.',
      `Today Nutrition: ${todayCal} kcal, ${todayPro}g protein across ${todayMeals.length} logged meals.`,
      `Recent Workouts (${workouts.length} total): ${workouts.slice(0, 4).map((w) => `${w.date} ${w.title} (${w.durationMin}m, intensity ${w.intensity}/10)`).join('; ') || 'none yet'}`,
      `Enrolled Martial Arts: ${enrolledArts.join(', ') || 'none yet'}`,
      profile.jarvisNotes ? `User Approved Notes: ${profile.jarvisNotes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [profile, mealLogs, bodyLogs, workouts, martialMap]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      dataLoading,
      authError,
      activePage,
      setActivePage,
      toastMessage,
      showToast,
      profile,
      bodyLogs,
      mealLogs,
      workouts,
      martialMap,
      skincareLogs,
      jarvisChats,
      devices,
      challenges,
      communityPosts,
      leaderboard,
      signInWithGoogle,
      logout,
      refreshAllData,
      saveProfile,
      addBodyLog,
      quickAddWater,
      addMealLog,
      deleteMealLog,
      addWorkoutLog,
      deleteWorkoutLog,
      saveMartialProgress,
      saveSkincareLog,
      appendJarvisMessage,
      clearJarvisHistory,
      saveDeviceState,
      removeDeviceState,
      createCommunityPost,
      likeCommunityPost,
      saveChallengeProgress,
      syncLeaderboardEntry,
      exportAllDataJson,
      deleteAllUserData,
      buildJarvisContext,
    }),
    [
      user,
      authReady,
      dataLoading,
      authError,
      activePage,
      toastMessage,
      showToast,
      profile,
      bodyLogs,
      mealLogs,
      workouts,
      martialMap,
      skincareLogs,
      jarvisChats,
      devices,
      challenges,
      communityPosts,
      leaderboard,
      signInWithGoogle,
      logout,
      refreshAllData,
      saveProfile,
      addBodyLog,
      quickAddWater,
      addMealLog,
      deleteMealLog,
      addWorkoutLog,
      deleteWorkoutLog,
      saveMartialProgress,
      saveSkincareLog,
      appendJarvisMessage,
      clearJarvisHistory,
      saveDeviceState,
      removeDeviceState,
      createCommunityPost,
      likeCommunityPost,
      saveChallengeProgress,
      syncLeaderboardEntry,
      exportAllDataJson,
      deleteAllUserData,
      buildJarvisContext,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
