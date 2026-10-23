import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  collection,
  getDocsFromServer,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  type DocumentData,
  type Firestore,
  type QuerySnapshot,
} from "firebase/firestore";

export interface NiyamRow {
  id: string;
  title: string;
  detail: string;
  unit: string;
  target: number;
  order: number;
  active: boolean;
  icon: string;
  approvedTotal: number;
  participants: number;
}

/**
 * Public client config already shipped in the Bhaktiras site bundle.
 * Niyam challenges and totals are world-readable; entries stay private.
 */
const bhaktirasConfig = {
  apiKey: "AIzaSyAcbgpxFGy5U4ZMaUR-6oSMChG2Zu2fRbU",
  authDomain: "skssw-bhaktiras.firebaseapp.com",
  projectId: "skssw-bhaktiras",
  appId: "1:365204369219:web:7eeea824bba694c577c9f6",
};

const APP_NAME = "bhaktiras-niyams";
/** Backup pull. The live listener updates immediately; this covers a dropped watch. */
const REFRESH_MS = 15_000;

function bhaktirasFirestore(): Firestore {
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return getFirestore(existing);
  const app: FirebaseApp = initializeApp(bhaktirasConfig, APP_NAME);
  // Temple networks often block the streaming watch, which leaves the first
  // snapshot on screen and never delivers later totals.
  return initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
}

function num(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatNiyamCount(value: number) {
  return Math.max(0, Math.round(value)).toLocaleString("en-GB");
}

export function formatNiyamTarget(value: number) {
  const rounded = Math.max(0, Math.round(value));
  if (rounded >= 100000 && rounded % 100000 === 0) {
    return `${(rounded / 100000).toLocaleString("en-GB")} Lakh`;
  }
  return rounded.toLocaleString("en-GB");
}

/** Next round step toward the goal, matching the Bhaktiras milestone line. */
export function nextNiyamMilestone(current: number, target: number) {
  const value = Math.max(0, Math.round(current));
  const goal = Math.max(0, Math.round(target));
  if (goal > 0 && value >= goal) {
    return { title: "Goal reached", remainingLabel: "" };
  }
  const step = milestoneStep(goal);
  let next = Math.floor(value / step) * step + step;
  if (goal > 0) next = Math.min(next, goal);
  return {
    title: `Next ${formatNiyamTarget(next)}`,
    remainingLabel: `${formatNiyamCount(next - value)} to go`,
  };
}

function milestoneStep(target: number) {
  if (target >= 100000) return 100000;
  if (target >= 10000) return 1000;
  if (target >= 1000) return 100;
  if (target >= 100) return 10;
  return 1;
}

export function useBhaktirasNiyams() {
  const rows = ref<NiyamRow[]>([]);
  const pending = ref(true);
  const error = ref<string | null>(null);

  let stopChallenges: (() => void) | null = null;
  let stopStats: (() => void) | null = null;
  let refreshTimer: ReturnType<typeof setInterval> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retryAttempt = 0;
  let revision = 0;

  const challenges = new Map<string, Omit<NiyamRow, "approvedTotal" | "participants">>();
  const stats = new Map<string, { approvedTotal: number; participants: number }>();

  function publish() {
    rows.value = [...challenges.values()]
      .filter((row) => row.active && row.title)
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
      .map((row) => ({
        ...row,
        approvedTotal: stats.get(row.id)?.approvedTotal ?? 0,
        participants: stats.get(row.id)?.participants ?? 0,
      }));
  }

  function readChallenges(snap: QuerySnapshot<DocumentData>) {
    challenges.clear();
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      challenges.set(docSnap.id, {
        id: docSnap.id,
        title: String(data.title || ""),
        detail: String(data.detail || ""),
        unit: String(data.unit || "entries"),
        target: Math.max(0, num(data.target)),
        order: num(data.order),
        active: data.active !== false,
        icon: String(data.icon || ""),
      });
    });
  }

  function readStats(snap: QuerySnapshot<DocumentData>) {
    stats.clear();
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      stats.set(docSnap.id, {
        approvedTotal: num(data.approvedTotal),
        participants: num(data.participants),
      });
    });
  }

  function stopListeners() {
    stopChallenges?.();
    stopStats?.();
    stopChallenges = null;
    stopStats = null;
  }

  function scheduleResubscribe() {
    if (retryTimer) return;
    const delay = Math.min(30_000, 1000 * 2 ** retryAttempt);
    retryAttempt += 1;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      subscribe();
      void refreshFromServer();
    }, delay);
  }

  function subscribe() {
    stopListeners();
    const db = bhaktirasFirestore();
    stopChallenges = onSnapshot(
      collection(db, "niyamChallenges"),
      (snap) => {
        revision += 1;
        retryAttempt = 0;
        readChallenges(snap);
        pending.value = false;
        error.value = null;
        publish();
      },
      () => {
        scheduleResubscribe();
      }
    );
    stopStats = onSnapshot(
      collection(db, "niyamChallengeStats"),
      (snap) => {
        revision += 1;
        retryAttempt = 0;
        readStats(snap);
        publish();
      },
      () => {
        scheduleResubscribe();
      }
    );
  }

  async function refreshFromServer() {
    const ticket = ++revision;
    try {
      const db = bhaktirasFirestore();
      const [challengeSnap, statsSnap] = await Promise.all([
        getDocsFromServer(collection(db, "niyamChallenges")),
        getDocsFromServer(collection(db, "niyamChallengeStats")),
      ]);
      if (ticket !== revision) return;
      readChallenges(challengeSnap);
      readStats(statsSnap);
      pending.value = false;
      error.value = null;
      publish();
    } catch (err) {
      if (ticket !== revision || rows.value.length) return;
      pending.value = false;
      error.value = err instanceof Error ? err.message : "Could not load niyams";
    }
  }

  function wake() {
    if (document.visibilityState === "hidden") return;
    void refreshFromServer();
  }

  if (import.meta.client) {
    try {
      subscribe();
      void refreshFromServer();
      refreshTimer = setInterval(() => {
        void refreshFromServer();
      }, REFRESH_MS);
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("online", wake);
    } catch (err) {
      pending.value = false;
      error.value = err instanceof Error ? err.message : "Could not load niyams";
    }
  }

  onUnmounted(() => {
    stopListeners();
    if (refreshTimer) clearInterval(refreshTimer);
    if (retryTimer) clearTimeout(retryTimer);
    if (import.meta.client) {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    }
  });

  return { rows, pending, error };
}
