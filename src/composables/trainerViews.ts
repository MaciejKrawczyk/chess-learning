// Practice-mode views: read-only computed values derived from the trainer state.
import { computed, type ComputedRef } from 'vue';
import { kingInCheck } from '@/lib/chess-helpers.ts';
import type { Arrow, BoardMatrix, LineMove, Side, Square } from '@/types.ts';
import {
  HINT_MOVE_LEVEL,
  expectedMove,
  playedMoves,
  turnOf,
  type TrainerState,
} from './trainerState.ts';

function hintArrows(state: TrainerState, isLearnMode: boolean): Arrow[] {
  const move = expectedMove(state);
  if (move === null || state.isFinished.value) {
    return [];
  }
  if (state.hintLevel.value >= HINT_MOVE_LEVEL) {
    return [{ from: move.from, to: move.to, kind: 'hint' }];
  }
  return isLearnMode ? [{ from: move.from, to: move.to, kind: 'learn' }] : [];
}

function hintSquares(state: TrainerState): Square[] {
  const move = expectedMove(state);
  if (move === null || state.isFinished.value || state.hintLevel.value === 0) {
    return [];
  }
  return state.hintLevel.value === 1 ? [move.from] : [move.from, move.to];
}

function explainedMove(state: TrainerState): { index: number; move: LineMove } | null {
  const index = state.explainedIndex.value;
  const move = index === null ? undefined : state.variation.value?.moves[index];
  return index === null || move === undefined ? null : { index, move };
}

export interface TrainerViews {
  board: ComputedRef<BoardMatrix>;
  turn: ComputedRef<Side>;
  checkSquare: ComputedRef<Square | null>;
  totalMoves: ComputedRef<number>;
  playedMoves: ComputedRef<LineMove[]>;
  learnPreview: ComputedRef<LineMove | null>;
  explained: ComputedRef<{ index: number; move: LineMove } | null>;
  hintSquares: ComputedRef<Square[]>;
  arrows: ComputedRef<Arrow[]>;
}

/** Reading `version` makes a computed re-run after the chess position changes. */
export function trackPosition(state: TrainerState): number {
  return state.version.value;
}

export function createViews(state: TrainerState): TrainerViews {
  const withPosition = <T>(read: () => T): ComputedRef<T> =>
    computed(() => {
      trackPosition(state);
      return read();
    });
  const learnPreview = computed(() =>
    state.settings.mode === 'learn' && !state.isFinished.value ? expectedMove(state) : null,
  );
  return {
    board: withPosition(() => state.chess.current.board()),
    turn: withPosition(() => turnOf(state)),
    checkSquare: withPosition(() => kingInCheck(state.chess.current)),
    totalMoves: computed(() => state.variation.value?.moves.length ?? 0),
    playedMoves: computed(() => playedMoves(state)),
    learnPreview,
    explained: computed(() => explainedMove(state)),
    hintSquares: computed(() => hintSquares(state)),
    arrows: computed(() => hintArrows(state, learnPreview.value !== null)),
  };
}
