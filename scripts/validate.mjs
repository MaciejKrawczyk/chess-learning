#!/usr/bin/env node
// Validates every opening JSON file with real chess rules and rebuilds
// openings/index.json (used when the app is hosted as plain static files).
//
//   node scripts/validate.mjs            # validate + write index.json
//   node scripts/validate.mjs --check    # validate only (CI); exit 1 on problems
//   node scripts/validate.mjs path/to/file.json [...]   # validate specific files
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeOpening } from '../js/openings.js';
import { listOpeningFiles } from '../server.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OPENINGS = path.join(ROOT, 'openings');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const explicit = args.filter((a) => !a.startsWith('--'));

const files = explicit.length ? explicit.map((f) => path.resolve(f)) : (await listOpeningFiles(OPENINGS)).map((f) => path.join(OPENINGS, f));
const problems = [];
const warnings = [];
const ids = new Map();
let lines = 0;

for (const file of files) {
  const name = path.relative(ROOT, file);
  let raw;
  try { raw = JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (e) { problems.push(`${name}: invalid JSON – ${e.message}`); continue; }
  const { opening, errors } = normalizeOpening(raw, name);
  problems.push(...errors);
  if (!opening) continue;
  if (ids.has(opening.id)) problems.push(`${name}: opening id "${opening.id}" already used by ${ids.get(opening.id)}`);
  ids.set(opening.id, name);
  if (!opening.sources.length) warnings.push(`${name}: no "sources" listed`);
  for (const v of opening.variations) {
    lines++;
    const missing = v.moves.filter((m) => !m.explanation).length;
    if (missing) warnings.push(`${name}: "${v.name}" has ${missing} move(s) without an explanation`);
    if (v.moves.length < 4) warnings.push(`${name}: "${v.name}" is very short (${v.moves.length} plies)`);
  }
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const p of problems) console.error(`ERROR ${p}`);
console.log(`\n${files.length} file(s), ${ids.size} opening(s), ${lines} line(s), ${problems.length} error(s), ${warnings.length} warning(s).`);

if (!checkOnly && !explicit.length) {
  const index = { files: (await listOpeningFiles(OPENINGS)) };
  await fs.writeFile(path.join(OPENINGS, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log('Wrote openings/index.json');
}
process.exit(problems.length ? 1 : 0);
