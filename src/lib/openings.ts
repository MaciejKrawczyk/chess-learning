// Loading + validating opening JSON files.
// Works in the browser and in Node (used by scripts/validate.ts and the tests),
// so it must not import Vue, Vite-only features or the `@/` alias.
import { Chess, type Move as ChessMove } from 'chess.js';
import type {
  LineMove,
  LoadResult,
  Opening,
  OpeningFile,
  Side,
  Source,
  Variation,
} from '../types.ts';

type Report = (message: string) => void;
/** Keys read from opening JSON. A closed key set (not an index signature) keeps property access type-safe. */
type JsonKey =
  | 'id'
  | 'name'
  | 'eco'
  | 'side'
  | 'description'
  | 'tags'
  | 'sources'
  | 'variations'
  | 'moves'
  | 'san'
  | 'explanation'
  | 'title'
  | 'url'
  | 'default';
type JsonObject = Partial<Record<JsonKey, unknown>>;

/** Removes check, mate and annotation symbols: "Bb4+" -> "Bb4". */
export function stripSan(san: string): string {
  return san.replaceAll(/[+#!?]+$/g, '').trim();
}

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;
const stringOr = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

/** "1." for ply 1, "1..." for ply 2, "2." for ply 3, ... */
function moveLabel(ply: number): string {
  const suffix = ply % 2 === 1 ? '.' : '...';
  return `${String(Math.ceil(ply / 2))}${suffix}`;
}

function normalizeSide(side: unknown): Side | null {
  if (side === 'white' || side === 'black') {
    return side;
  }
  return null;
}

function normalizeSources(sources: unknown): Source[] {
  if (!Array.isArray(sources)) {
    return [];
  }
  return sources
    .filter((source): source is JsonObject => isObject(source))
    .map((source) => {
      const result: Source = {};
      if (typeof source.title === 'string') {
        result.title = source.title;
      }
      if (typeof source.url === 'string') {
        result.url = source.url;
      }
      return result;
    });
}

function readMove(move: unknown): { san: unknown; explanation: string } {
  if (typeof move === 'string') {
    return { san: move, explanation: '' };
  }
  if (isObject(move)) {
    return { san: move.san, explanation: stringOr(move.explanation, '') };
  }
  return { san: undefined, explanation: '' };
}

function tryMove(chess: Chess, san: string): ChessMove | null {
  try {
    return chess.move(stripSan(san));
  } catch {
    return null;
  }
}

/** Replays a list of moves; returns the normalized moves, or null if the line is broken. */
function replayMoves(rawMoves: unknown[], label: string, report: Report): LineMove[] | null {
  const chess = new Chess();
  const moves: LineMove[] = [];
  for (const [index, rawMove] of rawMoves.entries()) {
    const ply = index + 1;
    const { san, explanation } = readMove(rawMove);
    if (!isNonEmptyString(san)) {
      report(`${label} move #${String(ply)} has no "san"`);
      return null;
    }
    const played = tryMove(chess, san);
    if (played === null) {
      report(`${label} illegal move ${moveLabel(ply)}${san} (position: ${chess.fen()})`);
      return null;
    }
    if (stripSan(played.san) !== stripSan(san)) {
      report(
        `${label} move ${moveLabel(ply)}${san} should be written "${played.san}" (canonical SAN)`,
      );
    }
    moves.push({
      san: played.san,
      from: played.from,
      to: played.to,
      promotion:
        played.promotion === undefined ? undefined : (played.promotion as LineMove['promotion']),
      explanation,
    });
  }
  return moves;
}

/** Checks the fields of one variation; returns an error message or null. */
function variationProblem(variation: unknown, label: string, seenIds: Set<string>): string | null {
  if (!isObject(variation)) {
    return `${label} is not an object`;
  }
  if (!isNonEmptyString(variation.id)) {
    return `${label} missing "id"`;
  }
  if (seenIds.has(variation.id)) {
    return `${label} duplicate id "${variation.id}"`;
  }
  if (!isNonEmptyString(variation.name)) {
    return `${label} missing "name"`;
  }
  if (!Array.isArray(variation.moves) || variation.moves.length === 0) {
    return `${label} "moves" must be a non-empty array`;
  }
  return null;
}

/** Checks the top-level fields of an opening file; returns a list of error messages. */
function headerProblems(raw: unknown): string[] {
  if (!isObject(raw)) {
    return ['file is not a JSON object'];
  }
  const problems = (['id', 'name'] as const)
    .filter((key) => !isNonEmptyString(raw[key]))
    .map((key) => `missing string field "${key}"`);
  if (!Array.isArray(raw.variations) || raw.variations.length === 0) {
    problems.push('"variations" must be a non-empty array');
  }
  return problems;
}

function normalizeVariation(
  raw: unknown,
  index: number,
  context: { seenIds: Set<string>; eco: string; report: Report },
): Variation | null {
  const name = isObject(raw) && typeof raw.name === 'string' ? ` "${raw.name}"` : '';
  const label = `variation[${String(index)}]${name}`;
  const problem = variationProblem(raw, label, context.seenIds);
  if (problem !== null || !isObject(raw)) {
    context.report(problem ?? `${label} is invalid`);
    return null;
  }
  const id = String(raw.id);
  context.seenIds.add(id);
  const moves = replayMoves(raw.moves as unknown[], label, context.report);
  if (moves === null) {
    return null;
  }
  return {
    id,
    name: String(raw.name),
    eco: stringOr(raw.eco, context.eco),
    description: stringOr(raw.description, ''),
    moves,
  };
}

/**
 * Normalize and validate one opening file.
 * Returns { opening, errors } where opening has only valid variations (or is null).
 * @internal Exported for the validator script and the tests; the app uses the loaders below.
 */
export function normalizeOpening(
  raw: unknown,
  source = 'unknown',
): { opening: Opening | null; errors: string[] } {
  const errors: string[] = [];
  const report: Report = (message) => {
    errors.push(`${source}: ${message}`);
  };

  for (const problem of headerProblems(raw)) {
    report(problem);
  }
  if (errors.length > 0 || !isObject(raw)) {
    return { opening: null, errors };
  }

  const eco = stringOr(raw.eco, '');
  const context = { seenIds: new Set<string>(), eco, report };
  const variations = (raw.variations as unknown[])
    .map((variation, index) => normalizeVariation(variation, index, context))
    .filter((variation): variation is Variation => variation !== null);

  if (variations.length === 0) {
    return { opening: null, errors };
  }
  const opening: Opening = {
    id: String(raw.id),
    name: String(raw.name),
    eco,
    side: normalizeSide(raw.side),
    description: stringOr(raw.description, ''),
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((tag): tag is string => typeof tag === 'string')
      : [],
    sources: normalizeSources(raw.sources),
    source,
    variations,
  };
  return { opening, errors };
}

function collect(results: { opening: Opening | null; errors: string[] }[]): LoadResult {
  const openings = results
    .map((result) => result.opening)
    .filter((opening): opening is Opening => opening !== null)
    .toSorted((a, b) => a.name.localeCompare(b.name));
  return { openings, errors: results.flatMap((result) => result.errors) };
}

/**
 * Load openings from already-parsed JSON modules, keyed by path.
 * In the app this is the result of Vite's import.meta.glob('/openings/**\/*.json').
 */
export function loadOpeningsFromModules(modules: Record<string, unknown>): LoadResult {
  const results = Object.entries(modules)
    .filter(([path]) => !path.endsWith('/schema.json'))
    .map(([path, jsonModule]) => {
      const data =
        isObject(jsonModule) && 'default' in jsonModule ? jsonModule.default : jsonModule;
      return normalizeOpening(data, path.replace(/^.*\/openings\//, ''));
    });
  return collect(results);
}

async function loadFile(file: OpeningFile): Promise<{ opening: Opening | null; errors: string[] }> {
  try {
    const name =
      file.webkitRelativePath !== undefined && file.webkitRelativePath !== ''
        ? file.webkitRelativePath
        : file.name;
    return normalizeOpening(JSON.parse(await file.text()), name);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { opening: null, errors: [`${file.name}: ${message}`] };
  }
}

/** Load openings from a user-picked folder / file list (<input type=file webkitdirectory>). */
export async function loadOpeningsFromFiles(fileList: Iterable<OpeningFile>): Promise<LoadResult> {
  const files = [...fileList].filter(
    (file) => file.name.endsWith('.json') && file.name !== 'schema.json',
  );
  const results = await Promise.all(files.map(async (file) => await loadFile(file)));
  return collect(results);
}
