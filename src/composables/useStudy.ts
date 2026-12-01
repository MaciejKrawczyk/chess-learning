// Study mode: read an opening line move by move, like a chess book or study
// (board + annotated notation, navigable with the keyboard). Pieces can also be
// moved by hand: the line's next move steps forward, any other legal move leaves
// the line to explore freely until you go back to it.
import { computed, ref, shallowRef, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { Chess } from 'chess.js';
import {
  autoPromotion,
  legalMovesFrom,
  linePositions,
  positionOf,
  promotionFor,
  tryChessMove,
  type LinePosition,
} from '@/lib/chess-helpers.ts';
import type { LineMove, Move, Opening, Side, Square, Variation } from '@/types.ts';

/** A move played by hand off the line. */
interface ExploredMove extends Move {
  san: string;
}

interface ExploredStep {
  move: ExploredMove;
  position: LinePosition;
}

interface StudyState {
  readonly opening: ShallowRef<Opening | null>;
  readonly variation: ShallowRef<Variation | null>;
  /** Number of half-moves of the line played on the board (0 = starting position). */
  readonly ply: Ref<number>;
  readonly orientation: Ref<Side>;
  /** Moves played by hand after leaving the line at `ply` (empty = on the line). */
  readonly explored: ShallowRef<readonly ExploredStep[]>;
}

export interface Study {
  opening: ShallowRef<Opening | null>;
  variation: ShallowRef<Variation | null>;
  ply: Ref<number>;
  orientation: Ref<Side>;
  position: ComputedRef<LinePosition | null>;
  totalMoves: ComputedRef<number>;
  /** Moves played off the line; empty while following it. */
  exploredMoves: ComputedRef<ExploredMove[]>;
  select: (opening: Opening, variation: Variation) => void;
  goTo: (ply: number) => void;
  step: (delta: number) => void;
  flip: () => void;
  legalMoves: (square: Square) => Move[];
  /** Plays a move by hand: the line's next move steps forward, others explore. */
  play: (move: Move) => void;
  backToLine: () => void;
}

function clampPly(state: StudyState, ply: number): number {
  const total = state.variation.value?.moves.length ?? 0;
  return Math.max(0, Math.min(total, ply));
}

function goTo(state: StudyState, ply: number): void {
  state.explored.value = [];
  state.ply.value = clampPly(state, ply);
}

function select(state: StudyState, opening: Opening, variation: Variation): void {
  state.opening.value = opening;
  state.variation.value = variation;
  state.explored.value = [];
  state.ply.value = 0;
  state.orientation.value = opening.side ?? 'white';
}

function step(state: StudyState, delta: number): void {
  const explored = state.explored.value;
  if (explored.length === 0) {
    goTo(state, state.ply.value + delta);
  } else if (delta < 0) {
    // Off the line, going back takes back the hand-played moves first.
    state.explored.value = explored.slice(0, Math.max(0, explored.length + delta));
  }
}

function isSameSquares(lineMove: LineMove | undefined, move: Move): boolean {
  return lineMove?.from === move.from && lineMove.to === move.to;
}

function play(state: StudyState, current: LinePosition, move: Move): void {
  const next = state.variation.value?.moves[state.ply.value];
  const isOnLine = state.explored.value.length === 0;
  if (isOnLine && isSameSquares(next, move)) {
    goTo(state, state.ply.value + 1);
    return;
  }
  const chess = new Chess(current.fen);
  const promotion =
    next === undefined ? autoPromotion(chess, move) : promotionFor(chess, next, move);
  const played = tryChessMove(chess, move, promotion);
  if (played === null) {
    return;
  }
  const playedMove = { from: played.from, to: played.to };
  state.explored.value = [
    ...state.explored.value,
    { move: { ...playedMove, san: played.san }, position: positionOf(chess, playedMove) },
  ];
}

export function useStudy(): Study {
  const state: StudyState = {
    opening: shallowRef<Opening | null>(null),
    variation: shallowRef<Variation | null>(null),
    ply: ref(0),
    orientation: ref<Side>('white'),
    explored: shallowRef<readonly ExploredStep[]>([]),
  };
  // Positions are computed once per line, so moving through it is instant.
  const positions = computed(() =>
    state.variation.value === null ? [] : linePositions(state.variation.value),
  );
  const position = computed(
    () => state.explored.value.at(-1)?.position ?? positions.value[state.ply.value] ?? null,
  );
  const game = computed(() => (position.value === null ? null : new Chess(position.value.fen)));
  return {
    ...state,
    position,
    totalMoves: computed(() => state.variation.value?.moves.length ?? 0),
    exploredMoves: computed(() => state.explored.value.map((item) => item.move)),
    select: (opening, variation) => {
      select(state, opening, variation);
    },
    goTo: (ply) => {
      goTo(state, ply);
    },
    step: (delta) => {
      step(state, delta);
    },
    flip: () => {
      state.orientation.value = state.orientation.value === 'white' ? 'black' : 'white';
    },
    legalMoves: (square) => (game.value === null ? [] : legalMovesFrom(game.value, square)),
    play: (move) => {
      if (position.value !== null) {
        play(state, position.value, move);
      }
    },
    backToLine: () => {
      state.explored.value = [];
    },
  };
}
