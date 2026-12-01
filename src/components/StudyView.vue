<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UKbd from '@nuxt/ui/components/Kbd.vue';
import AnnotatedLine from '@/components/AnnotatedLine.vue';
import ChessBoard from '@/components/ChessBoard.vue';
import MovePairs from '@/components/MovePairs.vue';
import StudyContents from '@/components/StudyContents.vue';
import StudyMobileContents from '@/components/StudyMobileContents.vue';
import { useStudy } from '@/composables/useStudy.ts';
import { isOwnedKeyEvent } from '@/lib/dom.ts';
import { moveNumber } from '@/lib/format.ts';
import type { LineChoice, Opening, Variation } from '@/types.ts';

const { openings, isActive } = defineProps<{
  openings: Opening[];
  /** Keyboard shortcuts only work while this view is visible. */
  isActive?: boolean;
}>();

const emit = defineEmits<{
  practice: [line: LineChoice];
}>();

const {
  opening,
  variation,
  ply,
  orientation,
  position,
  totalMoves,
  exploredMoves,
  select,
  goTo,
  step,
  flip,
  legalMoves,
  play,
  backToLine,
} = useStudy();

/** The hand-played moves in notation, numbered from where they left the line. */
const exploredText = computed(() =>
  exploredMoves.value
    .map((move, index) => {
      const plyIndex = ply.value + index;
      const isNumbered = index === 0 || plyIndex % 2 === 0;
      return isNumbered ? `${moveNumber(plyIndex)}${move.san}` : move.san;
    })
    .join(' '),
);

// Open the first line when openings (re)load, unless the current one still exists.
watch(
  () => openings,
  (list) => {
    const isCurrentLoaded = list.some((item) => item === opening.value);
    const [first] = list;
    const [firstVariation] = first?.variations ?? [];
    if (!isCurrentLoaded && first !== undefined && firstVariation !== undefined) {
      select(first, firstVariation);
    }
  },
  { immediate: true },
);

function onSelect(choice: { opening: Opening; variation: Variation }): void {
  select(choice.opening, choice.variation);
}

function onGoTo(value: number): void {
  goTo(value);
}

function toStart(): void {
  goTo(0);
}

function back(): void {
  step(-1);
}

function forward(): void {
  step(1);
}

function toEnd(): void {
  goTo(totalMoves.value);
}

function practice(): void {
  if (opening.value !== null && variation.value !== null) {
    emit('practice', {
      opening: opening.value,
      variation: variation.value,
      side: orientation.value,
    });
  }
}

const KEY_ACTIONS: Readonly<Record<string, () => void>> = {
  ArrowLeft: back,
  ArrowRight: forward,
  Home: toStart,
  End: toEnd,
  f: flip,
};

function onKey(event: KeyboardEvent): void {
  const action = KEY_ACTIONS[event.key];
  if (!isActive || isOwnedKeyEvent(event) || action === undefined) {
    return;
  }
  event.preventDefault();
  action();
}

// Touch: swipe left on the board for the next move, right for the previous one.
// A swipe that starts on a movable piece is a drag (the board cancels the event), not a swipe.
const SWIPE_MIN_PX = 40;
let touchStart: { x: number; y: number } | null = null;

function onSwipeStart(event: PointerEvent): void {
  const isSwipe = event.pointerType === 'touch' && !event.defaultPrevented;
  touchStart = isSwipe ? { x: event.clientX, y: event.clientY } : null;
}

function onSwipeEnd(event: PointerEvent): void {
  const start = touchStart;
  touchStart = null;
  if (start === null) {
    return;
  }
  const dx = event.clientX - start.x;
  const isHorizontal = Math.abs(dx) > Math.abs(event.clientY - start.y);
  if (isHorizontal && Math.abs(dx) >= SWIPE_MIN_PX) {
    step(dx < 0 ? 1 : -1);
  }
}

onMounted(() => {
  addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  removeEventListener('keydown', onKey);
});
</script>

<template>
  <div
    class="grid gap-6 pb-20 lg:grid-cols-[16rem_minmax(0,34rem)_minmax(0,1fr)] lg:pb-0 2xl:grid-cols-[18rem_minmax(0,44rem)_minmax(0,1fr)]"
  >
    <StudyContents
      class="hidden lg:block"
      :openings="openings"
      :current-variation="variation"
      @choose-line="onSelect"
    />

    <section class="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start">
      <h2 v-if="opening && variation" class="truncate text-sm lg:hidden">
        <span class="font-bold">{{ opening.name }}</span>
        <span class="text-muted"> · {{ variation.name }}</span>
      </h2>

      <!-- On short phone screens the board shrinks so the controls and moves stay visible. -->
      <div
        class="mx-auto w-full max-w-[max(16rem,calc(100dvh-19rem))] lg:max-w-none"
        @pointerdown="onSwipeStart"
        @pointerup="onSwipeEnd"
      >
        <ChessBoard
          v-if="position"
          :board="position.board"
          :orientation="orientation"
          :last-move="position.lastMove"
          :check-square="position.checkSquare"
          :legal-moves="legalMoves"
          @move="play"
        />
      </div>

      <div
        v-if="exploredMoves.length > 0"
        class="flex items-center gap-2 rounded-md bg-elevated px-3 py-2 text-sm"
        role="status"
      >
        <span class="flex min-w-0 flex-1 flex-wrap gap-x-1.5">
          <span class="font-semibold">Off the line:</span>
          <span class="font-mono">{{ exploredText }}</span>
        </span>
        <UButton
          label="Back to line"
          title="Return to the line (any move in the list does too)"
          color="neutral"
          variant="soft"
          @click="backToLine"
        />
      </div>

      <div class="flex items-center gap-2">
        <div class="grid flex-1 grid-cols-4 gap-1 sm:flex sm:flex-none">
          <UButton
            label="⏮"
            title="Start (Home)"
            aria-label="Start"
            color="neutral"
            variant="soft"
            size="lg"
            class="justify-center"
            @click="toStart"
          />
          <UButton
            label="◀"
            title="Previous move (←)"
            aria-label="Previous move"
            color="neutral"
            variant="soft"
            size="lg"
            class="justify-center"
            @click="back"
          />
          <UButton
            label="▶"
            title="Next move (→)"
            aria-label="Next move"
            color="neutral"
            variant="soft"
            size="lg"
            class="justify-center"
            @click="forward"
          />
          <UButton
            label="⏭"
            title="End (End)"
            aria-label="End"
            color="neutral"
            variant="soft"
            size="lg"
            class="justify-center"
            @click="toEnd"
          />
        </div>
        <span class="hidden text-sm text-muted sm:inline sm:flex-1 sm:text-center">
          Move {{ ply }} / {{ totalMoves }}
        </span>
        <UButton
          label="⇅ Flip"
          title="Flip board (F)"
          color="neutral"
          variant="soft"
          size="lg"
          @click="flip"
        />
      </div>

      <MovePairs
        v-if="variation"
        class="lg:hidden"
        :moves="variation.moves"
        :ply="ply"
        is-compact
        @go-to="onGoTo"
      />

      <UButton
        :label="`Practice this line as ${orientation === 'white' ? 'White' : 'Black'} →`"
        size="lg"
        block
        @click="practice"
      />

      <p class="hidden flex-wrap items-center gap-1 text-xs text-muted lg:flex">
        Keys: <UKbd value="←" /> <UKbd value="→" /> move · <UKbd value="Home" />
        <UKbd value="End" /> jump · <UKbd value="F" /> flip · drag pieces to try other moves
      </p>
    </section>

    <AnnotatedLine
      v-if="opening && variation"
      :opening="opening"
      :variation="variation"
      :ply="ply"
      @go-to="onGoTo"
    />

    <StudyMobileContents
      class="lg:hidden"
      :openings="openings"
      :current-opening="opening"
      :current-variation="variation"
      @choose-line="onSelect"
    />
  </div>
</template>
