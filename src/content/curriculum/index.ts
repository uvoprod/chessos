import { WEEK1 } from "./week1";
import { WEEK2 } from "./week2";
import { WEEK3 } from "./week3";
import { WEEK4 } from "./week4";
import type { ProgramDay } from "./types";

export * from "./types";

export const PROGRAM: ProgramDay[] = [...WEEK1, ...WEEK2, ...WEEK3, ...WEEK4];

export const TOTAL_DAYS = 30;

export function getDay(day: number): ProgramDay | undefined {
  return PROGRAM.find((d) => d.day === day);
}
