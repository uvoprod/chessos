"use client";

import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useMemo, useState, type CSSProperties } from "react";
import { Chessboard } from "react-chessboard";
import { useStore } from "@/state/store";
import { cx } from "@/lib/util";

export type SquareMark = "selected" | "correct" | "missed" | "extra" | "hint";

export interface BoardProps {
  fen: string;
  mode: "view" | "move" | "select";
  orientation?: "white" | "black";
  /** move mode: called with a legal move. */
  onMove?: (move: { san: string; from: Square; to: Square; fenAfter: string }) => void;
  /** select mode: called when a square is clicked. */
  onSquareToggle?: (square: Square) => void;
  marks?: Partial<Record<Square, SquareMark>>;
  lastMove?: { from: Square; to: Square } | null;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

const MARK_STYLE: Record<SquareMark, CSSProperties> = {
  selected: { boxShadow: "inset 0 0 0 3px rgb(197 166 106 / 0.95)", background: "rgb(197 166 106 / 0.28)" },
  correct: { boxShadow: "inset 0 0 0 3px rgb(137 167 124 / 0.95)", background: "rgb(137 167 124 / 0.35)" },
  missed: { boxShadow: "inset 0 0 0 3px rgb(166 181 139 / 0.95)", backgroundImage: "repeating-linear-gradient(45deg, rgb(166 181 139 / 0.35) 0 4px, transparent 4px 9px)" },
  extra: { boxShadow: "inset 0 0 0 3px rgb(197 111 104 / 0.95)", background: "rgb(197 111 104 / 0.3)" },
  hint: { boxShadow: "inset 0 0 0 2px rgb(197 166 106 / 0.8)", animation: "pulse-ring 1.4s ease-out 2" },
};

export function Board({
  fen,
  mode,
  orientation,
  onMove,
  onSquareToggle,
  marks,
  lastMove,
  disabled,
  className,
  ariaLabel,
}: BoardProps) {
  const { data } = useStore();
  const prefs = data.profile?.preferences;
  const showLegal = prefs?.showLegalMoves ?? true;
  const showCoords = prefs?.showCoordinates ?? true;

  const game = useMemo(() => new Chess(fen), [fen]);
  const side = game.turn();
  const boardOrientation = orientation ?? (side === "w" ? "white" : "black");

  const [from, setFrom] = useState<Square | null>(null);
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  // Reset selection when the position changes.
  const [seenFen, setSeenFen] = useState(fen);
  if (seenFen !== fen) {
    setSeenFen(fen);
    setFrom(null);
    setPromo(null);
  }

  const targets = useMemo(() => {
    if (!from) return [] as { to: Square; capture: boolean }[];
    return game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, capture: Boolean(m.captured) }));
  }, [from, game]);

  function tryMove(src: Square, dst: Square, promotion?: PieceSymbol): boolean {
    if (disabled || mode !== "move") return false;
    const legal = game.moves({ square: src, verbose: true }).filter((m) => m.to === dst);
    if (!legal.length) return false;
    if (legal.some((m) => m.promotion) && !promotion) {
      setPromo({ from: src, to: dst });
      return false;
    }
    const c = new Chess(fen);
    const m = c.move({ from: src, to: dst, promotion });
    setFrom(null);
    onMove?.({ san: m.san, from: m.from, to: m.to, fenAfter: c.fen() });
    return true;
  }

  function handleSquare(square: Square) {
    if (disabled) return;
    if (mode === "select") {
      onSquareToggle?.(square);
      return;
    }
    if (mode !== "move") return;
    const piece = game.get(square);
    if (from) {
      if (from === square) return setFrom(null);
      if (targets.some((t) => t.to === square)) {
        tryMove(from, square);
        return;
      }
    }
    setFrom(piece && piece.color === side ? square : null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (lastMove) {
    squareStyles[lastMove.from] = { background: "rgb(197 166 106 / 0.22)" };
    squareStyles[lastMove.to] = { background: "rgb(197 166 106 / 0.32)" };
  }
  if (game.inCheck()) {
    const k = game.findPiece({ type: "k", color: side })[0];
    if (k) squareStyles[k] = { background: "radial-gradient(circle, rgb(197 111 104 / 0.75) 0%, rgb(197 111 104 / 0.25) 55%, transparent 75%)" };
  }
  if (from) squareStyles[from] = { ...squareStyles[from], background: "rgb(166 181 139 / 0.45)" };
  if (showLegal && mode === "move") {
    for (const t of targets) {
      squareStyles[t.to] = {
        ...squareStyles[t.to],
        backgroundImage: t.capture
          ? "radial-gradient(circle, transparent 58%, rgb(20 24 18 / 0.45) 60%)"
          : "radial-gradient(circle, rgb(20 24 18 / 0.42) 18%, transparent 20%)",
      };
    }
  }
  for (const [sq, mark] of Object.entries(marks ?? {})) {
    if (mark) squareStyles[sq] = { ...squareStyles[sq], ...MARK_STYLE[mark] };
  }

  return (
    <div className={cx("relative w-full", className)}>
      <div
        role="application"
        aria-label={ariaLabel ?? `Chess board, ${side === "w" ? "White" : "Black"} to move`}
        className="cb-frame relative rounded-[6px] p-[6px] shadow-[var(--shadow-3)]"
      >
        <Chessboard
          options={{
            id: "chessos-board",
            position: fen,
            boardOrientation,
            showNotation: showCoords,
            allowDragging: mode === "move" && !disabled,
            canDragPiece: ({ piece }) => mode === "move" && !disabled && piece.pieceType[0] === side,
            onPieceDrop: ({ sourceSquare, targetSquare }) =>
              targetSquare ? tryMove(sourceSquare as Square, targetSquare as Square) : false,
            onSquareClick: ({ square }) => handleSquare(square as Square),
            onPieceDrag: ({ square }) => {
              if (square && mode === "move") setFrom(square as Square);
            },
            squareStyles,
            animationDurationInMs: 200,
            boardStyle: { borderRadius: "3px", overflow: "hidden" },
            lightSquareStyle: { backgroundColor: "var(--sq-light)" },
            darkSquareStyle: { backgroundColor: "var(--sq-dark)" },
            squareStyle: { boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.06)" },
            darkSquareNotationStyle: { color: "var(--sq-light)", fontFamily: "var(--font-plex-mono)", fontSize: "10px", fontWeight: 500 },
            lightSquareNotationStyle: { color: "var(--sq-dark)", fontFamily: "var(--font-plex-mono)", fontSize: "10px", fontWeight: 500 },
            dropSquareStyle: { boxShadow: "inset 0 0 0 3px rgb(166 181 139 / 0.8)" },
            draggingPieceStyle: { transform: "scale(1.12)", filter: "drop-shadow(0 10px 8px rgb(0 0 0 / 0.45))" },
          }}
        />
        {promo && (
          <PromotionPicker
            color={side}
            onPick={(p) => {
              const sel = promo;
              setPromo(null);
              tryMove(sel.from, sel.to, p);
            }}
            onCancel={() => setPromo(null)}
          />
        )}
      </div>
    </div>
  );
}

function PromotionPicker({
  color,
  onPick,
  onCancel,
}: {
  color: "w" | "b";
  onPick: (p: PieceSymbol) => void;
  onCancel: () => void;
}) {
  const pieces: { p: PieceSymbol; name: string; glyph: string }[] = [
    { p: "q", name: "Queen", glyph: color === "w" ? "♕" : "♛" },
    { p: "r", name: "Rook", glyph: color === "w" ? "♖" : "♜" },
    { p: "b", name: "Bishop", glyph: color === "w" ? "♗" : "♝" },
    { p: "n", name: "Knight", glyph: color === "w" ? "♘" : "♞" },
  ];
  return (
    <div className="absolute inset-0 z-20 grid place-items-center rounded-[6px] bg-black/55 backdrop-blur-[2px]" role="dialog" aria-label="Choose promotion piece">
      <div className="settle surface-raised p-4">
        <div className="eyebrow mb-3 text-center">Promote to</div>
        <div className="flex gap-2">
          {pieces.map((x) => (
            <button
              key={x.p}
              onClick={() => onPick(x.p)}
              aria-label={x.name}
              className="grid size-14 place-items-center rounded-[5px] border border-line bg-surface-3 text-4xl text-ink transition hover:border-accent active:translate-y-px"
            >
              {x.glyph}
            </button>
          ))}
        </div>
        <button onClick={onCancel} className="mt-3 w-full text-center text-[12px] text-ink-3 hover:text-ink-2">
          Cancel
        </button>
      </div>
    </div>
  );
}
