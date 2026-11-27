import { PASS_MARK, PROGRAM, TOTAL_DAYS, type ProgramDay } from "@/content/curriculum";
import type { ChessOSData, TrainingSession, UserProfile } from "@/lib/types";

export type ActivityId = "diagnostic" | "learn" | "practice" | "check" | "assessment" | "review";

export interface ActivityDef {
  id: ActivityId;
  label: string;
  description: string;
  minutes: number;
}

/** The activities that make up a day. Completion requires all of them. */
export function activitiesFor(day: ProgramDay): ActivityDef[] {
  const m = day.minutes;
  const out: ActivityDef[] = [];
  if (day.kind === "diagnostic") {
    out.push({ id: "diagnostic", label: "Diagnostic", description: "Twelve positions that map your starting skills.", minutes: m.practice });
  }
  out.push({ id: "learn", label: "Lesson", description: "The idea, the key points, and why it matters.", minutes: m.lesson });
  if (day.kind === "assessment") {
    out.push({ id: "assessment", label: "Assessment", description: `Scored positions. ${Math.round(PASS_MARK * 100)}% to pass.`, minutes: m.practice });
  } else if (day.exercises.length) {
    out.push({ id: "practice", label: "Board practice", description: `${day.exercises.length} positions on the board.`, minutes: m.practice });
  }
  if (day.knowledgeCheck.length) {
    out.push({ id: "check", label: "Knowledge check", description: `${day.knowledgeCheck.length} questions. ${Math.round(PASS_MARK * 100)}% to pass.`, minutes: Math.max(3, Math.round(m.practice / 3)) });
  }
  out.push({ id: "review", label: "Review", description: "What you got right, what to remember.", minutes: m.review });
  return out;
}

export function isActivityDone(session: TrainingSession | undefined, id: ActivityId): boolean {
  return Boolean(session?.activities[id]?.completed);
}

export function isDayComplete(day: ProgramDay, session: TrainingSession | undefined): boolean {
  return session?.status === "completed" && activitiesFor(day).every((a) => isActivityDone(session, a.id));
}

/** Everything except review must be done before the review can finish the day. */
export function readyForReview(day: ProgramDay, session: TrainingSession | undefined): boolean {
  return activitiesFor(day)
    .filter((a) => a.id !== "review")
    .every((a) => isActivityDone(session, a.id));
}

/** First day not completed. Progress, never the calendar, moves you forward. */
export function computeCurrentDay(sessions: TrainingSession[]): number {
  for (const d of PROGRAM) {
    const s = sessions.find((x) => x.dayNumber === d.day);
    if (!isDayComplete(d, s)) return d.day;
  }
  return TOTAL_DAYS + 1;
}

export function isDayUnlocked(dayNumber: number, profile: UserProfile | null, sessions: TrainingSession[]): boolean {
  if (!profile) return false;
  if (profile.preferences.allowSkipAhead) return true;
  return dayNumber <= computeCurrentDay(sessions);
}

export function completedDays(data: ChessOSData): number {
  return PROGRAM.filter((d) => isDayComplete(d, data.sessions.find((s) => s.dayNumber === d.day))).length;
}

export function totalTrainingSeconds(data: ChessOSData): number {
  return data.sessions.reduce((s, x) => s + x.durationSeconds, 0);
}

export function sessionFor(data: ChessOSData, day: number) {
  return data.sessions.find((s) => s.dayNumber === day);
}
