// Pure board geometry: squares <-> grid coordinates, CSS transforms, arrow shapes,
// and matching pieces between positions so moves can be animated.
import type { Arrow, BoardMatrix, Side, Square } from '../types.ts';

export const BOARD_SIZE = 8;
const LAST_INDEX = BOARD_SIZE - 1;
const PERCENT = 100;
const FILES = 'abcdefgh';
/** One square as a percentage of the board width. */
export const SQUARE_PERCENT = PERCENT / BOARD_SIZE;

// Arrow shape, in percent of the board width.
const ARROW_HEAD_LENGTH = 4.2;
const ARROW_SHAFT_HALF_WIDTH = 1;
const ARROW_HEAD_HALF_WIDTH = 2.3;
const ARROW_START_OFFSET = 2.5;
const ARROW_DECIMALS = 2;

export interface Point {
  x: number;
  y: number;
}

/** Column/row on screen (0..7, top-left origin) for a square. */
export function toPoint(square: Square, orientation: Side): Point {
  const file = FILES.indexOf(square.charAt(0));
  const rank = Number(square.charAt(1)) - 1;
  return orientation === 'white'
    ? { x: file, y: LAST_INDEX - rank }
    : { x: LAST_INDEX - file, y: rank };
}

/** Square at a screen column/row, or null outside the board. */
export function toSquare(point: Point, orientation: Side): Square | null {
  const isInside = point.x >= 0 && point.x <= LAST_INDEX && point.y >= 0 && point.y <= LAST_INDEX;
  if (!isInside) {
    return null;
  }
  const isWhite = orientation === 'white';
  const file = FILES.charAt(isWhite ? point.x : LAST_INDEX - point.x);
  const rank = isWhite ? BOARD_SIZE - point.y : point.y + 1;
  return `${file}${String(rank)}` as Square;
}

/** CSS transform that places a square-sized element on a square. */
export function squareTransform(square: Square, orientation: Side): { transform: string } {
  const { x, y } = toPoint(square, orientation);
  return { transform: `translate(${String(x * PERCENT)}%, ${String(y * PERCENT)}%)` };
}

export interface SquareCell {
  square: Square;
  isLight: boolean;
  /** Rank label (shown on the left edge) or null. */
  rank: string | null;
  /** File label (shown on the bottom edge) or null. */
  file: string | null;
}

/** All 64 squares in screen order, with colour and edge labels. */
export function boardCells(orientation: Side): SquareCell[] {
  const cells: SquareCell[] = [];
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const square = toSquare({ x, y }, orientation);
      if (square !== null) {
        cells.push({
          square,
          isLight: (FILES.indexOf(square.charAt(0)) + Number(square.charAt(1))) % 2 === 1,
          rank: x === 0 ? square.charAt(1) : null,
          file: y === LAST_INDEX ? square.charAt(0) : null,
        });
      }
    }
  }
  return cells;
}

function center(square: Square, orientation: Side): Point {
  const { x, y } = toPoint(square, orientation);
  const half = SQUARE_PERCENT / 2;
  return { x: x * SQUARE_PERCENT + half, y: y * SQUARE_PERCENT + half };
}

/** SVG polygon points (0..100 viewBox) for an arrow between two squares. */
export function arrowPoints(arrow: Arrow, orientation: Side): string {
  const start = center(arrow.from, orientation);
  const end = center(arrow.to, orientation);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const ux = (end.x - start.x) / length;
  const uy = (end.y - start.y) / length;
  const neck = { x: end.x - ux * ARROW_HEAD_LENGTH, y: end.y - uy * ARROW_HEAD_LENGTH };
  const tail = { x: start.x + ux * ARROW_START_OFFSET, y: start.y + uy * ARROW_START_OFFSET };
  const side = (point: Point, width: number, sign: number): Point => ({
    x: point.x - sign * uy * width,
    y: point.y + sign * ux * width,
  });
  const points = [
    side(tail, ARROW_SHAFT_HALF_WIDTH, 1),
    side(neck, ARROW_SHAFT_HALF_WIDTH, 1),
    side(neck, ARROW_HEAD_HALF_WIDTH, 1),
    end,
    side(neck, ARROW_HEAD_HALF_WIDTH, -1),
    side(neck, ARROW_SHAFT_HALF_WIDTH, -1),
    side(tail, ARROW_SHAFT_HALF_WIDTH, -1),
  ];
  return points
    .map((point) => `${point.x.toFixed(ARROW_DECIMALS)},${point.y.toFixed(ARROW_DECIMALS)}`)
    .join(' ');
}

/** A piece on screen. `id` stays the same while the piece moves, so it can animate. */
export interface PieceView {
  id: number;
  /** "wP", "bK", ... */
  code: string;
  square: Square;
}

interface PieceTarget {
  code: string;
  square: Square;
}

function distance(a: Square, b: Square): number {
  const pointA = toPoint(a, 'white');
  const pointB = toPoint(b, 'white');
  return Math.abs(pointA.x - pointB.x) + Math.abs(pointA.y - pointB.y);
}

/** Removes and returns the nearest piece of the same kind from the pool. */
function takeNearest(pool: PieceView[], target: PieceTarget): PieceView | null {
  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [index, candidate] of pool.entries()) {
    const candidateDistance = distance(candidate.square, target.square);
    if (candidate.code === target.code && candidateDistance < bestDistance) {
      bestDistance = candidateDistance;
      bestIndex = index;
    }
  }
  const [found] = bestIndex === -1 ? [] : pool.splice(bestIndex, 1);
  return found ?? null;
}

/**
 * Matches the pieces of a new position to the pieces on screen: unmoved pieces keep
 * their id, moved pieces reuse the nearest piece of the same kind (so the move animates),
 * and new pieces (promotions, a fresh board) get fresh ids starting at `firstFreeId`.
 * Pure function: returns the pieces and the next free id.
 */
export function matchPieces(
  current: readonly PieceView[],
  board: BoardMatrix,
  firstFreeId: number,
): { pieces: PieceView[]; nextId: number } {
  const pool = [...current];
  const kept: PieceView[] = [];
  const moved: PieceTarget[] = [];
  for (const piece of board.flat()) {
    if (piece !== null) {
      const target = { square: piece.square, code: `${piece.color}${piece.type.toUpperCase()}` };
      const index = pool.findIndex((p) => p.square === target.square && p.code === target.code);
      const [same] = index === -1 ? [] : pool.splice(index, 1);
      if (same === undefined) {
        moved.push(target);
      } else {
        kept.push(same);
      }
    }
  }
  const reused = moved.map((target) => takeNearest(pool, target));
  const fresh = reused.filter((piece) => piece === null).length;
  let freshIndex = 0;
  const placed = moved.map((target, index) => {
    const previous = reused[index] ?? null;
    if (previous !== null) {
      return { id: previous.id, code: target.code, square: target.square };
    }
    freshIndex += 1;
    return { id: firstFreeId + freshIndex - 1, code: target.code, square: target.square };
  });
  return { pieces: [...kept, ...placed], nextId: firstFreeId + fresh };
}
