import { describe, expect, it } from "vitest";
import { Chess, validateFen } from "chess.js";
import { DIAGNOSTIC } from "@/content/diagnostic";
import { PROGRAM } from "@/content/curriculum";
import type { Exercise } from "@/lib/exercises/types";
import { moveProducesTactic, solveChoice, solveMoves, solveSquares } from "@/lib/exercises/evaluate";
import { forcedMateIn2, matingMoves, verboseMoves } from "@/lib/chess/position";

const all: { where: string; ex: Exercise }[] = [
  ...DIAGNOSTIC.map((ex) => ({ where: "diagnostic", ex })),
  ...PROGRAM.flatMap((d) =>
    [...d.exercises, ...d.knowledgeCheck].map((ex) => ({ where: `day ${d.day}`, ex })),
  ),
];

/** Exercises whose correct computed answer is intentionally "none". */
const MAY_BE_EMPTY = new Set(["d13-ex-your-hanging"]);

const bare = (s: string) => s.replace(/[+#]/g, "");

describe("curriculum structure", () => {
  it("has exactly days 1–30 in order", () => {
    expect(PROGRAM.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });
  it("uses unique exercise ids", () => {
    const ids = all.map((a) => a.ex.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("gives every day an objective, explanation and a scored activity", () => {
    for (const d of PROGRAM) {
      expect(d.objective.length, `day ${d.day}`).toBeGreaterThan(10);
      expect(d.explanation.length, `day ${d.day}`).toBeGreaterThan(0);
      expect(d.exercises.length + d.knowledgeCheck.length, `day ${d.day}`).toBeGreaterThan(0);
    }
  });
  it("plans about 30 minutes per day", () => {
    for (const d of PROGRAM) {
      const m = d.minutes;
      expect(m.warmup + m.lesson + m.practice + m.review, `day ${d.day}`).toBe(30);
    }
  });
});

describe.each(all)("$where · $ex.id", ({ ex }) => {
  it("has a legal position", () => {
    if (!("fen" in ex) || !ex.fen) return;
    expect(validateFen(ex.fen).ok, ex.fen).toBe(true);
    expect(() => new Chess(ex.fen)).not.toThrow();
  });

  it("has a correct, verifiable answer", () => {
    if (ex.kind === "select-squares") {
      const sol = solveSquares(ex.fen, ex.goal);
      if (!MAY_BE_EMPTY.has(ex.id)) expect(sol.length).toBeGreaterThan(0);
      // Not trivially "every piece": the learner must discriminate.
    }
    if (ex.kind === "move") {
      const legal = new Set(verboseMoves(ex.fen).map((m) => bare(m.san)));
      const sol = solveMoves(ex.fen, ex.goal);
      expect(sol.length, "no solution").toBeGreaterThan(0);
      for (const s of sol) expect(legal.has(bare(s)), `${s} illegal`).toBe(true);

      if (ex.goal.type === "checkmate") expect(matingMoves(ex.fen).length).toBeGreaterThan(0);

      if (ex.goal.type === "mate-in-2") {
        const computed = forcedMateIn2(ex.fen).map(bare).sort();
        expect(ex.goal.accepted.map(bare).sort(), "accepted must equal all forcing first moves").toEqual(computed);
      }

      if (ex.goal.type === "tactic") {
        const goal = ex.goal;
        for (const s of goal.accepted)
          expect(moveProducesTactic(ex.fen, s, goal.tactic), `${s} is not a ${goal.tactic}`).toBe(true);
        // For pattern tactics, accepted must contain EVERY move that creates
        // the pattern, so a correct alternative is never marked wrong.
        if (goal.tactic === "fork" || goal.tactic === "pin" || goal.tactic === "skewer") {
          const alts = verboseMoves(ex.fen)
            .map((m) => m.san)
            .filter((s) => moveProducesTactic(ex.fen, s, goal.tactic))
            .map(bare)
            .sort();
          expect(goal.accepted.map(bare).sort(), "accepted must list every valid tactic").toEqual(alts);
        }
      }
    }
    if (ex.kind === "choice") {
      const ids = ex.options.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      if (ex.answer.type !== "fixed") expect(ex.fen, "computed choice needs a position").toBeTruthy();
      expect(ids, "answer must be one of the options").toContain(solveChoice(ex));
    }
  });
});

describe("hand-written claims about positions", () => {
  it("Rd8+ is NOT mate once Black has played ...g6", () => {
    const c = new Chess("6k1/5p1p/6p1/8/8/8/8/3R2K1 w - - 0 1");
    c.move("Rd8+");
    expect(c.isCheckmate()).toBe(false);
    expect(c.moves()).toContain("Kg7");
  });
  it("Nxh4 wins a queen and Nxe5 only a pawn (diagnostic practical)", () => {
    const c = new Chess("rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");
    expect(c.move("Nxh4").captured).toBe("q");
    c.undo();
    expect(c.move("Nxe5").captured).toBe("p");
  });
});
