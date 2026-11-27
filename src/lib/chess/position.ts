import { Chess, SQUARES, type Color, type Move, type PieceSymbol, type Square } from "chess.js";

/**
 * Board-awareness helpers built entirely on chess.js. Every exercise answer
 * in ChessOS that can be computed from the rules is computed here rather
 * than typed in by hand, so the answers cannot be wrong about the position.
 */

export const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

export const PIECE_NAME: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export const opposite = (c: Color): Color => (c === "w" ? "b" : "w");
export const colorName = (c: Color) => (c === "w" ? "White" : "Black");

/** Throws with a readable message if the FEN is not a legal position. */
export function load(fen: string): Chess {
  return new Chess(fen);
}

export function piecesOf(chess: Chess, color: Color, includeKing = false) {
  const out: { square: Square; type: PieceSymbol }[] = [];
  for (const sq of SQUARES) {
    const p = chess.get(sq);
    if (p && p.color === color && (includeKing || p.type !== "k")) {
      out.push({ square: sq, type: p.type });
    }
  }
  return out;
}

/** Squares the piece on `from` can legally move to (side to move only). */
export function legalTargets(fen: string, from: Square): Square[] {
  const chess = load(fen);
  return uniq(chess.moves({ square: from, verbose: true }).map((m) => m.to));
}

/** Squares the piece on `from` attacks, regardless of whose turn it is. */
export function attackedSquaresFrom(chess: Chess, from: Square): Square[] {
  const piece = chess.get(from);
  if (!piece) return [];
  return SQUARES.filter((sq) => sq !== from && chess.attackers(sq, piece.color).includes(from));
}

/** Non-king pieces of the side NOT `by` that `by` currently attacks. */
export function attackedPieces(fen: string, by: Color): Square[] {
  const chess = load(fen);
  return piecesOf(chess, opposite(by))
    .filter((p) => chess.isAttacked(p.square, by))
    .map((p) => p.square);
}

/** Number of `color`'s own pieces that defend `square`. */
export function defenderCount(chess: Chess, square: Square, color: Color): number {
  return chess.attackers(square, color).filter((s) => s !== square).length;
}

/** Non-king pieces of `color` that no friendly piece defends. */
export function undefendedPieces(fen: string, color: Color): Square[] {
  const chess = load(fen);
  return piecesOf(chess, color)
    .filter((p) => defenderCount(chess, p.square, color) === 0)
    .map((p) => p.square);
}

/** Non-king pieces of `color` that are attacked and have no defender. */
export function hangingPieces(fen: string, color: Color): Square[] {
  const chess = load(fen);
  return piecesOf(chess, color)
    .filter(
      (p) =>
        chess.isAttacked(p.square, opposite(color)) &&
        defenderCount(chess, p.square, color) === 0,
    )
    .map((p) => p.square);
}

export function verboseMoves(fen: string): Move[] {
  return load(fen).moves({ verbose: true });
}

export function matingMoves(fen: string): string[] {
  return verboseMoves(fen)
    .filter((m) => {
      const c = load(fen);
      c.move(m.san);
      return c.isCheckmate();
    })
    .map((m) => m.san);
}

export function checkingMoves(fen: string): string[] {
  return verboseMoves(fen)
    .filter((m) => m.san.includes("+") || m.san.includes("#"))
    .map((m) => m.san);
}

export function captureMoves(fen: string): string[] {
  return verboseMoves(fen)
    .filter((m) => m.isCapture() || m.isEnPassant())
    .map((m) => m.san);
}

/** Captures of an opponent piece that was hanging before the move. */
export function winHangingMoves(fen: string): string[] {
  const chess = load(fen);
  const them = opposite(chess.turn());
  const hanging = new Set(hangingPieces(fen, them));
  return verboseMoves(fen)
    .filter((m) => m.captured && hanging.has(m.to))
    .map((m) => m.san);
}

/**
 * Enemy targets the piece that just landed on `square` attacks: the king,
 * or pieces worth more than the attacker, or undefended pieces. Two or more
 * of these after one move is a fork / double attack.
 */
export function forkTargets(fenAfter: string, square: Square): Square[] {
  const chess = load(fenAfter);
  const attacker = chess.get(square);
  if (!attacker) return [];
  const enemy = opposite(attacker.color);
  return attackedSquaresFrom(chess, square).filter((sq) => {
    const p = chess.get(sq);
    if (!p || p.color !== enemy) return false;
    if (p.type === "k") return true;
    if (PIECE_VALUE[p.type] > PIECE_VALUE[attacker.type]) return true;
    return defenderCount(chess, sq, enemy) === 0;
  });
}

/**
 * Is the piece on `square` safe from an immediate losing capture? Safe means
 * not attacked, or defended and attacked only by pieces worth at least as
 * much (a king can never capture a defended piece).
 */
export function isPieceSafe(chess: Chess, square: Square): boolean {
  const piece = chess.get(square);
  if (!piece) return true;
  const enemy = opposite(piece.color);
  const attackers = chess.attackers(square, enemy);
  if (attackers.length === 0) return true;
  if (defenderCount(chess, square, piece.color) === 0) return false;
  return attackers.every((a) => {
    const t = chess.get(a)!.type;
    return t === "k" || PIECE_VALUE[t] >= PIECE_VALUE[piece.type];
  });
}

/**
 * True if `san` creates a real fork: the moved piece attacks two or more
 * targets AND cannot simply be captured for free.
 */
export function isForkMove(fen: string, san: string): boolean {
  const chess = load(fen);
  const m = chess.move(san);
  return forkTargets(chess.fen(), m.to).length >= 2 && isPieceSafe(chess, m.to);
}

/** Pieces of the same colour that defend the piece on `square`. */
export function defendersOf(fen: string, square: Square): Square[] {
  const chess = load(fen);
  const piece = chess.get(square);
  if (!piece) return [];
  return chess.attackers(square, piece.color).filter((s) => s !== square);
}

/**
 * Exhaustive search: first moves after which EVERY reply allows mate in one.
 * Small enough (≈ 30 × 30 × 30 positions) to run in tests and on demand.
 */
export function forcedMateIn2(fen: string): string[] {
  const out: string[] = [];
  for (const m1 of verboseMoves(fen)) {
    const c1 = load(fen);
    c1.move(m1.san);
    if (c1.isCheckmate()) continue; // that is mate in one, not two
    if (c1.isGameOver()) continue;
    const replies = c1.moves();
    const allLose = replies.every((r) => {
      const c2 = load(c1.fen());
      c2.move(r);
      return matingMoves(c2.fen()).length > 0;
    });
    if (allLose) out.push(m1.san);
  }
  return out;
}

/** After the learner's correct first move: the defence that delays longest. */
export function bestDefence(fenAfterFirstMove: string): string | null {
  const c = load(fenAfterFirstMove);
  const replies = c.moves();
  if (!replies.length) return null;
  // Prefer replies that leave the fewest mating moves (hardest to find),
  // breaking ties by order so the result is deterministic.
  let best = replies[0];
  let bestCount = Infinity;
  for (const r of replies) {
    const c2 = load(fenAfterFirstMove);
    c2.move(r);
    const n = matingMoves(c2.fen()).length;
    if (n < bestCount) {
      best = r;
      bestCount = n;
    }
  }
  return best;
}

/** The same position with the other side to move (a "null move"). */
export function withSideToMoveSwapped(fen: string): string | null {
  const parts = fen.split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  const swapped = parts.join(" ");
  try {
    const c = load(swapped);
    // Illegal if the side that just "passed" is still giving check.
    return c ? swapped : null;
  } catch {
    return null;
  }
}

/** Could the opponent deliver mate immediately if it were their move? */
export function opponentHasMate(fen: string): boolean {
  if (load(fen).inCheck()) return false;
  const swapped = withSideToMoveSwapped(fen);
  return swapped ? matingMoves(swapped).length > 0 : false;
}

export function canCastle(fen: string, side: "k" | "q"): boolean {
  const san = side === "k" ? "O-O" : "O-O-O";
  return verboseMoves(fen).some((m) => m.san.replace(/[+#]/g, "") === san);
}

/**
 * After `san`, does the moved line piece pin an enemy piece? A pin means the
 * first enemy piece on one of the mover's rays has, directly behind it, an
 * enemy king (absolute pin) or a more valuable enemy piece (relative pin).
 */
export function pinsCreatedBy(fen: string, san: string): { pinned: Square; behind: Square }[] {
  const chess = load(fen);
  const m = chess.move(san);
  if (!isPieceSafe(chess, m.to)) return [];
  return pinsFromSquare(chess, m.to);
}

const RAYS: Record<"b" | "r" | "q", [number, number][]> = {
  b: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  r: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  q: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
};

export function pinsFromSquare(chess: Chess, from: Square) {
  const piece = chess.get(from);
  if (!piece || !(piece.type === "b" || piece.type === "r" || piece.type === "q")) return [];
  const out: { pinned: Square; behind: Square }[] = [];
  const [f0, r0] = coords(from);
  for (const [df, dr] of RAYS[piece.type]) {
    let first: Square | null = null;
    for (let f = f0 + df, r = r0 + dr; inBoard(f, r); f += df, r += dr) {
      const sq = toSquare(f, r);
      const p = chess.get(sq);
      if (!p) continue;
      if (!first) {
        if (p.color === piece.color) break;
        first = sq;
        continue;
      }
      const firstPiece = chess.get(first)!;
      if (
        p.color !== piece.color &&
        (p.type === "k" || PIECE_VALUE[p.type] > PIECE_VALUE[firstPiece.type])
      ) {
        out.push({ pinned: first, behind: sq });
      }
      break;
    }
  }
  return out;
}

/**
 * A skewer is the reverse of a pin: the FIRST enemy piece on the ray is the
 * more valuable one (often the king), and a piece behind it is exposed.
 */
export function skewersCreatedBy(fen: string, san: string): { front: Square; behind: Square }[] {
  const chess = load(fen);
  const m = chess.move(san);
  const piece = chess.get(m.to)!;
  if (!(piece.type === "b" || piece.type === "r" || piece.type === "q")) return [];
  if (!isPieceSafe(chess, m.to)) return [];
  const out: { front: Square; behind: Square }[] = [];
  const [f0, r0] = coords(m.to);
  for (const [df, dr] of RAYS[piece.type]) {
    let front: Square | null = null;
    for (let f = f0 + df, r = r0 + dr; inBoard(f, r); f += df, r += dr) {
      const sq = toSquare(f, r);
      const p = chess.get(sq);
      if (!p) continue;
      if (!front) {
        if (p.color === piece.color) break;
        front = sq;
        continue;
      }
      const fp = chess.get(front)!;
      if (p.color !== piece.color && PIECE_VALUE[fp.type] > PIECE_VALUE[p.type]) {
        out.push({ front, behind: sq });
      }
      break;
    }
  }
  return out;
}

/**
 * Enemy pieces that become attacked by a piece OTHER than the one that moved,
 * i.e. the attacks the move uncovered.
 */
export function discoveredTargets(fen: string, san: string): Square[] {
  const before = load(fen);
  const mover = before.turn();
  const enemy = opposite(mover);
  const after = load(fen);
  const m = after.move(san);
  const targets: Square[] = [];
  for (const p of piecesOf(after, enemy, true)) {
    const attackersBefore = new Set(before.attackers(p.square, mover));
    const newAttackers = after
      .attackers(p.square, mover)
      .filter((s) => s !== m.to && !attackersBefore.has(s));
    if (newAttackers.length) targets.push(p.square);
  }
  return targets;
}

/** Material balance from White's point of view, in pawns. */
export function materialBalance(fen: string): number {
  const chess = load(fen);
  let total = 0;
  for (const sq of SQUARES) {
    const p = chess.get(sq);
    if (p && p.type !== "k") total += (p.color === "w" ? 1 : -1) * PIECE_VALUE[p.type];
  }
  return total;
}

export function describeSquares(fen: string, squares: Square[]): string {
  const chess = load(fen);
  return squares
    .map((sq) => {
      const p = chess.get(sq);
      return p ? `${PIECE_NAME[p.type]} on ${sq}` : sq;
    })
    .join(", ");
}

function coords(sq: Square): [number, number] {
  return [sq.charCodeAt(0) - 97, Number(sq[1]) - 1];
}
function inBoard(f: number, r: number) {
  return f >= 0 && f < 8 && r >= 0 && r < 8;
}
function toSquare(f: number, r: number): Square {
  return `${String.fromCharCode(97 + f)}${r + 1}` as Square;
}
function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}
