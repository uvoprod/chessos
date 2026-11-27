"use client";

import { Chess, type Square } from "chess.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Lightbulb, RotateCcw, X } from "lucide-react";
import { Board, type SquareMark } from "@/components/board/Board";
import { Button, Meter } from "@/components/ui";
import { bestDefence, colorName, matingMoves } from "@/lib/chess/position";
import { evaluate, solveSquares } from "@/lib/exercises/evaluate";
import type { Exercise, ExerciseResult } from "@/lib/exercises/types";
import type { AttemptSource } from "@/lib/types";
import { SKILL_LABELS } from "@/lib/types";
import { useStore } from "@/state/store";
import { cx, nowMs, secondsSince } from "@/lib/util";

export interface RunSummary {
  /** First-try correctness per exercise, in order. */
  firstTry: boolean[];
  score: number;
}

interface Props {
  exercises: Exercise[];
  source: AttemptSource;
  dayNumber: number | null;
  /** Allow a second try after a wrong answer (not in assessments). */
  allowRetry?: boolean;
  title?: string;
  onComplete: (summary: RunSummary) => void;
}

type Phase =
  | { t: "answering" }
  | { t: "mate-second"; fen: string; lastMove: { from: Square; to: Square }; defence: string }
  | { t: "result"; result: ExerciseResult; fen?: string; lastMove?: { from: Square; to: Square } | null; final: boolean };

export function ExerciseRunner({ exercises, source, dayNumber, allowRetry = true, title, onComplete }: Props) {
  const { recordAttempts } = useStore();
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ t: "answering" });
  const [picked, setPicked] = useState<Square[]>([]);
  const [hintShown, setHintShown] = useState(false);
  const [tries, setTries] = useState(0);
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const started = useRef(0);
  const ex = exercises[index];

  useEffect(() => {
    started.current = nowMs();
  }, [index]);

  async function record(correct: boolean) {
    const durationSeconds = secondsSince(started.current);
    await recordAttempts([
      { puzzleId: ex.id, category: ex.category, source, dayNumber, correct, usedHint: hintShown, durationSeconds },
    ]);
    if (tries === 0) setFirstTry((f) => [...f, correct]);
    setTries((t) => t + 1);
  }

  async function settle(result: ExerciseResult, extra?: { fen?: string; lastMove?: { from: Square; to: Square } }) {
    await record(result.correct);
    const final = result.correct || !allowRetry || tries >= 1;
    setPhase({ t: "result", result, final, fen: extra?.fen, lastMove: extra?.lastMove });
  }

  function onMove(m: { san: string; from: Square; to: Square; fenAfter: string }) {
    if (ex.kind !== "move") return;
    if (phase.t === "mate-second") {
      const c = new Chess(phase.fen);
      c.move(m.san);
      const mate = c.isCheckmate();
      const mates = matingMoves(phase.fen);
      void settle(
        {
          correct: mate,
          solution: mates,
          feedback: mate
            ? `Correct: ${m.san} is checkmate.`
            : `${m.san} does not mate. After ${phase.defence}, the mate was ${mates.join(" or ")}.`,
        },
        { fen: m.fenAfter, lastMove: { from: m.from, to: m.to } },
      );
      return;
    }
    const result = evaluate(ex, { kind: "move", san: m.san });
    if (result.correct && ex.goal.type === "mate-in-2") {
      const defence = bestDefence(m.fenAfter);
      if (defence) {
        const c = new Chess(m.fenAfter);
        const d = c.move(defence);
        setPhase({ t: "mate-second", fen: c.fen(), lastMove: { from: d.from, to: d.to }, defence: d.san });
        return;
      }
    }
    void settle(result, { fen: m.fenAfter, lastMove: { from: m.from, to: m.to } });
  }

  function checkSquares() {
    if (ex.kind !== "select-squares") return;
    void settle(evaluate(ex, { kind: "select-squares", squares: picked }));
  }

  function choose(optionId: string) {
    if (ex.kind !== "choice") return;
    const r = evaluate(ex, { kind: "choice", optionId });
    void settle(r);
  }

  function retry() {
    setPhase({ t: "answering" });
    setPicked([]);
  }

  function next() {
    const allFirst = firstTry;
    if (index + 1 >= exercises.length) {
      const score = allFirst.filter(Boolean).length / exercises.length;
      onComplete({ firstTry: allFirst, score });
      return;
    }
    setIndex(index + 1);
    setPhase({ t: "answering" });
    setPicked([]);
    setHintShown(false);
    setTries(0);
  }

  // ---- Board state for the current phase ----
  const fen = "fen" in ex ? ex.fen : undefined;
  const boardFen =
    phase.t === "mate-second" ? phase.fen : phase.t === "result" && phase.fen ? phase.fen : fen;

  const marks = useMemo(() => {
    const m: Partial<Record<Square, SquareMark>> = {};
    if (ex.kind !== "select-squares") return m;
    if (phase.t === "result") {
      const sol = new Set(solveSquares(ex.fen, ex.goal));
      for (const s of sol) m[s] = picked.includes(s) ? "correct" : phase.final ? "missed" : undefined;
      for (const s of picked) if (!sol.has(s)) m[s] = "extra";
    } else {
      for (const s of picked) m[s] = "selected";
    }
    return m;
  }, [ex, phase, picked]);

  const boardMode: "view" | "move" | "select" =
    phase.t === "result" ? "view" : ex.kind === "move" ? "move" : ex.kind === "select-squares" ? "select" : "view";

  const sideToMove = fen ? (new Chess(fen).turn() === "w" ? "w" : "b") : null;
  const orientation = sideToMove === "b" ? "black" : "white";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:gap-8">
      {/* Board column */}
      <div className="settle min-w-0">
        {boardFen ? (
          <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-220px))] lg:max-w-[min(100%,calc(100dvh-180px))]">
            <Board
              fen={boardFen}
              mode={boardMode}
              orientation={orientation}
              onMove={onMove}
              onSquareToggle={(sq) =>
                setPicked((p) => (p.includes(sq) ? p.filter((x) => x !== sq) : [...p, sq]))
              }
              marks={marks}
              lastMove={phase.t === "mate-second" ? phase.lastMove : phase.t === "result" ? phase.lastMove ?? null : null}
            />
          </div>
        ) : (
          <ConceptCard ex={ex} />
        )}
      </div>

      {/* Instruction / feedback column */}
      <aside className="settle settle-1 flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{title ?? "Exercise"}</span>
          <span className="tabular text-[12px] text-ink-3">
            {String(index + 1).padStart(2, "0")} / {String(exercises.length).padStart(2, "0")}
          </span>
        </div>
        <Meter value={(index + (phase.t === "result" && phase.final ? 1 : 0)) / exercises.length} label="Exercise progress" />

        <div className="surface p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[3px] border border-line px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
              {SKILL_LABELS[ex.category]}
            </span>
            {sideToMove && (
              <span className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                <span className={cx("size-2 rounded-full border border-line", sideToMove === "w" ? "bg-[#eae7dc]" : "bg-[#1a1a1a]")} />
                {colorName(sideToMove)} to move
              </span>
            )}
          </div>
          <p className="mt-3 text-[16px] leading-relaxed text-ink">
            {phase.t === "mate-second" ? `Black replied ${phase.defence}. Now deliver checkmate.` : ex.prompt}
          </p>

          {ex.kind === "choice" && phase.t === "answering" && (
            <div className="mt-4 flex flex-col gap-2">
              {ex.options.map((o, i) => (
                <button
                  key={o.id}
                  onClick={() => choose(o.id)}
                  className="group flex items-center gap-3 rounded-[5px] border border-line bg-surface-2 px-3.5 py-3 text-left text-[14.5px] text-ink transition hover:border-accent-deep hover:bg-surface-3 active:translate-y-px"
                >
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-[3px] border border-line text-[11px] text-ink-3 group-hover:border-accent-deep group-hover:text-accent">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {ex.kind === "select-squares" && phase.t === "answering" && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="tabular text-[12px] text-ink-3">
                {picked.length ? `${picked.length} selected · ${[...picked].sort().join(" ")}` : "Tap squares to select"}
              </span>
              <Button variant="primary" onClick={checkSquares}>
                Check answer
              </Button>
            </div>
          )}
          {ex.kind === "select-squares" && phase.t === "answering" && (
            <p className="mt-2 text-[12px] text-ink-3">If you think the answer is &ldquo;none&rdquo;, check with nothing selected.</p>
          )}
        </div>

        {/* Hint */}
        {phase.t !== "result" && (
          <div>
            {hintShown ? (
              <div className="settle flex gap-3 rounded-[5px] border border-[#4a4230] bg-[#1e1c16] px-4 py-3 text-[14px] leading-relaxed text-[#e2d3b0]">
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-brass" />
                {ex.hint}
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setHintShown(true)}>
                <Lightbulb size={14} /> Show a hint
              </Button>
            )}
          </div>
        )}

        {/* Feedback */}
        {phase.t === "result" && (
          <Feedback
            result={phase.result}
            final={phase.final}
            explanation={ex.explanation}
            onRetry={retry}
            onNext={next}
            onReveal={() => setPhase({ ...phase, final: true })}
            isLast={index + 1 >= exercises.length}
          />
        )}
      </aside>
    </div>
  );
}

function Feedback({
  result,
  final,
  explanation,
  onRetry,
  onNext,
  onReveal,
  isLast,
}: {
  result: ExerciseResult;
  final: boolean;
  explanation: string;
  onRetry: () => void;
  onNext: () => void;
  onReveal: () => void;
  isLast: boolean;
}) {
  if (result.correct) {
    return (
      <div className="settle surface border-l-2 !border-l-success p-5">
        <div className="flex items-center gap-2 text-[14px] font-medium text-success">
          <Check size={16} /> {result.feedback}
        </div>
        <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">{explanation}</p>
        <Button variant="primary" className="mt-5 w-full" onClick={onNext}>
          {isLast ? "Finish" : "Next position"} <ArrowRight size={15} />
        </Button>
      </div>
    );
  }
  if (!final) {
    // First miss: say what was overlooked, without giving the answer away.
    const overlooked = firstMissHint(result);
    return (
      <div className="settle surface border-l-2 !border-l-danger p-5">
        <div className="flex items-center gap-2 text-[14px] font-medium text-danger">
          <X size={16} /> Not quite.
        </div>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{overlooked}</p>
        <div className="mt-5 flex gap-2">
          <Button variant="primary" className="flex-1" onClick={onRetry}>
            <RotateCcw size={14} /> Try again
          </Button>
          <Button variant="ghost" onClick={onReveal}>
            Show answer
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="settle surface border-l-2 !border-l-danger p-5">
      <div className="flex items-center gap-2 text-[14px] font-medium text-danger">
        <X size={16} /> Incorrect
      </div>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{result.feedback}</p>
      {result.solution.length > 0 && (
        <div className="mt-3 font-mono text-[13px] text-ink">
          <span className="text-ink-3">Answer · </span>
          {result.solution.join(", ")}
        </div>
      )}
      <p className="mt-3 border-t hairline pt-3 text-[14px] leading-relaxed text-ink-2">{explanation}</p>
      <Button variant="secondary" className="mt-5 w-full" onClick={onNext}>
        {isLast ? "Finish" : "Next position"} <ArrowRight size={15} />
      </Button>
    </div>
  );
}

/** Non-board questions get an editorial panel in the board's place. */
function ConceptCard({ ex }: { ex: Exercise }) {
  return (
    <div className="surface-raised relative flex aspect-[4/3] w-full flex-col justify-end overflow-hidden p-8 lg:aspect-square">
      <div aria-hidden className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "conic-gradient(#eae7dc 25%, transparent 0 50%, #eae7dc 0 75%, transparent 0)", backgroundSize: "25% 25%" }} />
      <div className="relative">
        <div className="eyebrow">Concept</div>
        <div className="mt-3 max-w-md font-display text-display-sm leading-tight text-ink md:text-display">{SKILL_LABELS[ex.category]}</div>
      </div>
    </div>
  );
}

function firstMissHint(result: ExerciseResult): string {
  if (result.missed || result.extra) {
    const m = result.missed?.length ?? 0;
    const e = result.extra?.length ?? 0;
    const parts: string[] = [];
    if (m) parts.push(`${m} ${m === 1 ? "square is" : "squares are"} missing.`);
    if (e) parts.push(`${e} of your picks ${e === 1 ? "is" : "are"} not right (marked red).`);
    return `${parts.join(" ")} Check each piece again.`;
  }
  // Move feedback describes the move you played, not the solution.
  return result.feedback.split(" The answer is")[0];
}
