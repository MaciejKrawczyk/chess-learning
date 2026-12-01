<script setup lang="ts">
// Study view of the line as move pairs, one row per move number
// ("1. e4 … c6", "2. d4 … d5"), with the current move's explanation below.
// Compact mode (mobile) shows a two-row window: the current pair and the next one,
// scrolled automatically as you step through the line. It can be expanded to show every move.
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import UButton from '@nuxt/ui/components/Button.vue';
import { keepPlyInView, scrollChildToTop } from '@/lib/dom.ts';
import { moveNumber } from '@/lib/format.ts';
import type { LineMove } from '@/types.ts';

const { moves, ply, isCompact } = defineProps<{
  moves: LineMove[];
  /** Half-moves played on the board; move index `ply - 1` is the current one. */
  ply: number;
  /** Show only the current pair and the next one (mobile). */
  isCompact?: boolean;
}>();

const emit = defineEmits<{
  'go-to': [ply: number];
}>();

interface PairMove {
  /** Half-move number after this move (1-based), used to jump to it. */
  ply: number;
  move: LineMove;
}

interface PairRow {
  number: number;
  white: PairMove;
  black: PairMove | null;
}

const list = useTemplateRef<HTMLOListElement>('list');
const listId = useId();

/** Compact mode only: the user opened the list to see every move. */
const isExpanded = ref(false);

/** Showing the two-row window (compact and not expanded). */
const isWindowed = computed(() => isCompact && !isExpanded.value);

const listClass = computed(() => {
  if (isWindowed.value) {
    return 'h-16 snap-y snap-mandatory';
  }
  return isCompact ? 'max-h-[45dvh]' : 'max-h-[50vh]';
});

const rows = computed<PairRow[]>(() => {
  const result: PairRow[] = [];
  for (let index = 0; index < moves.length; index += 2) {
    const white = moves[index];
    const black = moves[index + 1];
    if (white !== undefined) {
      result.push({
        number: index / 2 + 1,
        white: { ply: index + 1, move: white },
        black: black === undefined ? null : { ply: index + 2, move: black },
      });
    }
  }
  return result;
});

const current = computed(() => {
  const move = moves[ply - 1];
  return move === undefined ? null : { label: `${moveNumber(ply - 1)} ${move.san}`, move };
});

function moveClass(target: PairMove): string {
  return target.ply === ply
    ? 'bg-primary/25 font-bold text-highlighted'
    : 'hover:bg-elevated text-default';
}

function goToPly(target: number): void {
  emit('go-to', target);
}

/** Row (move number) that holds the current move; row 1 at the starting position. */
const currentRow = computed(() => Math.max(1, Math.ceil(ply / 2)));

async function scrollToCurrent(): Promise<void> {
  await nextTick();
  if (isWindowed.value) {
    scrollChildToTop(list.value, `[data-row="${String(currentRow.value)}"]`);
  } else {
    keepPlyInView(list.value, ply);
  }
}

function toggleExpanded(): void {
  isExpanded.value = !isExpanded.value;
}

watch([() => ply, isExpanded], scrollToCurrent);
</script>

<template>
  <div class="flex flex-col gap-3">
    <ol
      :id="listId"
      ref="list"
      class="relative overflow-y-auto font-mono text-base"
      :class="listClass"
      aria-label="Moves in pairs"
    >
      <li
        v-for="row in rows"
        :key="row.number"
        :data-row="row.number"
        class="snap-start grid grid-cols-[3rem_minmax(0,6rem)_1.5rem_minmax(0,6rem)] items-center rounded px-2 py-0.5 odd:bg-elevated/40"
      >
        <span class="text-muted">{{ row.number }}.</span>
        <button
          type="button"
          :data-ply="row.white.ply"
          :title="row.white.move.explanation"
          class="rounded px-1.5 py-0.5 text-left"
          :class="moveClass(row.white)"
          @click="() => goToPly(row.white.ply)"
        >
          {{ row.white.move.san }}
        </button>
        <span class="text-center text-muted">{{ row.black === null ? '' : '…' }}</span>
        <button
          v-if="row.black !== null"
          type="button"
          :data-ply="row.black.ply"
          :title="row.black.move.explanation"
          class="rounded px-1.5 py-0.5 text-left"
          :class="moveClass(row.black)"
          @click="() => goToPly(row.number * 2)"
        >
          {{ row.black.move.san }}
        </button>
      </li>
    </ol>

    <UButton
      v-if="isCompact"
      :label="isExpanded ? 'Show fewer moves' : `Show all ${String(rows.length)} moves`"
      :icon="isExpanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
      color="neutral"
      variant="ghost"
      size="sm"
      class="-mt-2 self-center"
      :aria-controls="listId"
      :aria-expanded="isExpanded"
      @click="toggleExpanded"
    />

    <div class="min-h-16 rounded-md border-l-4 border-primary bg-primary/10 px-3 py-2">
      <p v-if="current === null" class="text-sm text-muted">
        Starting position. Press → or click a move to step through the line.
      </p>
      <template v-else>
        <div class="font-mono text-sm font-bold">{{ current.label }}</div>
        <p class="mt-0.5 text-sm leading-relaxed">
          {{
            current.move.explanation === ''
              ? 'No explanation for this move.'
              : current.move.explanation
          }}
        </p>
      </template>
    </div>
  </div>
</template>
