import type {
  ChessOSData,
  Game,
  LessonProgress,
  PuzzleAttempt,
  TrainingSession,
  UserProfile,
} from "@/lib/types";

/**
 * The only door the UI uses to reach persistence. The first implementation
 * is local storage; a Supabase implementation can satisfy the same interface
 * (every method is already async) without touching components.
 */
export interface ChessOSRepository {
  load(): Promise<ChessOSData>;
  saveProfile(profile: UserProfile): Promise<void>;
  upsertSession(session: TrainingSession): Promise<void>;
  addAttempts(attempts: PuzzleAttempt[]): Promise<void>;
  upsertGame(game: Game): Promise<void>;
  upsertLessonProgress(progress: LessonProgress): Promise<void>;
  /** Replaces everything (used by backup import). Input must be validated. */
  replaceAll(data: ChessOSData): Promise<void>;
  clearAll(): Promise<void>;
}
