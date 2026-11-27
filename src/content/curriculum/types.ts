import type { Exercise } from "@/lib/exercises/types";

export type DayKind = "diagnostic" | "lesson" | "assessment";

/** A part of the day that is planned but not built yet. Shown honestly, never as a working button. */
export interface PendingActivity {
  label: string;
  arrivesIn: string;
}

export interface ProgramDay {
  day: number;
  week: 1 | 2 | 3 | 4;
  title: string;
  kind: DayKind;
  objective: string;
  /** Short beginner-level explanation, one string per paragraph. */
  explanation: string[];
  keyPoints: string[];
  /** Interactive board exercises (the "practice" activity). */
  exercises: Exercise[];
  /** Multiple-choice knowledge check. */
  knowledgeCheck: Exercise[];
  /** Planned minutes per block; totals about 30. */
  minutes: { warmup: number; lesson: number; practice: number; review: number };
  pending?: PendingActivity[];
}

export const WEEK_TITLES: Record<ProgramDay["week"], string> = {
  1: "Board awareness",
  2: "Tactical development",
  3: "All-round fundamentals",
  4: "Practical performance",
};

/** Score needed on the knowledge check (and assessments) to complete a day. */
export const PASS_MARK = 0.6;
