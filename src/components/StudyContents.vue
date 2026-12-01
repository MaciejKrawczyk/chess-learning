<script setup lang="ts">
import UBadge from '@nuxt/ui/components/Badge.vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UCard from '@nuxt/ui/components/Card.vue';
import type { Opening, Variation } from '@/types.ts';

const { openings, currentVariation = null } = defineProps<{
  openings: Opening[];
  currentVariation?: Variation | null;
}>();

const emit = defineEmits<{
  'choose-line': [choice: { opening: Opening; variation: Variation }];
}>();

function onSelect(opening: Opening, variation: Variation): void {
  emit('choose-line', { opening, variation });
}
</script>

<template>
  <UCard :ui="{ body: 'p-2 sm:p-3' }">
    <template #header>
      <span class="text-xs font-bold tracking-wide text-muted uppercase">Openings</span>
    </template>
    <nav aria-label="Openings" class="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
      <section v-for="opening in openings" :key="opening.id">
        <div class="flex items-center gap-2 px-2 py-1">
          <UBadge
            v-if="opening.eco !== ''"
            key="eco"
            :label="opening.eco"
            color="neutral"
            variant="soft"
          />
          <span class="text-sm font-semibold">{{ opening.name }}</span>
          <UBadge
            v-if="opening.side !== null"
            key="side"
            :label="opening.side === 'white' ? 'W' : 'B'"
            :title="`Usually played by ${opening.side}`"
            :color="opening.side === 'white' ? 'neutral' : 'primary'"
            variant="outline"
            size="sm"
          />
        </div>
        <UButton
          v-for="variation in opening.variations"
          :key="variation.id"
          :label="variation.name"
          :variant="variation === currentVariation ? 'soft' : 'ghost'"
          :color="variation === currentVariation ? 'primary' : 'neutral'"
          size="sm"
          block
          class="justify-start pl-4 text-left"
          @click="() => onSelect(opening, variation)"
        />
      </section>
    </nav>
  </UCard>
</template>
