// Study mode: read an opening line move by move, like a chess book or study
// (board + annotated notation, navigable with the keyboard).
import { computed, ref, shallowRef, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { linePositions, type LinePosition } from '@/lib/chess-helpers.ts';
import type { LineMove, Opening, Side, Variation } from '@/types.ts';

interface StudyState {
  readonly opening: ShallowRef<Opening | null>;
  readonly variation: ShallowRef<Variation | null>;
  /** Number of half-moves played on the board (0 = starting position). */
  readonly ply: Ref<number>;
  readonly orientation: Ref<Side>;
}

export interface Study {
  opening: ShallowRef<Opening | null>;
  variation: ShallowRef<Variation | null>;
  ply: Ref<number>;
  orientation: Ref<Side>;
  position: ComputedRef<LinePosition | null>;
  totalMoves: ComputedRef<number>;
  /** The move that led to the current position (null at the start). */
  currentMove: ComputedRef<LineMove | null>;
  select: (opening: Opening, variation: Variation) => void;
  goTo: (ply: number) => void;
  step: (delta: number) => void;
  flip: () => void;
}

function clampPly(state: StudyState, ply: number): number {
  const total = state.variation.value?.moves.length ?? 0;
  return Math.max(0, Math.min(total, ply));
}

function select(state: StudyState, opening: Opening, variation: Variation): void {
  state.opening.value = opening;
  state.variation.value = variation;
  state.ply.value = 0;
  state.orientation.value = opening.side ?? 'white';
}

export function useStudy(): Study {
  const state: StudyState = {
    opening: shallowRef<Opening | null>(null),
    variation: shallowRef<Variation | null>(null),
    ply: ref(0),
    orientation: ref<Side>('white'),
  };
  // Positions are computed once per line, so moving through it is instant.
  const positions = computed(() =>
    state.variation.value === null ? [] : linePositions(state.variation.value),
  );
  return {
    ...state,
    position: computed(() => positions.value[state.ply.value] ?? null),
    totalMoves: computed(() => state.variation.value?.moves.length ?? 0),
    currentMove: computed(() =>
      state.ply.value === 0 ? null : (state.variation.value?.moves[state.ply.value - 1] ?? null),
    ),
    select: (opening, variation) => {
      select(state, opening, variation);
    },
    goTo: (ply) => {
      state.ply.value = clampPly(state, ply);
    },
    step: (delta) => {
      state.ply.value = clampPly(state, state.ply.value + delta);
    },
    flip: () => {
      state.orientation.value = state.orientation.value === 'white' ? 'black' : 'white';
    },
  };
}
