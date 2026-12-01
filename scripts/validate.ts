#!/usr/bin/env node
// Validates every opening JSON file with real chess rules.
// Runs directly with Node's built-in TypeScript support (Node 22.18+).
//
//   npm run validate                          # all files in openings/
//   node scripts/validate.ts path/to/a.json   # specific files
//
// Exits with code 1 if there are errors (warnings don't fail).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeOpening } from '../src/lib/openings.ts';
import type { Opening, Variation } from '../src/types.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OPENINGS = path.join(ROOT, 'openings');
const MIN_PLIES = 4;

type ReadResult = { data: unknown } | { error: string };

async function listJson(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true, recursive: true });
  return entries
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.json') && entry.name !== 'schema.json',
    )
    .map((entry) => path.join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));
}

async function readJson(file: string): Promise<ReadResult> {
  try {
    return { data: JSON.parse(await fs.readFile(file, 'utf8')) as unknown };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

function lineWarnings(name: string, variation: Variation): string[] {
  const warnings: string[] = [];
  const missing = variation.moves.filter((move) => move.explanation === '').length;
  if (missing > 0) {
    warnings.push(
      `${name}: "${variation.name}" has ${String(missing)} move(s) without an explanation`,
    );
  }
  if (variation.moves.length < MIN_PLIES) {
    warnings.push(
      `${name}: "${variation.name}" is very short (${String(variation.moves.length)} plies)`,
    );
  }
  return warnings;
}

function openingWarnings(name: string, file: string, opening: Opening): string[] {
  const warnings: string[] = [];
  if (path.basename(file, '.json') !== opening.id) {
    warnings.push(`${name}: file name should match id "${opening.id}"`);
  }
  if (opening.sources.length === 0) {
    warnings.push(`${name}: no "sources" listed`);
  }
  return [...warnings, ...opening.variations.flatMap((variation) => lineWarnings(name, variation))];
}

const explicit = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const files =
  explicit.length > 0 ? explicit.map((file) => path.resolve(file)) : await listJson(OPENINGS);
const contents = await Promise.all(files.map(async (file) => await readJson(file)));
const problems: string[] = [];
const allWarnings: string[] = [];
const ids = new Map<string, string>();
let lineCount = 0;

/** Validates one file and records its problems, warnings and id. */
function checkFile(file: string, content: ReadResult | undefined): void {
  const name = path.relative(ROOT, file);
  if (content === undefined || 'error' in content) {
    problems.push(`${name}: invalid JSON – ${content?.error ?? 'unreadable'}`);
    return;
  }
  const { opening, errors } = normalizeOpening(content.data, name);
  problems.push(...errors);
  if (opening === null) {
    return;
  }
  const previous = ids.get(opening.id);
  if (previous !== undefined) {
    problems.push(`${name}: opening id "${opening.id}" already used by ${previous}`);
  }
  ids.set(opening.id, name);
  allWarnings.push(...openingWarnings(name, file, opening));
  lineCount += opening.variations.length;
}

for (const [index, file] of files.entries()) {
  checkFile(file, contents[index]);
}

for (const warning of allWarnings) {
  console.warn(`warn  ${warning}`);
}
for (const problem of problems) {
  console.error(`ERROR ${problem}`);
}
const summary = [
  `${String(files.length)} file(s)`,
  `${String(ids.size)} opening(s)`,
  `${String(lineCount)} line(s)`,
  `${String(problems.length)} error(s)`,
  `${String(allWarnings.length)} warning(s).`,
];
console.log(`\n${summary.join(', ')}`);
process.exitCode = problems.length > 0 ? 1 : 0;
