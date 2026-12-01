<script setup lang="ts">
// Book-style view of one line: header, key ideas, the line in compact notation,
// and every move with its explanation (like an annotated game in a chess book).
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import UBadge from '@nuxt/ui/components/Badge.vue';
import UCard from '@nuxt/ui/components/Card.vue';
import ULink from '@nuxt/ui/components/Link.vue';
import USeparator from '@nuxt/ui/components/Separator.vue';
import { isSafeUrl, moveNumber } from '@/lib/format.ts';
import type { Opening, Variation } from '@/types.ts';

const { opening, variation, ply } = defineProps<{
  opening: Opening;
  variation: Variation;
  /** Half-moves played on the board; move index `ply - 1` is the current one. */
  ply: number;
}>();

const emit = defineEmits<{
  'go-to': [ply: number];
}>();

const notes = useTemplateRef<HTMLOListElement>('notes');
/** Where the current move sits in the notes box: one third from the top. */
const SCROLL_ANCHOR = 0.33;

const sideLabel = computed(() => {
  if (opening.side === null) {
    return null;
  }
  return opening.side === 'white' ? 'Repertoire for White' : 'Repertoire for Black';
});

/** Compact notation: "1.e4 e5 2.Nf3 Nc6 …", with the move number only before White's moves. */
const compact = computed(() =>
  variation.moves.map((move, index) => ({
    index,
    prefix: index % 2 === 0 ? moveNumber(index) : '',
    san: move.san,
  })),
);

function goToMove(index: number): void {
  emit('go-to', index + 1);
}

// Keep the current move's note visible while stepping through the line.
watch(
  () => ply,
  async (value) => {
    await nextTick();
    // Scroll only the notes box (never the page), so the board stays in view.
    const box = notes.value;
    const item = box?.querySelector<HTMLElement>(`[data-ply="${String(value)}"]`) ?? null;
    if (box === null || item === null) {
      return;
    }
    const isAbove = item.offsetTop < box.scrollTop;
    const isBelow = item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight;
    if (isAbove || isBelow) {
      box.scrollTo({ top: item.offsetTop - box.clientHeight * SCROLL_ANCHOR, behavior: 'smooth' });
    }
  },
);
</script>

<template>
  <UCard>
    <header class="flex flex-col gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <UBadge
          v-if="variation.eco !== ''"
          key="eco"
          :label="variation.eco"
          color="neutral"
          variant="soft"
        />
        <UBadge v-if="sideLabel !== null" key="side" :label="sideLabel" variant="subtle" />
        <UBadge
          v-for="tag in opening.tags"
          :key="tag"
          :label="tag"
          color="neutral"
          variant="outline"
          size="sm"
        />
      </div>
      <h2 class="text-xl font-bold">{{ opening.name }}</h2>
      <h3 class="text-base font-semibold text-muted">{{ variation.name }}</h3>
    </header>

    <section v-if="opening.description !== '' || variation.description !== ''" class="mt-4">
      <div class="text-xs font-bold tracking-wide text-muted uppercase">Key ideas</div>
      <p v-if="opening.description !== ''" class="mt-1 text-sm leading-relaxed">
        {{ opening.description }}
      </p>
      <p v-if="variation.description !== ''" class="mt-2 text-sm leading-relaxed">
        {{ variation.description }}
      </p>
    </section>

    <section class="mt-4">
      <div class="text-xs font-bold tracking-wide text-muted uppercase">Main line</div>
      <p class="mt-1 font-mono text-sm leading-7">
        <template v-for="item in compact" :key="item.index">
          <span v-if="item.prefix !== ''" class="text-muted">{{ item.prefix }}</span>
          <button
            type="button"
            class="mr-1 rounded px-0.5 hover:bg-elevated"
            :class="item.index === ply - 1 ? 'bg-primary/25 font-bold text-highlighted' : ''"
            @click="() => goToMove(item.index)"
          >
            {{ item.san }}
          </button>
        </template>
      </p>
    </section>

    <USeparator class="my-4" />

    <ol
      ref="notes"
      class="relative flex max-h-[60vh] flex-col gap-1 overflow-y-auto pr-1"
      aria-label="Annotated moves"
    >
      <li
        v-for="(move, index) in variation.moves"
        :key="index"
        :data-ply="index + 1"
        class="rounded-md border-l-4 px-3 py-2 transition-colors"
        :class="
          index === ply - 1
            ? 'border-primary bg-primary/10'
            : 'border-transparent hover:bg-elevated/60'
        "
      >
        <button type="button" class="w-full text-left" @click="() => goToMove(index)">
          <span class="font-mono font-bold">
            <span class="text-muted">{{ moveNumber(index) }}</span> {{ move.san }}
          </span>
          <span v-if="move.explanation !== ''" class="mt-0.5 block text-sm leading-relaxed">
            {{ move.explanation }}
          </span>
        </button>
      </li>
    </ol>

    <template v-if="opening.sources.length > 0">
      <USeparator class="my-4" />
      <div class="text-xs font-bold tracking-wide text-muted uppercase">Sources</div>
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
