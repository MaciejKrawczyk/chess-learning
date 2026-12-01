<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import UButton from '@nuxt/ui/components/Button.vue';
import UCard from '@nuxt/ui/components/Card.vue';
import UFormField from '@nuxt/ui/components/FormField.vue';
import USelect from '@nuxt/ui/components/Select.vue';
import USwitch from '@nuxt/ui/components/Switch.vue';
import { RANDOM } from '@/lib/settings.ts';
import type { Opening, Settings, SideSetting } from '@/types.ts';

const { openings, settings } = defineProps<{
  openings: Opening[];
  settings: Settings;
}>();

const emit = defineEmits<{
  update: [patch: Partial<Settings>];
  start: [];
  random: [];
  'load-files': [files: File[]];
}>();

interface Item {
  label: string;
  value: string;
}

const SIDE_ITEMS: Item[] = [
  { label: '🎲 Random', value: RANDOM },
  { label: "Opening's side", value: 'auto' },
  { label: 'White', value: 'white' },
  { label: 'Black', value: 'black' },
];
const MODE_ITEMS: Item[] = [
  { label: 'Practice (from memory)', value: 'practice' },
  { label: 'Learn (show next move)', value: 'learn' },
];

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const currentOpening = computed(
  () => openings.find((opening) => opening.id === settings.opening) ?? null,
);
const openingItems = computed<Item[]>(() => [
  { label: '🎲 Random opening', value: RANDOM },
  ...openings.map((opening) => ({
    label: opening.eco === '' ? opening.name : `${opening.eco} · ${opening.name}`,
    value: opening.id,
  })),
]);
const variationItems = computed<Item[]>(() => [
  { label: '🎲 Random variation', value: RANDOM },
  ...(currentOpening.value?.variations ?? []).map((variation) => ({
    label: variation.name,
    value: variation.id,
  })),
]);

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isSideSetting(value: string): value is SideSetting {
  return SIDE_ITEMS.some((item) => item.value === value);
}

function onOpening(value: unknown): void {
  emit('update', { opening: asString(value), variation: RANDOM });
  emit('start');
}

function onVariation(value: unknown): void {
  emit('update', { variation: asString(value) });
  emit('start');
}

function onSide(value: unknown): void {
  const side = asString(value);
  if (isSideSetting(side)) {
    emit('update', { side });
    emit('start');
  }
}

function onMode(value: unknown): void {
  const mode = asString(value);
  if (mode === 'practice' || mode === 'learn') {
    emit('update', { mode });
  }
}

function onAutoOpponent(isEnabled: boolean): void {
  emit('update', { autoOpponent: isEnabled });
}

function onStart(): void {
  emit('start');
}

function onRandom(): void {
  emit('random');
}

function openFolderPicker(): void {
  fileInput.value?.click();
}

function onFiles(): void {
  const input = fileInput.value;
  if (input?.files === null || input?.files === undefined || input.files.length === 0) {
    return;
  }
  emit('load-files', [...input.files]);
  input.value = '';
}
</script>

<template>
  <UCard>
    <div class="flex flex-col gap-4">
      <UFormField label="Opening">
        <USelect
          :model-value="settings.opening"
          :items="openingItems"
          class="w-full"
          @update:model-value="onOpening"
        />
      </UFormField>

      <UFormField label="Variation">
        <USelect
          :model-value="currentOpening === null ? RANDOM : settings.variation"
          :items="variationItems"
          :disabled="currentOpening === null"
          class="w-full"
          @update:model-value="onVariation"
        />
      </UFormField>

      <div class="grid grid-cols-2 gap-3">
        <UFormField label="Side">
          <USelect
            :model-value="settings.side"
            :items="SIDE_ITEMS"
            class="w-full"
            @update:model-value="onSide"
          />
        </UFormField>
        <UFormField label="Mode">
          <USelect
            :model-value="settings.mode"
            :items="MODE_ITEMS"
            class="w-full"
            @update:model-value="onMode"
          />
        </UFormField>
      </div>

      <USwitch
        :model-value="settings.autoOpponent"
        label="Auto-play the opponent's moves"
        @update:model-value="onAutoOpponent"
      />

      <div class="grid grid-cols-2 gap-3">
        <UButton label="Start" block @click="onStart" />
        <UButton label="🎲 Random line" block variant="soft" @click="onRandom" />
      </div>

      <UButton
        label="📂 Load a folder of opening JSON files"
        color="neutral"
        variant="outline"
        block
        @click="openFolderPicker"
      />
      <input
        ref="fileInput"
        type="file"
        class="hidden"
        webkitdirectory
        multiple
        accept=".json,application/json"
        @change="onFiles"
      />
    </div>
  </UCard>
</template>
