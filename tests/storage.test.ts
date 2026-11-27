import { describe, expect, it } from "vitest";
import { LocalStorageRepository, STORAGE_KEY, StorageCorruptError, type KeyValueStorage } from "@/lib/storage/local-repository";
import { computeCurrentDay } from "@/lib/program";
import { computeSkillProfiles, weaknesses } from "@/lib/skills";
import type { PuzzleAttempt, TrainingSession, UserProfile } from "@/lib/types";

function memory(): KeyValueStorage & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return { raw, getItem: (k) => raw.get(k) ?? null, setItem: (k, v) => void raw.set(k, v), removeItem: (k) => void raw.delete(k) };
}

const t = "2026-11-26T10:00:00.000Z";
const profile: UserProfile = {
  id: "u1", displayName: "T", startingRating: null, ratingKnowledge: "unknown", currentRating: null,
  programStartDate: t, currentProgramDay: 1, onboardingCompletedAt: t,
  preferences: { boardOrientationAuto: true, showCoordinates: true, showLegalMoves: true, allowSkipAhead: false, dailyGoalMinutes: 30 },
  createdAt: t, updatedAt: t,
};

describe("LocalStorageRepository", () => {
  it("persists across instances (survives a refresh)", async () => {
    const store = memory();
    const a = new LocalStorageRepository(store);
    await a.saveProfile(profile);
    await a.addAttempts([{ id: "x", userId: "u1", puzzleId: "p", category: "forks", source: "lesson", dayNumber: 5, correct: true, usedHint: false, durationSeconds: 4, attemptedAt: t }]);
    const b = new LocalStorageRepository(store);
    const d = await b.load();
    expect(d.profile?.displayName).toBe("T");
    expect(d.attempts).toHaveLength(1);
  });

  it("refuses to silently wipe unreadable data", async () => {
    const store = memory();
    store.setItem(STORAGE_KEY, "{not json");
    await expect(new LocalStorageRepository(store).load()).rejects.toBeInstanceOf(StorageCorruptError);
    expect(store.getItem(STORAGE_KEY)).toBe("{not json");
  });

  it("rejects invalid imports and keeps existing data", async () => {
    const store = memory();
    const r = new LocalStorageRepository(store);
    await r.saveProfile(profile);
    await expect(r.replaceAll({ schemaVersion: 2 } as never)).rejects.toThrow();
    expect((await r.load()).profile?.id).toBe("u1");
  });
});

describe("program progression", () => {
  const session = (day: number, acts: string[], status: TrainingSession["status"]): TrainingSession => ({
    id: `s${day}`, userId: "u1", dayNumber: day, status, durationSeconds: 99999,
    activities: Object.fromEntries(acts.map((a) => [a, { completed: true, score: 1, completedAt: t }])),
    startedAt: t, completedAt: status === "completed" ? t : null, updatedAt: t,
  });

  it("does not advance on time alone", () => {
    expect(computeCurrentDay([session(1, [], "in-progress")])).toBe(1);
  });
  it("advances only when every activity is complete", () => {
    expect(computeCurrentDay([session(1, ["diagnostic", "learn", "check"], "in-progress")])).toBe(1);
    expect(computeCurrentDay([session(1, ["diagnostic", "learn", "check", "review"], "completed")])).toBe(2);
  });
});

describe("skill profile", () => {
  const att = (category: PuzzleAttempt["category"], correct: boolean, i: number): PuzzleAttempt => ({
    id: `${category}${i}`, userId: "u1", puzzleId: `${category}-${i % 2}`, category, source: "lesson", dayNumber: 2,
    correct, usedHint: false, durationSeconds: 5, attemptedAt: `2026-11-26T10:00:${String(i).padStart(2, "0")}.000Z`,
  });
  it("reports nothing with no data, and ranks real weaknesses", () => {
    expect(weaknesses(computeSkillProfiles([]))).toEqual([]);
    const ps = computeSkillProfiles([att("pins", false, 1), att("pins", false, 3), att("forks", true, 2), att("forks", true, 4)]);
    const w = weaknesses(ps);
    expect(w.map((x) => x.category)).toEqual(["pins"]);
    expect(ps.find((p) => p.category === "pins")!.repeatedMistakes).toBe(1);
  });
});
