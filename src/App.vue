<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue';
import UAlert from '@nuxt/ui/components/Alert.vue';
import UApp from '@nuxt/ui/components/App.vue';
import ULink from '@nuxt/ui/components/Link.vue';
import UTabs from '@nuxt/ui/components/Tabs.vue';
import PracticeView from '@/components/PracticeView.vue';
import StudyView from '@/components/StudyView.vue';
import { releaseFocusAfterClick } from '@/lib/dom.ts';
import { loadOpeningsFromFiles, loadOpeningsFromModules } from '@/lib/openings.ts';
import type { AppMode, LineChoice, LoadResult, Opening } from '@/types.ts';
import logoUrl from '@/assets/pieces/cburnett/wN.svg';

const MODE_ITEMS: { label: string; value: AppMode }[] = [
  { label: '📖 Study', value: 'study' },
  { label: '♟ Practice', value: 'practice' },
];

const mode = ref<AppMode>('study');
const openings = shallowRef<Opening[]>([]);
const loadErrors = ref<string[]>([]);
const practiceView = useTemplateRef<InstanceType<typeof PracticeView>>('practiceView');

function applyLoaded(result: LoadResult): void {
  openings.value = result.openings;
  loadErrors.value = result.errors;
  if (result.errors.length > 0) {
    console.warn(`Opening file problems:\n${result.errors.join('\n')}`);
  }
}

// Every JSON file in /openings (and its sub-folders) is bundled by Vite.
// In dev mode, adding or editing a file reloads the app automatically.
applyLoaded(loadOpeningsFromModules(import.meta.glob('/openings/**/*.json', { eager: true })));

function onLoadFiles(files: File[]): void {
  loadOpeningsFromFiles(files)
    .then(applyLoaded)
    .catch((error: unknown) => {
      console.error('Could not load the folder', error);
    });
}

function onModeChange(value: string | number): void {
  if (value === 'study' || value === 'practice') {
    mode.value = value;
  }
}

function onPractice(line: LineChoice): void {
  practiceView.value?.practice(line);
  mode.value = 'practice';
}

const lineCount = computed(() =>
  openings.value.reduce((count, item) => count + item.variations.length, 0),
);
</script>

<template>
  <UApp>
    <header class="border-b border-default bg-elevated">
      <div class="mx-auto flex max-w-[110rem] items-center gap-3 px-3 py-2 sm:gap-4 sm:px-4">
        <div class="flex shrink-0 items-center gap-2 text-lg font-extrabold">
          <img :src="logoUrl" alt="Opening Trainer" class="size-8" />
          <span class="hidden sm:inline">Opening Trainer</span>
        </div>
        <UTabs
          :model-value="mode"
          :items="MODE_ITEMS"
          :content="false"
          size="md"
          class="w-full max-w-56"
          @update:model-value="onModeChange"
          @click="releaseFocusAfterClick"
        />
        <span class="ml-auto hidden text-sm text-muted sm:inline">
          {{ openings.length }} openings · {{ lineCount }} lines
        </span>
      </div>
    </header>

    <main class="mx-auto flex max-w-[110rem] flex-col gap-4 px-3 py-4 sm:px-4 sm:py-6">
      <UAlert
        v-if="loadErrors.length > 0"
        color="error"
        variant="subtle"
        :title="`${String(loadErrors.length)} problem(s) in opening files`"
      >
        <template #description>
          <ul class="list-disc pl-5">
            <li v-for="(error, index) in loadErrors" :key="index">{{ error }}</li>
          </ul>
        </template>
      </UAlert>

      <StudyView
        v-show="mode === 'study'"
        :openings="openings"
        :is-active="mode === 'study'"
        @practice="onPractice"
      />
      <PracticeView
        v-show="mode === 'practice'"
        ref="practiceView"
        :openings="openings"
        :is-active="mode === 'practice'"
        @load-files="onLoadFiles"
      />
    </main>

    <footer class="py-6 text-center text-xs text-muted">
      Built with <ULink href="https://vuejs.org/" class="text-primary">Vue</ULink> and
      <ULink href="https://ui.nuxt.com/" class="text-primary">Nuxt UI</ULink>. Pieces: “cburnett”
      set by Colin M.L. Burnett (GPLv2+). Rules:
      <ULink href="https://github.com/jhlywa/chess.js" class="text-primary">chess.js</ULink>
      (BSD-2).
    </footer>
  </UApp>
</template>
