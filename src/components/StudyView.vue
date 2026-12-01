<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UKbd from '@nuxt/ui/components/Kbd.vue';
import AnnotatedLine from '@/components/AnnotatedLine.vue';
import ChessBoard from '@/components/ChessBoard.vue';
import StudyContents from '@/components/StudyContents.vue';
import { useStudy } from '@/composables/useStudy.ts';
import type { LineChoice, Opening, Variation } from '@/types.ts';

const { openings, isActive } = defineProps<{
  openings: Opening[];
  /** Keyboard shortcuts only work while this view is visible. */
  isActive?: boolean;
}>();

const emit = defineEmits<{
  practice: [line: LineChoice];
}>();

const { opening, variation, ply, orientation, position, totalMoves, select, goTo, step, flip } =
  useStudy();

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
  const isTyping =
    event.target instanceof Element && event.target.closest('input, select') !== null;
  const action = KEY_ACTIONS[event.key];
  if (!isActive || isTyping || action === undefined) {
    return;
  }
  event.preventDefault();
  action();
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
    class="grid gap-6 lg:grid-cols-[16rem_minmax(0,34rem)_minmax(0,1fr)] 2xl:grid-cols-[18rem_minmax(0,44rem)_minmax(0,1fr)]"
  >
    <StudyContents :openings="openings" :current-variation="variation" @choose-line="onSelect" />

    <section class="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start">
      <ChessBoard
        v-if="position"
        :board="position.board"
        :orientation="orientation"
        :last-move="position.lastMove"
        :check-square="position.checkSquare"
      />

      <div class="flex items-center justify-between gap-2">
        <div class="flex gap-1">
          <UButton label="⏮" title="Start (Home)" color="neutral" variant="soft" @click="toStart" />
          <UButton
            label="◀"
            title="Previous move (←)"
            color="neutral"
            variant="soft"
            @click="back"
          />
          <UButton
            label="▶"
            title="Next move (→)"
            color="neutral"
            variant="soft"
            @click="forward"
          />
          <UButton label="⏭" title="End (End)" color="neutral" variant="soft" @click="toEnd" />
        </div>
        <span class="text-sm text-muted">Move {{ ply }} / {{ totalMoves }}</span>
        <UButton
          label="⇅ Flip"
          title="Flip board (F)"
          color="neutral"
          variant="ghost"
          @click="flip"
        />
      </div>

      <UButton
        :label="`Practice this line as ${orientation === 'white' ? 'White' : 'Black'} →`"
        size="lg"
        block
        @click="practice"
      />

      <p class="flex flex-wrap items-center gap-1 text-xs text-muted">
        Keys: <UKbd value="←" /> <UKbd value="→" /> move · <UKbd value="Home" />
        <UKbd value="End" /> jump · <UKbd value="F" /> flip
      </p>
    </section>

    <AnnotatedLine
      v-if="opening && variation"
      :opening="opening"
      :variation="variation"
      :ply="ply"
      @go-to="onGoTo"
    />
  </div>
</template>
