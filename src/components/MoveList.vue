<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UCard from '@nuxt/ui/components/Card.vue';
import type { LineMove } from '@/types.ts';

const { moves } = defineProps<{
  /** Moves played so far. */
  moves: LineMove[];
}>();

const emit = defineEmits<{
  'pick-move': [index: number];
}>();

interface Cell {
  index: number;
  move: LineMove;
}

function cellAt(index: number): Cell | null {
  const move = moves[index];
  return move === undefined ? null : { index, move };
}

const rows = computed(() => {
  const result: { number: number; cells: (Cell | null)[] }[] = [];
  for (let index = 0; index < moves.length; index += 2) {
    result.push({ number: index / 2 + 1, cells: [cellAt(index), cellAt(index + 1)] });
  }
  return result;
});

const list = useTemplateRef<HTMLDivElement>('list');
watch(
  () => moves.length,
  async () => {
    await nextTick();
    if (list.value !== null) {
      list.value.scrollTop = list.value.scrollHeight;
    }
  },
);

function onSelect(index: number): void {
  emit('pick-move', index);
}
</script>

<template>
  <UCard :ui="{ body: 'p-2 sm:p-2' }">
    <template #header>
      <span class="text-xs font-bold tracking-wide text-muted uppercase">Moves</span>
    </template>
    <div ref="list" class="max-h-56 overflow-y-auto font-mono text-sm">
      <p v-if="rows.length === 0" class="p-2 text-muted">No moves yet.</p>
      <div
        v-for="row in rows"
        :key="row.number"
        class="grid grid-cols-[3rem_1fr_1fr] items-center odd:bg-elevated/50"
      >
        <span class="pl-2 text-muted">{{ row.number }}.</span>
        <template v-for="(cell, column) in row.cells" :key="column">
          <UButton
            v-if="cell"
            :label="cell.move.san"
            :title="cell.move.explanation"
            :variant="cell.index === moves.length - 1 ? 'soft' : 'ghost'"
            color="neutral"
            size="xs"
            class="justify-start font-mono"
            @click="() => onSelect(cell.index)"
          />
          <span v-else />
        </template>
      </div>
    </div>
  </UCard>
</template>
