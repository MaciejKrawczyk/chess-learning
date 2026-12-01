<script setup lang="ts">
// Interactive chess board (chess.com "green" look). Rendering + input only:
// the parent supplies the position and legal moves and decides what a move does.
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import '@/assets/board.css';
import {
  BOARD_SIZE,
  arrowPoints,
  boardCells,
  matchPieces,
  squareTransform,
  toSquare,
  type PieceView,
} from '@/lib/board-geometry.ts';
import type { Arrow, BoardMatrix, Move, Side, Square } from '@/types.ts';

const {
  board,
  orientation = 'white',
  lastMove = null,
  checkSquare = null,
  hintSquares = [],
  arrows = [],
  legalMoves = () => [],
} = defineProps<{
  /** 8x8 array from chess.js `board()`. */
  board: BoardMatrix;
  orientation?: Side;
  lastMove?: Move | null;
  checkSquare?: Square | null;
  hintSquares?: Square[];
  arrows?: Arrow[];
  /** Legal moves from a square; an empty list makes the board read-only. */
  legalMoves?: (square: Square) => Move[];
}>();

const emit = defineEmits<{
  move: [move: Move];
}>();

interface DragState {
  id: number;
  from: Square;
  x: number;
  y: number;
  over: Square | null;
  isMoved: boolean;
  startX: number;
  startY: number;
  wasSelected: boolean;
}

const DRAG_THRESHOLD_PX = 3;
const WRONG_FLASH_MS = 900;
const root = useTemplateRef<HTMLDivElement>('root');

function at(square: Square): { transform: string } {
  return squareTransform(square, orientation);
}

function squareFromEvent(event: PointerEvent): Square | null {
  if (root.value === null) {
    return null;
  }
  const rect = root.value.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * BOARD_SIZE);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * BOARD_SIZE);
  return toSquare({ x, y }, orientation);
}

const cells = computed(() => boardCells(orientation));

// ---------------------------------------------------------------- pieces with stable ids
const pieces = ref<PieceView[]>([]);
let nextId = 0;
const isFlipping = ref(false);

// ---------------------------------------------------------------- selection
const selected = ref<Square | null>(null);
const targets = computed(() => {
  if (selected.value === null) {
    return [];
  }
  const occupied = new Set(pieces.value.map((piece) => piece.square));
  return legalMoves(selected.value).map((move) => ({
    square: move.to,
    isCapture: occupied.has(move.to),
  }));
});

function deselect(): void {
  selected.value = null;
}

function canMoveTo(from: Square, to: Square): boolean {
  return legalMoves(from).some((move) => move.to === to);
}

watch(
  () => board,
  (value) => {
    const matched = matchPieces(pieces.value, value, nextId);
    pieces.value = matched.pieces;
    nextId = matched.nextId;
    deselect();
  },
  { immediate: true },
);

// Flipping the board should not animate pieces across it.
watch(
  () => orientation,
  () => {
    isFlipping.value = true;
    deselect();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        isFlipping.value = false;
      });
    });
  },
);

// ---------------------------------------------------------------- wrong-move flash (called by the parent)
const wrong = ref<{ square: Square; key: string }[]>([]);
let wrongTimer: ReturnType<typeof setTimeout> | undefined = undefined;
let wrongCount = 0;

function flashWrong(squaresToFlash: Square[]): void {
  wrongCount += 1; // new keys restart the CSS fade animation
  wrong.value = squaresToFlash.map((square) => ({
    square,
    key: `${String(wrongCount)}-${square}`,
  }));
  clearTimeout(wrongTimer);
  wrongTimer = setTimeout(() => {
    wrong.value = [];
  }, WRONG_FLASH_MS);
}

defineExpose({ flashWrong });

// ---------------------------------------------------------------- pointer input (click-click and drag-drop)
const drag = ref<DragState | null>(null);
const droppedId = ref<number | null>(null); // a just-dropped piece skips its slide animation

function pointerPosition(event: PointerEvent): { x: number; y: number; over: Square | null } {
  const rect = root.value?.getBoundingClientRect();
  const half = rect === undefined ? 0 : rect.width / BOARD_SIZE / 2;
  return {
    x: event.clientX - (rect?.left ?? 0) - half,
    y: event.clientY - (rect?.top ?? 0) - half,
    over: squareFromEvent(event),
  };
}

function tryMove(from: Square, to: Square): void {
  deselect();
  if (canMoveTo(from, to)) {
    emit('move', { from, to });
  }
}

function startDrag(event: PointerEvent, square: Square, wasSelected: boolean): void {
  const piece = pieces.value.find((item) => item.square === square);
  if (piece === undefined) {
    return;
  }
  drag.value = {
    id: piece.id,
    from: square,
    isMoved: false,
    startX: event.clientX,
    startY: event.clientY,
    wasSelected,
    ...pointerPosition(event),
  };
}

function onPointerDown(event: PointerEvent): void {
  const square = squareFromEvent(event);
  if (event.button !== 0 || square === null) {
    return;
  }
  const isMovable = legalMoves(square).length > 0;
  if (selected.value !== null && selected.value !== square && !isMovable) {
    tryMove(selected.value, square);
    return;
  }
  if (!isMovable) {
    deselect();
    return;
  }
  event.preventDefault();
  const wasSelected = selected.value === square;
  selected.value = square;
  startDrag(event, square, wasSelected);
}

function onPointerMove(event: PointerEvent): void {
  if (drag.value === null) {
    return;
  }
  const travelled = Math.hypot(
    event.clientX - drag.value.startX,
    event.clientY - drag.value.startY,
  );
  drag.value = {
    ...drag.value,
    ...pointerPosition(event),
    isMoved: drag.value.isMoved || travelled > DRAG_THRESHOLD_PX,
  };
}

function skipNextAnimation(id: number): void {
  droppedId.value = id;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      droppedId.value = null;
    });
  });
}

function onPointerUp(event: PointerEvent): void {
  const state = drag.value;
  if (state === null) {
    return;
  }
  drag.value = null;
  const to = squareFromEvent(event);
  if (to !== null && to !== state.from) {
    skipNextAnimation(state.id);
    tryMove(state.from, to);
    return;
  }
  if (!state.isMoved && state.wasSelected) {
    deselect();
  }
}

function pieceStyle(piece: PieceView): { transform: string } {
  if (drag.value?.id === piece.id) {
    return { transform: `translate(${String(drag.value.x)}px, ${String(drag.value.y)}px)` };
  }
  return at(piece.square);
}

function pieceClasses(piece: PieceView): (string | Record<string, boolean>)[] {
  return [
    piece.code,
    {
      dragging: drag.value?.id === piece.id,
      'no-anim': isFlipping.value || droppedId.value === piece.id,
    },
  ];
}

function isDragOver(square: Square): boolean {
  return drag.value !== null && drag.value.isMoved && drag.value.over === square;
}

onMounted(() => {
  addEventListener('pointermove', onPointerMove);
  addEventListener('pointerup', onPointerUp);
});

onBeforeUnmount(() => {
  removeEventListener('pointermove', onPointerMove);
  removeEventListener('pointerup', onPointerUp);
  clearTimeout(wrongTimer);
});
</script>

<template>
  <div ref="root" class="board" @pointerdown="onPointerDown" @contextmenu.prevent>
    <div class="squares">
      <div
        v-for="cell in cells"
        :key="cell.square"
        class="square"
        :class="[cell.isLight ? 'light' : 'dark', { 'drag-over': isDragOver(cell.square) }]"
      >
        <span v-if="cell.rank !== null" class="coord rank">{{ cell.rank }}</span>
        <span v-if="cell.file !== null" class="coord file">{{ cell.file }}</span>
      </div>
    </div>

    <div class="highlights">
      <template v-if="lastMove !== null">
        <div key="last-from" class="hl last" :style="at(lastMove.from)" />
        <div key="last-to" class="hl last" :style="at(lastMove.to)" />
      </template>
      <div v-if="selected !== null" class="hl selected" :style="at(selected)" />
      <div v-if="checkSquare !== null" class="hl check" :style="at(checkSquare)" />
      <div
        v-for="square in hintSquares"
        :key="`hint-${square}`"
        class="hl hint"
        :style="at(square)"
      />
      <div v-for="flash in wrong" :key="flash.key" class="hl wrong" :style="at(flash.square)" />
    </div>

    <div class="move-hints">
      <div
        v-for="target in targets"
        :key="target.square"
        class="dot"
        :class="{ capture: target.isCapture }"
        :style="at(target.square)"
      />
    </div>

    <div class="pieces">
      <div
        v-for="piece in pieces"
        :key="piece.id"
        class="piece"
        :class="pieceClasses(piece)"
        :style="pieceStyle(piece)"
      />
    </div>

    <svg class="arrows" viewBox="0 0 100 100">
      <polygon
        v-for="arrow in arrows"
        :key="`${arrow.kind}-${arrow.from}-${arrow.to}`"
        class="arrow"
        :class="arrow.kind"
        :points="arrowPoints(arrow, orientation)"
      />
    </svg>
  </div>
</template>
