<script setup lang="ts">
import { computed } from 'vue';
import UAlert from '@nuxt/ui/components/Alert.vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UCard from '@nuxt/ui/components/Card.vue';
import { moveNumber } from '@/lib/format.ts';
import type { Feedback, LineMove } from '@/types.ts';

const {
  feedback = null,
  learnPreview = null,
  ply = 0,
  explained = null,
  mistakes = 0,
  isFinished,
} = defineProps<{
  feedback?: Feedback | null;
  /** Next expected move, shown in Learn mode. */
  learnPreview?: LineMove | null;
  ply?: number;
  /** Move whose explanation is shown. */
  explained?: { index: number; move: LineMove } | null;
  mistakes?: number;
  isFinished?: boolean;
}>();

const emit = defineEmits<{
  retry: [];
  next: [];
}>();

type AlertColor = 'success' | 'error' | 'warning' | 'info' | 'neutral';

/** Alert colour per feedback kind. A complete Record, so a new kind will not compile until mapped. */
const ALERT_COLORS: Readonly<Record<Feedback['kind'], AlertColor>> = {
  intro: 'neutral',
  correct: 'success',
  opponent: 'success',
  done: 'success',
  wrong: 'error',
  'hint-piece': 'warning',
  'hint-move': 'warning',
};

const alertColor = computed<AlertColor>(() =>
  feedback === null ? 'neutral' : ALERT_COLORS[feedback.kind],
);

const doneText = computed(() => {
  if (feedback?.kind !== 'done') {
    return '';
  }
  if (feedback.mistakes === 0) {
    return 'Perfect — no mistakes.';
  }
  const plural = feedback.mistakes > 1 ? 's' : '';
  return `${String(feedback.mistakes)} mistake${plural}.`;
});

function onRetry(): void {
  emit('retry');
}

function onNext(): void {
  emit('next');
}
</script>

<template>
  <UCard>
    <div class="flex flex-col gap-3">
      <UAlert v-if="feedback" :color="alertColor" variant="subtle">
        <template #description>
          <div class="text-sm text-default">
            <template v-if="feedback.kind === 'correct'">
              <b>✓ {{ feedback.san }}</b> — correct!
            </template>
            <template v-else-if="feedback.kind === 'opponent'">
              Opponent played <b>{{ feedback.san }}</b>.
            </template>
            <template v-else-if="feedback.kind === 'wrong'">
              <b>✗ {{ feedback.san }}</b> is not the move in <i>{{ feedback.line }}</i>. Try again.
              <span v-if="feedback.other" class="block text-muted">
                That move belongs to another line: <b>{{ feedback.other }}</b>.
              </span>
              <span v-if="feedback.isStuck" class="block text-muted">
                Stuck? Press <b>Hint</b>.
              </span>
            </template>
            <template v-else-if="feedback.kind === 'hint-piece'">
              Hint: move the highlighted piece.
            </template>
            <template v-else-if="feedback.kind === 'hint-move'">
              The move is <b>{{ feedback.san }}</b>. {{ feedback.explanation }}
            </template>
            <template v-else-if="feedback.kind === 'done'">
              🏁 <b>Line complete!</b> {{ doneText }}
            </template>
            <span v-else class="text-muted">
              Play the first move of the line. You move the pieces for <b>both</b> sides.
            </span>
          </div>
        </template>
      </UAlert>

      <div v-if="isFinished" class="grid grid-cols-2 gap-3">
        <UButton label="Retry line" color="neutral" variant="soft" block @click="onRetry" />
        <UButton label="Next random line →" block @click="onNext" />
      </div>

      <div v-if="learnPreview" class="rounded-md border-l-4 border-sky-500 bg-sky-500/10 p-3">
        <div class="text-xs font-bold tracking-wide text-muted uppercase">Next move</div>
        <b>{{ moveNumber(ply) }} {{ learnPreview.san }}</b>
        <p v-if="learnPreview.explanation" class="mt-1 text-sm">
          {{ learnPreview.explanation }}
        </p>
      </div>

      <div v-if="explained">
        <div class="text-xs font-bold tracking-wide text-muted uppercase">
          {{ moveNumber(explained.index) }} {{ explained.move.san }}
        </div>
        <p v-if="explained.move.explanation" class="mt-1 text-sm">
          {{ explained.move.explanation }}
        </p>
        <p v-else class="mt-1 text-sm text-muted">No explanation for this move.</p>
      </div>

      <div class="text-xs text-muted">Mistakes: {{ mistakes }}</div>
    </div>
  </UCard>
</template>
