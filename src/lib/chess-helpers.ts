// Small pure helpers around chess.js, shared by the trainer and the study view.
import { Chess, type Move as ChessMove } from 'chess.js';
import { stripSan } from './openings.ts';
import type { BoardMatrix, LineMove, Move, Square, Variation } from '../types.ts';

/** Picks a random element. Throws on an empty list (callers check first). */
export function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) {
    throw new Error('pick() called with an empty list');
  }
  return item;
}

/** Plays a move; returns null instead of throwing when it is illegal. */
export function tryChessMove(
  chess: Chess,
  move: Move,
  promotion: LineMove['promotion'],
): ChessMove | null {
  try {
    return chess.move(promotion === undefined ? move : { ...move, promotion });
  } catch {
    return null;
  }
}

function isPromotionMove(chess: Chess, move: Move): boolean {
  const piece = chess.get(move.from);
  return piece?.type === 'p' && (move.to.endsWith('8') || move.to.endsWith('1'));
}

/** The line's promotion piece when the squares match, otherwise a queen. */
export function promotionFor(chess: Chess, expected: LineMove, move: Move): LineMove['promotion'] {
  if (!isPromotionMove(chess, move)) {
    return undefined;
  }
  const isExpectedSquares = expected.from === move.from && expected.to === move.to;
  return isExpectedSquares && expected.promotion !== undefined ? expected.promotion : 'q';
}

/** True if `variation` starts with `playedSans` and then continues with `san`. */
export function continuesWith(
  variation: Variation,
  playedSans: readonly string[],
  san: string,
): boolean {
  const next = variation.moves[playedSans.length];
  return (
    next !== undefined &&
    stripSan(next.san) === stripSan(san) &&
    playedSans.every(
      (playedSan, index) => stripSan(variation.moves[index]?.san ?? '') === playedSan,
    )
  );
}

/** Square of the king of the side to move, if it is in check. */
export function kingInCheck(chess: Chess): Square | null {
  if (!chess.inCheck()) {
    return null;
  }
  const king = chess
    .board()
    .flat()
    .find((piece) => piece?.type === 'k' && piece.color === chess.turn());
  return king?.square ?? null;
}

/** A position of a line: the board after `ply` half-moves. */
export interface LinePosition {
  board: BoardMatrix;
  checkSquare: Square | null;
  lastMove: Move | null;
  /** FEN of the position, so a game can continue from it. */
  fen: string;
}

/** The current position of a game, as shown on the board. */
export function positionOf(chess: Chess, lastMove: Move | null): LinePosition {
  return { board: chess.board(), checkSquare: kingInCheck(chess), lastMove, fen: chess.fen() };
}

/** Legal moves from a square, one per target square (promotions are not listed four times). */
export function legalMovesFrom(chess: Chess, square: Square): Move[] {
  const seen = new Set<Square>();
  const moves: Move[] = [];
  for (const { from, to } of chess.moves({ square, verbose: true })) {
    if (!seen.has(to)) {
      seen.add(to);
      moves.push({ from, to });
    }
  }
  return moves;
}

/** A queen for a pawn reaching the last rank, otherwise nothing. */
export function autoPromotion(chess: Chess, move: Move): LineMove['promotion'] {
  return isPromotionMove(chess, move) ? 'q' : undefined;
}

/** Every position of a line, from the start (index 0) to after the last move. */
export function linePositions(variation: Variation): LinePosition[] {
  const chess = new Chess();
  const positions: LinePosition[] = [positionOf(chess, null)];
  for (const move of variation.moves) {
    const played = tryChessMove(chess, move, move.promotion);
    if (played === null) {
      return positions; // lines are validated on load, so this does not happen
    }
    positions.push(positionOf(chess, { from: played.from, to: played.to }));
  }
  return positions;
}
