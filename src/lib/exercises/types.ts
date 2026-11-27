import type { Color, Square } from "chess.js";
import type { SkillCategory } from "@/lib/types";

/**
 * What the learner must click on the board. Answers are COMPUTED from the
 * position with chess.js, never hand-typed.
 */
export type SquareSelectGoal =
  | { type: "legal-targets"; from: Square }
  | { type: "attacked-pieces"; by: Color }
  | { type: "undefended-pieces"; color: Color }
  | { type: "hanging-pieces"; color: Color }
  /** Pieces that defend the piece standing on `square`. */
  | { type: "defenders-of"; square: Square };

/**
 * What move the learner must play. Computed goals accept every move that
 * satisfies the rule. "tactic" goals list the accepted moves explicitly, and
 * the content test-suite proves each one is legal and really produces the
 * named tactic (see lib/exercises/validate.ts).
 */
export type MoveGoal =
  | { type: "checkmate" }
  | { type: "win-hanging" }
  | { type: "give-check" }
  /**
   * Forced mate in two. `accepted` lists the first moves; the content tests
   * prove by exhaustive search that it is exactly the set of moves that force
   * mate. After a correct first move the board plays a defence and the
   * learner must find the mate.
   */
  | { type: "mate-in-2"; accepted: string[] }
  | {
      type: "tactic";
      tactic: "fork" | "pin" | "skewer" | "discovered" | "capture";
      accepted: string[];
    };

/** A question answered by a computed fact about a position. */
export type ComputedChoice =
  | { type: "is-checkmate" }
  | { type: "is-stalemate" }
  | { type: "side-in-check" }
  | { type: "count"; what: "checks" | "captures" | "legal-moves" }
  /** "If it were the opponent's move, could they mate at once?" */
  | { type: "opponent-has-mate" }
  | { type: "can-castle"; side: "k" | "q" };

interface ExerciseBase {
  id: string;
  category: SkillCategory;
  prompt: string;
  hint: string;
  /** Teaching point shown after the answer. Computed details are appended. */
  explanation: string;
}

export interface SelectSquaresExercise extends ExerciseBase {
  kind: "select-squares";
  fen: string;
  goal: SquareSelectGoal;
}

export interface MoveExercise extends ExerciseBase {
  kind: "move";
  fen: string;
  goal: MoveGoal;
}

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface ChoiceExercise extends ExerciseBase {
  kind: "choice";
  /** Optional position shown with the question. */
  fen?: string;
  options: ChoiceOption[];
  /** Either a fixed correct option id (conceptual question) or a computed fact. */
  answer: { type: "fixed"; optionId: string } | ComputedChoice;
}

export type Exercise = SelectSquaresExercise | MoveExercise | ChoiceExercise;

export type ExerciseResponse =
  | { kind: "select-squares"; squares: Square[] }
  | { kind: "move"; san: string }
  | { kind: "choice"; optionId: string };

export interface ExerciseResult {
  correct: boolean;
  /** Squares the learner should have picked but did not (select-squares). */
  missed?: Square[];
  /** Squares the learner picked that were wrong (select-squares). */
  extra?: Square[];
  /** All correct answers, for display. */
  solution: string[];
  feedback: string;
}
