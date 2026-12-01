// Loading + validating opening JSON files.
// Works in the browser and in Node (used by scripts/validate.mjs).
import { Chess } from '../vendor/chess.js';

export const stripSan = (san) => String(san).replace(/[+#!?]+$/g, '').trim();

/**
 * Normalize and validate one opening file.
 * Returns { opening, errors } where opening has only valid variations.
 */
export function normalizeOpening(raw, source = 'unknown') {
  const errors = [];
  const err = (msg) => errors.push(`${source}: ${msg}`);

  if (!raw || typeof raw !== 'object') { err('file is not a JSON object'); return { opening: null, errors }; }
  for (const key of ['id', 'name']) if (typeof raw[key] !== 'string' || !raw[key]) err(`missing string field "${key}"`);
  if (!Array.isArray(raw.variations) || raw.variations.length === 0) err('"variations" must be a non-empty array');
  if (errors.length) return { opening: null, errors };

  const opening = {
    id: raw.id,
    name: raw.name,
    eco: raw.eco || '',
    side: raw.side === 'black' ? 'black' : raw.side === 'white' ? 'white' : null,
    description: raw.description || '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    sources: Array.isArray(raw.sources) ? raw.sources : [],
    source,
    variations: [],
  };

  const seenIds = new Set();
  raw.variations.forEach((v, vi) => {
    const label = `variation[${vi}]${v && v.name ? ` "${v.name}"` : ''}`;
    if (!v || typeof v !== 'object') { err(`${label} is not an object`); return; }
    if (typeof v.id !== 'string' || !v.id) { err(`${label} missing "id"`); return; }
    if (seenIds.has(v.id)) { err(`${label} duplicate id "${v.id}"`); return; }
    seenIds.add(v.id);
    if (typeof v.name !== 'string' || !v.name) { err(`${label} missing "name"`); return; }
    if (!Array.isArray(v.moves) || v.moves.length === 0) { err(`${label} "moves" must be a non-empty array`); return; }

    const chess = new Chess();
    const moves = [];
    let ok = true;
    v.moves.forEach((m, mi) => {
      if (!ok) return;
      const san = typeof m === 'string' ? m : m && m.san;
      const explanation = typeof m === 'object' && m ? (m.explanation || '') : '';
      const ply = mi + 1;
      const moveNo = `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '...'}`;
      if (typeof san !== 'string' || !san) { err(`${label} move #${ply} has no "san"`); ok = false; return; }
      let played;
      try { played = chess.move(stripSan(san)); } catch { played = null; }
      if (!played) { err(`${label} illegal move ${moveNo}${san} (position: ${chess.fen()})`); ok = false; return; }
      if (stripSan(played.san) !== stripSan(san)) {
        err(`${label} move ${moveNo}${san} should be written "${played.san}" (canonical SAN)`);
      }
      moves.push({ san: played.san, from: played.from, to: played.to, promotion: played.promotion, explanation });
    });
    if (!ok) return;
    opening.variations.push({
      id: v.id,
      name: v.name,
      eco: v.eco || opening.eco,
      description: v.description || '',
      moves,
    });
  });

  return { opening: opening.variations.length ? opening : null, errors };
}

/** Load all openings the app can find: Node server API first, then openings/index.json. */
export async function loadBundledOpenings() {
  let files = null;
  try {
    const r = await fetch('api/openings', { cache: 'no-store' });
    if (r.ok) files = (await r.json()).files;
  } catch { /* static hosting: fall through */ }
  if (!files) {
    const r = await fetch('openings/index.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('Could not load openings/index.json');
    files = (await r.json()).files;
  }
  const results = await Promise.all(files.map(async (f) => {
    try {
      const r = await fetch(`openings/${f}`, { cache: 'no-store' });
      if (!r.ok) return { opening: null, errors: [`${f}: HTTP ${r.status}`] };
      return normalizeOpening(await r.json(), f);
    } catch (e) {
      return { opening: null, errors: [`${f}: ${e.message}`] };
    }
  }));
  return collect(results);
}

/** Load openings from a user-picked folder / file list (<input type=file webkitdirectory>). */
export async function loadOpeningsFromFiles(fileList) {
  const files = [...fileList].filter((f) => f.name.endsWith('.json') && f.name !== 'index.json' && f.name !== 'schema.json');
  const results = await Promise.all(files.map(async (f) => {
    try { return normalizeOpening(JSON.parse(await f.text()), f.webkitRelativePath || f.name); }
    catch (e) { return { opening: null, errors: [`${f.name}: ${e.message}`] }; }
  }));
  return collect(results);
}

function collect(results) {
  const openings = results.map((r) => r.opening).filter(Boolean);
  openings.sort((a, b) => a.name.localeCompare(b.name));
  return { openings, errors: results.flatMap((r) => r.errors) };
}
