import type { Square } from "chess.js";
import {
  attackedPieces,
  canCastle,
  captureMoves,
  checkingMoves,
  colorName,
  defendersOf,
  describeSquares,
  discoveredTargets,
  forkTargets,
  hangingPieces,
  isForkMove,
  legalTargets,
  load,
  matingMoves,
  opponentHasMate,
  pinsCreatedBy,
  skewersCreatedBy,
  undefendedPieces,
  winHangingMoves,
} from "@/lib/chess/position";
import type {
  ChoiceExercise,
  Exercise,
  ExerciseResponse,
  ExerciseResult,
  MoveExercise,
  MoveGoal,
  SelectSquaresExercise,
  SquareSelectGoal,
} from "./types";

export function solveSquares(fen: string, goal: SquareSelectGoal): Square[] {
  switch (goal.type) {
    case "legal-targets":
      return legalTargets(fen, goal.from);
    case "attacked-pieces":
      return attackedPieces(fen, goal.by);
    case "undefended-pieces":
      return undefendedPieces(fen, goal.color);
    case "hanging-pieces":
      return hangingPieces(fen, goal.color);
    case "defenders-of":
      return defendersOf(fen, goal.square);
  }
}

/** All SAN moves that satisfy the goal. */
export function solveMoves(fen: string, goal: MoveGoal): string[] {
  switch (goal.type) {
    case "checkmate":
      return matingMoves(fen);
    case "win-hanging":
      return winHangingMoves(fen);
    case "give-check":
      return checkingMoves(fen);
    case "tactic":
    case "mate-in-2":
      return goal.accepted;
  }
}

/** Does `san` genuinely produce the tactic the exercise claims? */
export function moveProducesTactic(
  fen: string,
  san: string,
  tactic: Extract<MoveGoal, { type: "tactic" }>["tactic"],
): boolean {
  switch (tactic) {
    case "fork":
      return isForkMove(fen, san);
    case "pin":
      return pinsCreatedBy(fen, san).length > 0;
    case "skewer":
      return skewersCreatedBy(fen, san).length > 0;
    case "discovered":
      return discoveredTargets(fen, san).length > 0;
    case "capture": {
      const c = load(fen);
      const m = c.move(san);
      return Boolean(m.captured);
    }
  }
}

export function solveChoice(ex: ChoiceExercise): string {
  const a = ex.answer;
  if (a.type === "fixed") return a.optionId;
  const c = load(ex.fen!);
  switch (a.type) {
    case "is-checkmate":
      return c.isCheckmate() ? "yes" : "no";
    case "is-stalemate":
      return c.isStalemate() ? "yes" : "no";
    case "side-in-check":
      return c.inCheck() ? c.turn() : "none";
    case "count": {
      const fen = ex.fen!;
      const n =
        a.what === "checks"
          ? checkingMoves(fen).length
          : a.what === "captures"
            ? captureMoves(fen).length
            : c.moves().length;
      return String(n);
    }
    case "opponent-has-mate":
      return opponentHasMate(ex.fen!) ? "yes" : "no";
    case "can-castle":
      return canCastle(ex.fen!, a.side) ? "yes" : "no";
  }
}

/** Normalise SAN so "Qxf7#" and "Qxf7" compare equal. */
const bare = (san: string) => san.replace(/[+#!?]/g, "");

function evaluateSquares(ex: SelectSquaresExercise, picked: Square[]): ExerciseResult {
  const solution = solveSquares(ex.fen, ex.goal);
  const want = new Set(solution);
  const got = new Set(picked);
  const missed = solution.filter((s) => !got.has(s));
  const extra = picked.filter((s) => !want.has(s));
  const correct = missed.length === 0 && extra.length === 0;
  const listed = solution.length ? describeSquares(ex.fen, solution) : "none";
  let feedback: string;
  if (correct) feedback = solution.length ? `Correct: ${listed}.` : "Correct: there are none.";
  else {
    const parts: string[] = [];
    if (missed.length) parts.push(`You missed ${describeSquares(ex.fen, missed)}.`);
    if (extra.length) parts.push(`${extra.join(", ")} ${extra.length === 1 ? "is" : "are"} not part of the answer.`);
    feedback = `${parts.join(" ")} The full answer: ${listed}.`;
  }
  return { correct, missed, extra, solution, feedback };
}

function evaluateMove(ex: MoveExercise, san: string): ExerciseResult {
  const solution = solveMoves(ex.fen, ex.goal);
  const correct = solution.some((s) => bare(s) === bare(san));
  let feedback: string;
  if (correct) {
    feedback = `Correct: ${san}.`;
  } else {
    feedback = wrongMoveFeedback(ex, san);
  }
  return { correct, solution, feedback };
}

/** Rule-based explanation of what the wrong move actually did. */
function wrongMoveFeedback(ex: MoveExercise, san: string): string {
  const c = load(ex.fen);
  const mover = c.turn();
  const m = c.move(san);
  const notes: string[] = [`${san} is legal, but it does not solve the task.`];
  if (c.isCheckmate()) notes.push("It is checkmate, though; check the task wording.");
  else if (c.inCheck()) notes.push("It gives check, but the king can escape.");
  if (ex.goal.type === "checkmate" && !c.isCheckmate()) {
    const replies = c.moves().length;
    notes.push(`After it, ${colorName(c.turn())} still has ${replies} legal ${replies === 1 ? "move" : "moves"}.`);
  }
  if (ex.goal.type === "tactic" && moveProducesTactic(ex.fen, san, ex.goal.tactic)) {
    notes.push(`It is a ${ex.goal.tactic === "discovered" ? "discovered attack" : ex.goal.tactic}, but not the one that wins the most here.`);
  }
  if (ex.goal.type === "tactic" && ex.goal.tactic === "fork") {
    const t = forkTargets(c.fen(), m.to);
    if (t.length === 1) notes.push(`It attacks only one target (${describeSquares(c.fen(), t)}). A fork needs two.`);
  }
  const nowHanging = hangingPieces(c.fen(), mover);
  if (nowHanging.length) {
    notes.push(`It also leaves your ${describeSquares(c.fen(), nowHanging)} undefended and attacked.`);
  }
  return notes.join(" ");
}

export function evaluate(ex: Exercise, response: ExerciseResponse): ExerciseResult {
  if (ex.kind === "select-squares" && response.kind === "select-squares")
    return evaluateSquares(ex, response.squares);
  if (ex.kind === "move" && response.kind === "move") return evaluateMove(ex, response.san);
  if (ex.kind === "choice" && response.kind === "choice") {
    const answer = solveChoice(ex);
    const correct = response.optionId === answer;
    const label = ex.options.find((o) => o.id === answer)?.label ?? answer;
    return {
      correct,
      solution: [label],
      feedback: correct ? `Correct: ${label}.` : `That is not it. The answer is: ${label}.`,
    };
  }
  throw new Error(`Response kind ${response.kind} does not match exercise ${ex.id}`);
}
