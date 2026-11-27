/**
 * Core ChessOS data models.
 *
 * These are persistence-agnostic: the local-storage repository stores them
 * as-is, and a future Supabase repository maps them 1:1 onto tables
 * (user_profiles, training_sessions, puzzle_attempts, games, lesson_progress).
 * SkillProfile is derived from attempts rather than stored, so it can never
 * drift out of sync with the real attempt history.
 */

export type ISODateString = string;

/** Skills the learner profile tracks. Every exercise is tagged with one. */
export const SKILL_CATEGORIES = [
  "piece-movement",
  "attack-detection",
  "piece-safety",
  "hanging-pieces",
  "checks-captures-threats",
  "forks",
  "pins",
  "skewers",
  "discovered-attacks",
  "double-attacks",
  "removing-defender",
  "checkmate",
  "calculation",
  "threat-detection",
  "openings",
  "king-safety",
  "piece-activity",
  "pawn-structure",
  "endgames",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const SKILL_LABELS: Record<SkillCategory, string> = {
  "piece-movement": "Piece movement",
  "attack-detection": "Spotting attacks",
  "piece-safety": "Piece safety",
  "hanging-pieces": "Hanging pieces",
  "checks-captures-threats": "Checks, captures, threats",
  forks: "Forks",
  pins: "Pins",
  skewers: "Skewers",
  "discovered-attacks": "Discovered attacks",
  "double-attacks": "Double attacks",
  "removing-defender": "Removing the defender",
  checkmate: "Checkmate patterns",
  calculation: "Calculation",
  "threat-detection": "Threat detection",
  openings: "Opening principles",
  "king-safety": "King safety",
  "piece-activity": "Piece activity",
  "pawn-structure": "Pawn structure",
  endgames: "Endgames",
};

export type RatingKnowledge = "known" | "estimate" | "unknown";

export interface UserPreferences {
  boardOrientationAuto: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  /** Lets the learner open program days ahead of their current day. */
  allowSkipAhead: boolean;
  dailyGoalMinutes: number;
}

export interface UserProfile {
  id: string;
  displayName: string;
  /** Self-reported rating at signup, if any. Never derived from the diagnostic. */
  startingRating: number | null;
  ratingKnowledge: RatingKnowledge;
  /** Updated only from real rated play the user reports. */
  currentRating: number | null;
  programStartDate: ISODateString;
  /** First program day not yet completed (1–30, or 31 when finished). */
  currentProgramDay: number;
  onboardingCompletedAt: ISODateString | null;
  preferences: UserPreferences;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type SessionStatus = "not-started" | "in-progress" | "completed";

export interface ActivityProgress {
  completed: boolean;
  /** 0–1 where the activity is scored, null where it is not. */
  score: number | null;
  completedAt: ISODateString | null;
}

export interface TrainingSession {
  id: string;
  userId: string;
  dayNumber: number;
  status: SessionStatus;
  /** Active (tab-visible) seconds spent in this day's session. */
  durationSeconds: number;
  activities: Record<string, ActivityProgress>;
  startedAt: ISODateString | null;
  completedAt: ISODateString | null;
  updatedAt: ISODateString;
}

export type AttemptSource =
  | "diagnostic"
  | "lesson"
  | "knowledge-check"
  | "assessment"
  | "trainer";

/**
 * One answered exercise. Named PuzzleAttempt per the spec; it also covers
 * diagnostic, lesson and knowledge-check items so every skill measurement
 * comes from the same, real record type.
 */
export interface PuzzleAttempt {
  id: string;
  userId: string;
  puzzleId: string;
  category: SkillCategory;
  source: AttemptSource;
  /** Program day the attempt happened in, if any. */
  dayNumber: number | null;
  correct: boolean;
  /** True if a hint was revealed before answering. */
  usedHint: boolean;
  durationSeconds: number;
  attemptedAt: ISODateString;
}

export type GameResult = "1-0" | "0-1" | "1/2-1/2" | "*";

export interface Game {
  id: string;
  userId: string;
  pgn: string;
  result: GameResult;
  userColor: "w" | "b" | null;
  source: "play" | "import";
  playedAt: ISODateString;
  analyzedAt: ISODateString | null;
}

export interface LessonProgress {
  lessonId: string;
  userId: string;
  completed: boolean;
  score: number | null;
  completedAt: ISODateString | null;
  updatedAt: ISODateString;
}

/** Derived per-skill measurement (see lib/skills.ts). */
export interface SkillProfile {
  category: SkillCategory;
  attempts: number;
  correct: number;
  /** correct / attempts, or null with no attempts. */
  accuracy: number | null;
  /** Accuracy over the most recent attempts window, or null. */
  recentAccuracy: number | null;
  timeSpentSeconds: number;
  /** Count of distinct exercises answered wrong more than once. */
  repeatedMistakes: number;
  lastPracticedAt: ISODateString | null;
}

/** Everything ChessOS persists for one learner. */
export interface ChessOSData {
  schemaVersion: 1;
  profile: UserProfile | null;
  sessions: TrainingSession[];
  attempts: PuzzleAttempt[];
  games: Game[];
  lessonProgress: LessonProgress[];
}
