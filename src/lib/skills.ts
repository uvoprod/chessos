import {
  SKILL_CATEGORIES,
  SKILL_LABELS,
  type AttemptSource,
  type PuzzleAttempt,
  type SkillCategory,
  type SkillProfile,
} from "@/lib/types";

/** How many of the latest attempts count as "recent". */
export const RECENT_WINDOW = 10;
/** Minimum attempts before a skill is called a strength or weakness. */
export const MIN_ATTEMPTS_FOR_VERDICT = 2;

export function computeSkillProfiles(
  attempts: PuzzleAttempt[],
  filter?: (a: PuzzleAttempt) => boolean,
): SkillProfile[] {
  const pool = filter ? attempts.filter(filter) : attempts;
  return SKILL_CATEGORIES.map((category) => {
    const rows = pool
      .filter((a) => a.category === category)
      .sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));
    const correct = rows.filter((r) => r.correct).length;
    const recent = rows.slice(-RECENT_WINDOW);
    const wrongCounts = new Map<string, number>();
    for (const r of rows) if (!r.correct) wrongCounts.set(r.puzzleId, (wrongCounts.get(r.puzzleId) ?? 0) + 1);
    return {
      category,
      attempts: rows.length,
      correct,
      accuracy: rows.length ? correct / rows.length : null,
      recentAccuracy: recent.length ? recent.filter((r) => r.correct).length / recent.length : null,
      timeSpentSeconds: rows.reduce((s, r) => s + r.durationSeconds, 0),
      repeatedMistakes: [...wrongCounts.values()].filter((n) => n > 1).length,
      lastPracticedAt: rows.length ? rows[rows.length - 1].attemptedAt : null,
    };
  });
}

/** Skills with enough data, weakest first (by recent accuracy). */
export function rankedSkills(profiles: SkillProfile[]): SkillProfile[] {
  return profiles
    .filter((p) => p.attempts >= MIN_ATTEMPTS_FOR_VERDICT && p.recentAccuracy !== null)
    .sort((a, b) => a.recentAccuracy! - b.recentAccuracy! || b.attempts - a.attempts);
}

export function weaknesses(profiles: SkillProfile[], limit = 3): SkillProfile[] {
  return rankedSkills(profiles)
    .filter((p) => p.recentAccuracy! < 0.75)
    .slice(0, limit);
}

export function strengths(profiles: SkillProfile[], limit = 3): SkillProfile[] {
  return rankedSkills(profiles)
    .filter((p) => p.recentAccuracy! >= 0.75)
    .reverse()
    .slice(0, limit);
}

export const skillLabel = (c: SkillCategory) => SKILL_LABELS[c];

/** Overall accuracy for a set of attempts, or null when empty. */
export function accuracyOf(attempts: PuzzleAttempt[]): number | null {
  if (!attempts.length) return null;
  return attempts.filter((a) => a.correct).length / attempts.length;
}

export function bySource(attempts: PuzzleAttempt[], ...sources: AttemptSource[]) {
  return attempts.filter((a) => sources.includes(a.source));
}
