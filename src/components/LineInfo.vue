<script setup lang="ts">
import { computed } from 'vue';
import UCard from '@nuxt/ui/components/Card.vue';
import ULink from '@nuxt/ui/components/Link.vue';
import { isSafeUrl } from '@/lib/format.ts';
import type { Opening, Variation } from '@/types.ts';

const { opening, variation } = defineProps<{
  opening: Opening;
  variation: Variation;
}>();

const description = computed(() =>
  variation.description === '' ? opening.description : variation.description,
);
</script>

<template>
  <UCard>
    <p v-if="description !== ''" class="text-sm">{{ description }}</p>
    <template v-if="opening.sources.length > 0">
      <div class="mt-3 text-xs font-bold tracking-wide text-muted uppercase">Sources</div>
      <ul class="mt-1 list-disc pl-5 text-sm">
        <li v-for="(source, index) in opening.sources" :key="index">
          <ULink
            v-if="isSafeUrl(source.url)"
            :href="source.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-primary"
          >
            {{ source.title ?? source.url }}
          </ULink>
          <span v-else>{{ source.title }}</span>
        </li>
      </ul>
    </template>
  </UCard>
</template>
