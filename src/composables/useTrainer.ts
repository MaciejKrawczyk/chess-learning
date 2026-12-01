// Practice mode: which line is being played, checking the user's moves against it,
// hints, undo, learn/practice modes.
//
// Structure: one explicit state object, and small functions that take it as their first
// argument (no hidden captured state), so every function stays short and testable.
import { watch } from 'vue';
import { Chess, type Move as ChessMove } from 'chess.js';
import { stripSan } from '@/lib/openings.ts';
import { continuesWith, pick, promotionFor, tryChessMove } from '@/lib/chess-helpers.ts';
import { RANDOM, chooseSide, saveSettings } from '@/lib/settings.ts';
import {
  HINT_MOVE_LEVEL,
  createState,
  expectedMove,
  isInteractive,
  playedMoves,
  touch,
  turnOf,
  type TrainerState,
} from './trainerState.ts';
import { createViews, type TrainerViews } from './trainerViews.ts';
import type { LineChoice, LineMove, Move, Opening, Square } from '@/types.ts';

const AUTO_PLAY_DELAY_MS = 450;
const STUCK_AFTER_MISTAKES = 2;

// ---------------------------------------------------------------- reads

/** Name of another loaded line that continues with this move, if any. */
function findOtherLine(state: TrainerState, san: string): string | null {
  const current = state.opening.value;
  const playedSans = playedMoves(state).map((move) => stripSan(move.san));
  const ordered = [
    ...state.openings.value.filter((opening) => opening === current),
    ...state.openings.value.filter((opening) => opening !== current),
  ];
  for (const opening of ordered) {
    const match = opening.variations.find(
      (variation) =>
        variation !== state.variation.value && continuesWith(variation, playedSans, san),
    );
    if (match !== undefined) {
      return opening === current ? match.name : opening.name;
    }
  }
  return null;
}

// ---------------------------------------------------------------- game flow

function maybeAutoPlay(state: TrainerState): void {
  const move = expectedMove(state);
  const isOpponentTurn = turnOf(state) !== state.side.value;
  if (move === null || state.isFinished.value || !state.settings.autoOpponent || !isOpponentTurn) {
    return;
  }
  state.isBusy.value = true;
  clearTimeout(state.timer.current);
  state.timer.current = setTimeout(() => {
    playOpponentMove(state, move);
  }, AUTO_PLAY_DELAY_MS);
}

function acceptMove(state: TrainerState, move: ChessMove, isByUser: boolean): void {
  state.ply.value += 1;
  state.wrongAtPly.value = 0;
  state.hintLevel.value = 0;
  state.lastMove.value = { from: move.from, to: move.to };
  state.explainedIndex.value = state.ply.value - 1;
  state.feedback.value = isByUser
    ? { kind: 'correct', san: move.san }
    : { kind: 'opponent', san: move.san };
  touch(state);
  if (state.ply.value >= (state.variation.value?.moves.length ?? 0)) {
    state.isFinished.value = true;
    state.feedback.value = { kind: 'done', mistakes: state.mistakes.value };
    return;
  }
  maybeAutoPlay(state);
}

function playOpponentMove(state: TrainerState, move: LineMove): void {
  state.isBusy.value = false;
  if (expectedMove(state) !== move) {
    return; // the line was restarted or undone meanwhile
  }
  const played = tryChessMove(state.chess.current, move, move.promotion);
  if (played !== null) {
    acceptMove(state, played, false);
  }
}

function rejectMove(state: TrainerState, move: ChessMove): void {
  state.chess.current.undo();
  touch(state);
  state.mistakes.value += 1;
  state.wrongAtPly.value += 1;
  state.feedback.value = {
    kind: 'wrong',
    san: move.san,
    line: state.variation.value?.name ?? '',
    other: findOtherLine(state, move.san),
    isStuck: state.wrongAtPly.value >= STUCK_AFTER_MISTAKES,
    squares: [move.from, move.to],
  };
}

/** Checks the user's move against the line. Returns true if it was accepted. */
function userMove(state: TrainerState, move: Move): boolean {
  const expected = expectedMove(state);
  if (expected === null || !isInteractive(state)) {
    return false;
  }
  const chess = state.chess.current;
  const played = tryChessMove(chess, move, promotionFor(chess, expected, move));
  if (played === null) {
    return false;
  }
  if (stripSan(played.san) === stripSan(expected.san)) {
    acceptMove(state, played, true);
    return true;
  }
  rejectMove(state, played);
  return false;
}

function startLine(state: TrainerState, line: LineChoice): void {
  clearTimeout(state.timer.current);
  state.chess.current = new Chess();
  state.opening.value = line.opening;
  state.variation.value = line.variation;
  state.side.value = line.side;
  state.orientation.value = line.side;
  state.ply.value = 0;
  state.mistakes.value = 0;
  state.wrongAtPly.value = 0;
  state.hintLevel.value = 0;
  state.isFinished.value = false;
  state.isBusy.value = false;
  state.lastMove.value = null;
  state.explainedIndex.value = null;
  state.feedback.value = { kind: 'intro' };
  touch(state);
  maybeAutoPlay(state);
}

function startFromSettings(state: TrainerState, isAllRandom: boolean): void {
  const list = state.openings.value;
  if (list.length === 0) {
    return;
  }
  const { settings } = state;
  const openingSetting = isAllRandom ? RANDOM : settings.opening;
  const opening = list.find((item) => item.id === openingSetting) ?? pick(list);
  const variationSetting = isAllRandom || openingSetting === RANDOM ? RANDOM : settings.variation;
  const variation =
    opening.variations.find((item) => item.id === variationSetting) ?? pick(opening.variations);
  const side = chooseSide(isAllRandom ? RANDOM : settings.side, opening);
  startLine(state, { opening, variation, side });
}

/** Starts a specific line (used by "Practice this line" in Study mode). */
function practiceLine(state: TrainerState, line: LineChoice): void {
  state.settings.opening = line.opening.id;
  state.settings.variation = line.variation.id;
  startLine(state, line);
}

function setOpenings(state: TrainerState, list: Opening[], errors: string[]): void {
  state.openings.value = list;
  state.loadErrors.value = errors;
  if (!list.some((item) => item.id === state.settings.opening)) {
    state.settings.opening = RANDOM;
    state.settings.variation = RANDOM;
  }
  startFromSettings(state, false);
}

function restart(state: TrainerState): void {
  const opening = state.opening.value;
  const variation = state.variation.value;
  if (opening !== null && variation !== null) {
    startLine(state, { opening, variation, side: state.side.value });
  }
}

function hint(state: TrainerState): void {
  const move = expectedMove(state);
  if (move === null || state.isFinished.value) {
    return;
  }
  state.hintLevel.value = Math.min(state.hintLevel.value + 1, HINT_MOVE_LEVEL);
  state.feedback.value =
    state.hintLevel.value === 1
      ? { kind: 'hint-piece' }
      : { kind: 'hint-move', san: move.san, explanation: move.explanation };
}

function undo(state: TrainerState): void {
  if (state.variation.value === null || state.ply.value === 0) {
    return;
  }
  clearTimeout(state.timer.current);
  state.isBusy.value = false;
  const isOpponentAutoPlayed =
    state.settings.autoOpponent &&
    state.ply.value >= 2 &&
    turnOf(state) === state.side.value &&
    !state.isFinished.value;
  const steps = Math.min(isOpponentAutoPlayed ? 2 : 1, state.ply.value);
  for (let step = 0; step < steps; step += 1) {
    state.chess.current.undo();
  }
  state.ply.value -= steps;
  state.isFinished.value = false;
  state.hintLevel.value = 0;
  state.wrongAtPly.value = 0;
  const previous = state.chess.current.history({ verbose: true }).at(-1);
  state.lastMove.value = previous === undefined ? null : { from: previous.from, to: previous.to };
  state.explainedIndex.value = state.ply.value > 0 ? state.ply.value - 1 : null;
  state.feedback.value = null;
  touch(state);
  maybeAutoPlay(state);
}

function legalMoves(state: TrainerState, square: Square): Move[] {
  if (!isInteractive(state)) {
    return [];
  }
  return state.chess.current.moves({ square, verbose: true }).map(({ from, to }) => ({ from, to }));
}

interface TrainerActions {
  legalMoves: (square: Square) => Move[];
  setOpenings: (list: Opening[], errors: string[]) => void;
  startFromSettings: (isAllRandom: boolean) => void;
  practiceLine: (line: LineChoice) => void;
  restart: () => void;
  userMove: (move: Move) => boolean;
  hint: () => void;
  undo: () => void;
  flip: () => void;
  explain: (index: number) => void;
}

type TrainerRefs = Pick<
  TrainerState,
  | 'openings'
  | 'loadErrors'
  | 'settings'
  | 'opening'
  | 'variation'
  | 'side'
  | 'orientation'
  | 'ply'
  | 'mistakes'
  | 'isFinished'
  | 'lastMove'
  | 'feedback'
>;

export type Trainer = TrainerRefs & TrainerViews & TrainerActions;

function createActions(state: TrainerState): TrainerActions {
  return {
    legalMoves: (square) => legalMoves(state, square),
    setOpenings: (list, errors) => {
      setOpenings(state, list, errors);
    },
    startFromSettings: (isAllRandom) => {
      startFromSettings(state, isAllRandom);
    },
    practiceLine: (line) => {
      practiceLine(state, line);
    },
    restart: () => {
      restart(state);
    },
    userMove: (move) => userMove(state, move),
    hint: () => {
      hint(state);
    },
    undo: () => {
      undo(state);
    },
    flip: () => {
      state.orientation.value = state.orientation.value === 'white' ? 'black' : 'white';
    },
    explain: (index) => {
      state.explainedIndex.value = index;
    },
  };
}

function watchSettings(state: TrainerState): void {
  watch(
    state.settings,
    () => {
      saveSettings(state.settings);
    },
    { deep: true },
  );
  watch(
    () => state.settings.autoOpponent,
    () => {
      maybeAutoPlay(state);
    },
  );
}

// ---------------------------------------------------------------- public composable

export function useTrainer(): Trainer {
  const state = createState();
  watchSettings(state);
  const refs: TrainerRefs = {
    openings: state.openings,
    loadErrors: state.loadErrors,
    settings: state.settings,
    opening: state.opening,
    variation: state.variation,
    side: state.side,
    orientation: state.orientation,
    ply: state.ply,
    mistakes: state.mistakes,
    isFinished: state.isFinished,
    lastMove: state.lastMove,
    feedback: state.feedback,
  };
  return { ...refs, ...createViews(state), ...createActions(state) };
}
