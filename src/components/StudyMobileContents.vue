<script setup lang="ts">
// Mobile: a bar fixed at the bottom of the screen showing the current line. Tapping it
// opens a bottom sheet with all openings; choosing a line closes it.
import { computed, ref } from 'vue';
import UDrawer from '@nuxt/ui/components/Drawer.vue';
import OpeningIndex from '@/components/OpeningIndex.vue';
import type { Opening, Variation } from '@/types.ts';

const {
  openings,
  currentOpening = null,
  currentVariation = null,
} = defineProps<{
  openings: Opening[];
  currentOpening?: Opening | null;
  currentVariation?: Variation | null;
}>();

const emit = defineEmits<{
  'choose-line': [choice: { opening: Opening; variation: Variation }];
}>();

const isOpen = ref(false);

const currentLabel = computed(() => {
  if (currentOpening === null || currentVariation === null) {
    return 'Choose a line';
  }
  return `${currentOpening.name} · ${currentVariation.name}`;
});

function onOpenChange(isNowOpen: boolean): void {
  isOpen.value = isNowOpen;
}

function onChoose(choice: { opening: Opening; variation: Variation }): void {
  emit('choose-line', choice);
  isOpen.value = false;
}
</script>

<template>
  <div
    class="fixed inset-x-0 bottom-0 z-40 border-t border-default bg-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
  >
    <UDrawer
      :open="isOpen"
      title="Openings"
      :ui="{ content: 'max-h-[85dvh]', body: 'overflow-y-auto' }"
      @update:open="onOpenChange"
    >
      <button
        type="button"
        class="flex w-full items-center gap-3 px-4 py-3 text-left"
        :aria-expanded="isOpen"
      >
        <span class="text-xs font-bold tracking-wide text-muted uppercase">Openings</span>
        <span class="min-w-0 flex-1 truncate text-sm font-semibold">{{ currentLabel }}</span>
        <span aria-hidden="true" class="text-muted">▲</span>
      </button>

      <template #body>
        <OpeningIndex
          :openings="openings"
          :current-variation="currentVariation"
          @choose-line="onChoose"
        />
      </template>
    </UDrawer>
  </div>
</template>
