import { z } from "zod";
import { SKILL_CATEGORIES, type ChessOSData } from "@/lib/types";

const iso = z.string().min(1);
const isoOrNull = iso.nullable();

const preferences = z.object({
  boardOrientationAuto: z.boolean(),
  showCoordinates: z.boolean(),
  showLegalMoves: z.boolean(),
  allowSkipAhead: z.boolean(),
  dailyGoalMinutes: z.number().int().min(5).max(240),
});

const profile = z.object({
  id: z.string().min(1),
  displayName: z.string().max(60),
  startingRating: z.number().int().min(0).max(3500).nullable(),
  ratingKnowledge: z.enum(["known", "estimate", "unknown"]),
  currentRating: z.number().int().min(0).max(3500).nullable(),
  programStartDate: iso,
  currentProgramDay: z.number().int().min(1).max(31),
  onboardingCompletedAt: isoOrNull,
  preferences,
  createdAt: iso,
  updatedAt: iso,
});

const activity = z.object({
  completed: z.boolean(),
  score: z.number().min(0).max(1).nullable(),
  completedAt: isoOrNull,
});

const session = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  dayNumber: z.number().int().min(1).max(30),
  status: z.enum(["not-started", "in-progress", "completed"]),
  durationSeconds: z.number().min(0),
  activities: z.record(z.string(), activity),
  startedAt: isoOrNull,
  completedAt: isoOrNull,
  updatedAt: iso,
});

const attempt = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  puzzleId: z.string().min(1),
  category: z.enum(SKILL_CATEGORIES),
  source: z.enum(["diagnostic", "lesson", "knowledge-check", "assessment", "trainer"]),
  dayNumber: z.number().int().min(1).max(30).nullable(),
  correct: z.boolean(),
  usedHint: z.boolean(),
  durationSeconds: z.number().min(0),
  attemptedAt: iso,
});

const game = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  pgn: z.string(),
  result: z.enum(["1-0", "0-1", "1/2-1/2", "*"]),
  userColor: z.enum(["w", "b"]).nullable(),
  source: z.enum(["play", "import"]),
  playedAt: iso,
  analyzedAt: isoOrNull,
});

const lesson = z.object({
  lessonId: z.string().min(1),
  userId: z.string().min(1),
  completed: z.boolean(),
  score: z.number().min(0).max(1).nullable(),
  completedAt: isoOrNull,
  updatedAt: iso,
});

export const chessOSDataSchema = z.object({
  schemaVersion: z.literal(1),
  profile: profile.nullable(),
  sessions: z.array(session),
  attempts: z.array(attempt),
  games: z.array(game),
  lessonProgress: z.array(lesson),
});

export function parseChessOSData(input: unknown): ChessOSData {
  return chessOSDataSchema.parse(input) as ChessOSData;
}

export function emptyData(): ChessOSData {
  return {
    schemaVersion: 1,
    profile: null,
    sessions: [],
    attempts: [],
    games: [],
    lessonProgress: [],
  };
}
