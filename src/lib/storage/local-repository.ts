import type { ChessOSData } from "@/lib/types";
import type { ChessOSRepository } from "./repository";
import { emptyData, parseChessOSData } from "./schema";

export const STORAGE_KEY = "chessos:data:v1";

/** Minimal Storage surface so tests can pass an in-memory implementation. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class StorageCorruptError extends Error {
  constructor(public readonly raw: string, cause: unknown) {
    super("Saved ChessOS data could not be read.", { cause });
  }
}

/**
 * Stores the whole learner document under one key. A beginner's 30-day
 * history is small (well under 1 MB), so one atomic write per change keeps
 * the data consistent without a database.
 */
export class LocalStorageRepository implements ChessOSRepository {
  private cache: ChessOSData | null = null;

  constructor(private readonly storage: KeyValueStorage) {}

  async load(): Promise<ChessOSData> {
    if (this.cache) return structuredClone(this.cache);
    const raw = this.storage.getItem(STORAGE_KEY);
    if (raw === null) {
      this.cache = emptyData();
    } else {
      try {
        this.cache = parseChessOSData(JSON.parse(raw));
      } catch (err) {
        // Never silently wipe a learner's history: surface it so the UI can
        // offer a download of the raw text before resetting.
        throw new StorageCorruptError(raw, err);
      }
    }
    return structuredClone(this.cache);
  }

  private async mutate(fn: (d: ChessOSData) => void): Promise<void> {
    const data = await this.load();
    fn(data);
    this.write(data);
  }

  private write(data: ChessOSData) {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    this.cache = structuredClone(data);
  }

  saveProfile: ChessOSRepository["saveProfile"] = (profile) =>
    this.mutate((d) => {
      d.profile = profile;
    });

  upsertSession: ChessOSRepository["upsertSession"] = (session) =>
    this.mutate((d) => {
      const i = d.sessions.findIndex((s) => s.dayNumber === session.dayNumber);
      if (i >= 0) d.sessions[i] = session;
      else d.sessions.push(session);
    });

  addAttempts: ChessOSRepository["addAttempts"] = (attempts) =>
    this.mutate((d) => {
      d.attempts.push(...attempts);
    });

  upsertGame: ChessOSRepository["upsertGame"] = (game) =>
    this.mutate((d) => {
      const i = d.games.findIndex((g) => g.id === game.id);
      if (i >= 0) d.games[i] = game;
      else d.games.push(game);
    });

  upsertLessonProgress: ChessOSRepository["upsertLessonProgress"] = (p) =>
    this.mutate((d) => {
      const i = d.lessonProgress.findIndex((l) => l.lessonId === p.lessonId);
      if (i >= 0) d.lessonProgress[i] = p;
      else d.lessonProgress.push(p);
    });

  async replaceAll(data: ChessOSData): Promise<void> {
    this.write(parseChessOSData(data));
  }

  async clearAll(): Promise<void> {
    this.storage.removeItem(STORAGE_KEY);
    this.cache = null;
  }
}
