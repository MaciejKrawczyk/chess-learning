#!/usr/bin/env node
// Extracts the Lucide icons that Nuxt UI uses into src/assets/icons.json, so the app
// bundles them instead of downloading them from api.iconify.design at runtime
// (no third-party requests, works offline). Re-run after upgrading @nuxt/ui:
//
//   npm run icons
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getIcons } from '@iconify/utils';
import { icons as lucide } from '@iconify-json/lucide';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NUXT_UI_DIST = path.join(ROOT, 'node_modules', '@nuxt', 'ui', 'dist');
const OUTPUT = path.join(ROOT, 'src', 'assets', 'icons.json');
const ICON_PATTERN = /i-lucide-([a-z0-9-]+)/g;

async function listFiles(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && /\.(mjs|vue)$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

/** Every `i-lucide-*` icon name referenced by Nuxt UI's built files. */
async function usedIconNames(): Promise<string[]> {
  const files = await listFiles(NUXT_UI_DIST);
  const texts = await Promise.all(files.map(async (file) => await fs.readFile(file, 'utf8')));
  const names = new Set(
    texts.flatMap((text) => [...text.matchAll(ICON_PATTERN)].map((match) => match[1] ?? '')),
  );
  names.delete('');
  return [...names].toSorted((a, b) => a.localeCompare(b));
}

const iconNames = await usedIconNames();
const subset = getIcons(lucide, iconNames);
if (subset === null) {
  throw new Error('No Lucide icons found');
}
await fs.writeFile(OUTPUT, `${JSON.stringify(subset)}\n`);
console.log(`Wrote ${String(iconNames.length)} icons to ${path.relative(ROOT, OUTPUT)}`);
