// Practice-mode state: the single explicit state object shared by the trainer's
// functions, plus small read helpers. See useTrainer.ts.
import { reactive, ref, shallowRef, type Ref, type ShallowRef } from 'vue';
import { Chess } from 'chess.js';
import { loadSettings } from '@/lib/settings.ts';
import type { Feedback, LineMove, Move, Opening, Settings, Side, Variation } from '@/types.ts';

/** Hint level at which the full move (arrow) is shown. */
export const HINT_MOVE_LEVEL = 2;

export interface TrainerState {
  readonly openings: ShallowRef<Opening[]>;
  readonly loadErrors: Ref<string[]>;
  readonly settings: Settings;
  /** chess.js is not reactive; `version` is bumped after each change so computeds update. */
  readonly chess: { current: Chess };
  readonly version: Ref<number>;
  readonly opening: ShallowRef<Opening | null>;
  readonly variation: ShallowRef<Variation | null>;
  readonly side: Ref<Side>;
  readonly orientation: Ref<Side>;
  readonly ply: Ref<number>;
  readonly mistakes: Ref<number>;
  readonly wrongAtPly: Ref<number>;
  readonly hintLevel: Ref<number>;
  readonly isFinished: Ref<boolean>;
  /** An automatic opponent move is pending. */
  readonly isBusy: Ref<boolean>;
  readonly lastMove: Ref<Move | null>;
  readonly feedback: ShallowRef<Feedback | null>;
  readonly explainedIndex: Ref<number | null>;
  readonly timer: { current: ReturnType<typeof setTimeout> | undefined };
}

// ---------------------------------------------------------------- reads

export function expectedMove(state: TrainerState): LineMove | null {
  return state.variation.value?.moves[state.ply.value] ?? null;
}

export function playedMoves(state: TrainerState): LineMove[] {
  return state.variation.value?.moves.slice(0, state.ply.value) ?? [];
}

export function turnOf(state: TrainerState): Side {
  return state.chess.current.turn() === 'w' ? 'white' : 'black';
}

export function isInteractive(state: TrainerState): boolean {
  return state.variation.value !== null && !state.isFinished.value && !state.isBusy.value;
}

export function touch(state: TrainerState): void {
  state.version.value += 1;
}

export function createState(): TrainerState {
  return {
    openings: shallowRef<Opening[]>([]),
    loadErrors: ref<string[]>([]),
    settings: reactive<Settings>(loadSettings()),
    chess: { current: new Chess() },
    version: ref(0),
    opening: shallowRef<Opening | null>(null),
    variation: shallowRef<Variation | null>(null),
    side: ref<Side>('white'),
    orientation: ref<Side>('white'),
    ply: ref(0),
    mistakes: ref(0),
    wrongAtPly: ref(0),
    hintLevel: ref(0),
    isFinished: ref(false),
    isBusy: ref(false),
    lastMove: ref<Move | null>(null),
    feedback: shallowRef<Feedback | null>(null),
    explainedIndex: ref<number | null>(null),
    timer: { current: undefined },
  };
}
