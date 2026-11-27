"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getDay } from "@/content/curriculum";
import { computeCurrentDay, readyForReview, type ActivityId } from "@/lib/program";
import { LocalStorageRepository, StorageCorruptError } from "@/lib/storage/local-repository";
import type { ChessOSRepository } from "@/lib/storage/repository";
import { emptyData, parseChessOSData } from "@/lib/storage/schema";
import type {
  ChessOSData,
  PuzzleAttempt,
  RatingKnowledge,
  TrainingSession,
  UserPreferences,
  UserProfile,
} from "@/lib/types";
import { newId, nowIso } from "@/lib/util";

export const DEFAULT_PREFERENCES: UserPreferences = {
  boardOrientationAuto: true,
  showCoordinates: true,
  showLegalMoves: true,
  allowSkipAhead: false,
  dailyGoalMinutes: 30,
};

type Status = "loading" | "ready" | "corrupt";

export type NewAttempt = Omit<PuzzleAttempt, "id" | "userId" | "attemptedAt">;

interface StoreValue {
  status: Status;
  data: ChessOSData;
  corruptRaw: string | null;
  createProfile(input: { displayName: string; startingRating: number | null; ratingKnowledge: RatingKnowledge }): Promise<UserProfile>;
  finishOnboarding(): Promise<void>;
  updateProfile(patch: Partial<Pick<UserProfile, "displayName" | "currentRating" | "startingRating">>): Promise<void>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<void>;
  recordAttempts(attempts: NewAttempt[]): Promise<void>;
  completeActivity(day: number, activity: ActivityId, score: number | null): Promise<void>;
  /** Marks the day finished. Refuses unless every other activity is done. */
  finishDay(day: number): Promise<boolean>;
  addTrainingTime(day: number, seconds: number): Promise<void>;
  exportJson(): string;
  importJson(text: string): Promise<void>;
  resetAll(): Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

function blankSession(userId: string, day: number): TrainingSession {
  return {
    id: newId(),
    userId,
    dayNumber: day,
    status: "not-started",
    durationSeconds: 0,
    activities: {},
    startedAt: null,
    completedAt: null,
    updatedAt: nowIso(),
  };
}

export function ChessOSProvider({ children, repository }: { children: React.ReactNode; repository?: ChessOSRepository }) {
  const repoRef = useRef<ChessOSRepository | null>(repository ?? null);
  const [status, setStatus] = useState<Status>("loading");
  const [data, setData] = useState<ChessOSData>(emptyData);
  const [corruptRaw, setCorruptRaw] = useState<string | null>(null);
  // Serialise writes so rapid updates (timer + answers) never interleave.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (!repoRef.current) repoRef.current = new LocalStorageRepository(window.localStorage);
    repoRef.current
      .load()
      .then((d) => {
        setData(d);
        setStatus("ready");
      })
      .catch((err) => {
        if (err instanceof StorageCorruptError) {
          setCorruptRaw(err.raw);
          setStatus("corrupt");
        } else throw err;
      });
  }, []);

  const run = useCallback(<T,>(fn: (repo: ChessOSRepository) => Promise<T>): Promise<T> => {
    const next = queue.current.then(async () => {
      const repo = repoRef.current!;
      const result = await fn(repo);
      setData(await repo.load());
      return result;
    });
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  const withProfile = useCallback(async (repo: ChessOSRepository) => {
    const d = await repo.load();
    if (!d.profile) throw new Error("No learner profile yet.");
    return d;
  }, []);

  const syncCurrentDay = async (repo: ChessOSRepository) => {
    const d = await repo.load();
    if (!d.profile) return;
    const current = computeCurrentDay(d.sessions);
    if (current !== d.profile.currentProgramDay) {
      await repo.saveProfile({ ...d.profile, currentProgramDay: current, updatedAt: nowIso() });
    }
  };

  const value = useMemo<StoreValue>(
    () => ({
      status,
      data,
      corruptRaw,
      createProfile: (input) =>
        run(async (repo) => {
          const t = nowIso();
          const profile: UserProfile = {
            id: newId(),
            displayName: input.displayName.trim().slice(0, 60),
            startingRating: input.startingRating,
            ratingKnowledge: input.ratingKnowledge,
            currentRating: input.ratingKnowledge === "known" ? input.startingRating : null,
            programStartDate: t,
            currentProgramDay: 1,
            onboardingCompletedAt: null,
            preferences: DEFAULT_PREFERENCES,
            createdAt: t,
            updatedAt: t,
          };
          await repo.saveProfile(profile);
          return profile;
        }),
      finishOnboarding: () =>
        run(async (repo) => {
          const d = await withProfile(repo);
          await repo.saveProfile({ ...d.profile!, onboardingCompletedAt: nowIso(), updatedAt: nowIso() });
        }),
      updateProfile: (patch) =>
        run(async (repo) => {
          const d = await withProfile(repo);
          await repo.saveProfile({ ...d.profile!, ...patch, updatedAt: nowIso() });
        }),
      updatePreferences: (patch) =>
        run(async (repo) => {
          const d = await withProfile(repo);
          await repo.saveProfile({
            ...d.profile!,
            preferences: { ...d.profile!.preferences, ...patch },
            updatedAt: nowIso(),
          });
        }),
      recordAttempts: (attempts) =>
        run(async (repo) => {
          const d = await withProfile(repo);
          const t = nowIso();
          await repo.addAttempts(attempts.map((a) => ({ ...a, id: newId(), userId: d.profile!.id, attemptedAt: t })));
        }),
      completeActivity: (day, activity, score) =>
        run(async (repo) => {
          const d = await withProfile(repo);
          const s = d.sessions.find((x) => x.dayNumber === day) ?? blankSession(d.profile!.id, day);
          const prev = s.activities[activity];
          // Keep the best score on retakes, but never un-complete an activity.
          const best = prev?.score != null && score != null ? Math.max(prev.score, score) : (score ?? prev?.score ?? null);
          await repo.upsertSession({
            ...s,
            status: s.status === "completed" ? "completed" : "in-progress",
            startedAt: s.startedAt ?? nowIso(),
            activities: {
              ...s.activities,
              [activity]: { completed: true, score: best, completedAt: prev?.completedAt ?? nowIso() },
            },
            updatedAt: nowIso(),
          });
          await syncCurrentDay(repo);
        }),
      finishDay: (day) =>
        run(async (repo) => {
          const d = await withProfile(repo);
          const def = getDay(day);
          const s = d.sessions.find((x) => x.dayNumber === day);
          if (!def || !s || !readyForReview(def, s)) return false;
          await repo.upsertSession({
            ...s,
            status: "completed",
            completedAt: s.completedAt ?? nowIso(),
            activities: { ...s.activities, review: { completed: true, score: null, completedAt: nowIso() } },
            updatedAt: nowIso(),
          });
          await syncCurrentDay(repo);
          return true;
        }),
      addTrainingTime: (day, seconds) =>
        run(async (repo) => {
          if (seconds <= 0) return;
          const d = await withProfile(repo);
          const s = d.sessions.find((x) => x.dayNumber === day) ?? blankSession(d.profile!.id, day);
          await repo.upsertSession({
            ...s,
            status: s.status === "not-started" ? "in-progress" : s.status,
            startedAt: s.startedAt ?? nowIso(),
            durationSeconds: s.durationSeconds + Math.round(seconds),
            updatedAt: nowIso(),
          });
        }),
      exportJson: () => JSON.stringify(data, null, 2),
      importJson: (text) =>
        run(async (repo) => {
          const parsed = parseChessOSData(JSON.parse(text));
          await repo.replaceAll(parsed);
          setCorruptRaw(null);
          setStatus("ready");
        }),
      resetAll: () =>
        run(async (repo) => {
          await repo.clearAll();
          setCorruptRaw(null);
          setStatus("ready");
        }),
    }),
    [status, data, corruptRaw, run, withProfile],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore must be used inside ChessOSProvider");
  return v;
}
