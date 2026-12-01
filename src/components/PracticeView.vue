<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import UBadge from '@nuxt/ui/components/Badge.vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UProgress from '@nuxt/ui/components/Progress.vue';
import ChessBoard from '@/components/ChessBoard.vue';
import FeedbackCard from '@/components/FeedbackCard.vue';
import LineInfo from '@/components/LineInfo.vue';
import MoveList from '@/components/MoveList.vue';
import SetupPanel from '@/components/SetupPanel.vue';
import { useTrainer } from '@/composables/useTrainer.ts';
import type { LineChoice, Opening, Settings } from '@/types.ts';

const { openings, isActive } = defineProps<{
  openings: Opening[];
  /** Keyboard shortcuts only work while this view is visible. */
  isActive?: boolean;
}>();

const emit = defineEmits<{
  'load-files': [files: File[]];
}>();

const {
  settings,
  opening,
  variation,
  side,
  orientation,
  ply,
  mistakes,
  isFinished,
  lastMove,
  feedback,
  board,
  turn,
  checkSquare,
  totalMoves,
  playedMoves,
  learnPreview,
  explained,
  hintSquares,
  arrows,
  setOpenings,
  startFromSettings,
  practiceLine,
  restart,
  userMove,
  legalMoves,
  hint,
  undo,
  flip,
  explain,
} = useTrainer();

const boardComponent = useTemplateRef<InstanceType<typeof ChessBoard>>('boardComponent');

watch(
  () => openings,
  (list) => {
    setOpenings(list, []);
  },
  { immediate: true },
);

watch(feedback, (value) => {
  if (value?.kind === 'wrong') {
    boardComponent.value?.flashWrong(value.squares);
  }
});

const turnLabel = computed(() => {
  if (isFinished.value) {
    return 'Finished';
  }
  const who = turn.value === 'white' ? 'White' : 'Black';
  const whose = turn.value === side.value ? '(your side)' : '(opponent — you play it too)';
  return `${who} to move ${whose}`;
});

function updateSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
}

function startSelected(): void {
  startFromSettings(false);
}

function startRandom(): void {
  startFromSettings(true);
}

function onLoadFiles(files: File[]): void {
  emit('load-files', files);
}

const KEY_ACTIONS: Readonly<Record<string, () => void>> = { ArrowLeft: undo, h: hint, f: flip };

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

defineExpose({
  /** Start a specific line (from Study mode). */
  practice: (line: LineChoice): void => {
    practiceLine(line);
  },
});
</script>

<template>
  <div
    class="grid gap-6 lg:grid-cols-[minmax(0,min(78vh,44rem))_minmax(18rem,26rem)] lg:justify-center"
  >
    <section class="flex flex-col gap-3">
      <div class="flex items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">{{ opening?.name ?? 'No openings loaded' }}</h1>
          <div v-if="variation" class="text-sm text-muted">
            {{ variation.eco === '' ? '' : `${variation.eco} · ` }}{{ variation.name }}
          </div>
        </div>
        <UBadge
          v-if="variation"
          :label="`Training: ${side === 'white' ? 'White' : 'Black'}`"
          :color="side === 'white' ? 'neutral' : 'primary'"
          variant="solid"
        />
      </div>

      <ChessBoard
        ref="boardComponent"
        :board="board"
        :orientation="orientation"
        :last-move="lastMove"
        :check-square="checkSquare"
        :hint-squares="hintSquares"
        :arrows="arrows"
        :legal-moves="legalMoves"
        @move="userMove"
      />

      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span class="flex items-center gap-2 text-sm font-bold">
          <span
            v-if="!isFinished"
            class="size-3 rounded-full border border-neutral-500"
            :class="turn === 'white' ? 'bg-white' : 'bg-black'"
          />
          {{ turnLabel }}
        </span>
        <UProgress
          :model-value="ply"
          :max="Math.max(totalMoves, 1)"
          size="sm"
          class="min-w-20 flex-1"
        />
        <span class="text-sm text-muted">{{ ply }} / {{ totalMoves }} moves</span>
      </div>

      <div class="grid grid-cols-4 gap-2">
        <UButton
          label="💡 Hint"
          title="Hint (H)"
          color="neutral"
          variant="soft"
          block
          @click="hint"
        />
        <UButton
          label="↶ Undo"
          title="Take back (←)"
          color="neutral"
          variant="soft"
          block
          @click="undo"
        />
        <UButton label="⟲ Restart" color="neutral" variant="soft" block @click="restart" />
        <UButton
          label="⇅ Flip"
          title="Flip board (F)"
          color="neutral"
          variant="soft"
          block
          @click="flip"
        />
      </div>
    </section>

    <aside class="flex min-w-0 flex-col gap-4">
      <SetupPanel
        :openings="openings"
        :settings="settings"
        @update="updateSettings"
        @start="startSelected"
        @random="startRandom"
        @load-files="onLoadFiles"
      />
      <FeedbackCard
        :feedback="feedback"
        :learn-preview="learnPreview"
        :ply="ply"
        :explained="explained"
        :mistakes="mistakes"
        :is-finished="isFinished"
        @retry="restart"
        @next="startRandom"
      />
      <MoveList :moves="playedMoves" @pick-move="explain" />
      <LineInfo v-if="opening && variation" :opening="opening" :variation="variation" />
    </aside>
  </div>
</template>
