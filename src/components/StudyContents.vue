<script setup lang="ts">
// Desktop sidebar with the list of openings (Study mode).
import UCard from '@nuxt/ui/components/Card.vue';
import OpeningIndex from '@/components/OpeningIndex.vue';
import type { Opening, Variation } from '@/types.ts';

const { openings, currentVariation = null } = defineProps<{
  openings: Opening[];
  currentVariation?: Variation | null;
}>();

const emit = defineEmits<{
  'choose-line': [choice: { opening: Opening; variation: Variation }];
}>();

function onChoose(choice: { opening: Opening; variation: Variation }): void {
  emit('choose-line', choice);
}
</script>

<template>
  <UCard :ui="{ body: 'p-2 sm:p-3' }">
    <template #header>
      <span class="text-xs font-bold tracking-wide text-muted uppercase">Openings</span>
    </template>
    <OpeningIndex
      class="max-h-[70vh] overflow-y-auto"
      :openings="openings"
      :current-variation="currentVariation"
      @choose-line="onChoose"
    />
  </UCard>
</template>
