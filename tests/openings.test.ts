// Unit tests for the opening loader. Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  loadOpeningsFromFiles,
  loadOpeningsFromModules,
  normalizeOpening,
  stripSan,
} from '../src/lib/openings.ts';
import { isSafeUrl, moveNumber } from '../src/lib/format.ts';
import type { OpeningFile } from '../src/types.ts';

const opening = (moves: unknown[]): Record<string, unknown> => ({
  id: 'test',
  name: 'Test',
  variations: [{ id: 'v', name: 'V', moves }],
});

await test('stripSan removes check, mate and annotation symbols', () => {
  assert.equal(stripSan('Bb4+'), 'Bb4');
  assert.equal(stripSan('Qxf7#'), 'Qxf7');
  assert.equal(stripSan('e4!?'), 'e4');
});

await test('accepts a valid line and fills in from/to squares', () => {
  const { opening: result, errors } = normalizeOpening(
    opening([{ san: 'e4', explanation: 'x' }, 'e5', 'Nf3']),
  );
  assert.deepEqual(errors, []);
  const moves = result?.variations[0]?.moves ?? [];
  assert.deepEqual(
    moves.map((move) => [move.from, move.to, move.explanation]),
    [
      ['e2', 'e4', 'x'],
      ['e7', 'e5', ''],
      ['g1', 'f3', ''],
    ],
  );
});

await test('rejects an illegal move and drops the variation', () => {
  const { opening: result, errors } = normalizeOpening(opening(['e4', 'e4']));
  assert.equal(result, null);
  assert.match(errors[0] ?? '', /illegal move 1\.\.\.e4/);
});

await test('reports non-canonical SAN but keeps the line', () => {
  const { opening: result, errors } = normalizeOpening(opening(['e4', 'e5', 'Ng1f3']));
  assert.notEqual(result, null);
  assert.match(errors[0] ?? '', /should be written "Nf3"/);
});

await test('requires id, name and variations', () => {
  assert.equal(normalizeOpening({}).opening, null);
  assert.equal(normalizeOpening(null).opening, null);
  assert.equal(normalizeOpening({ id: 'a', name: 'A', variations: [] }).opening, null);
});

await test('rejects duplicate variation ids', () => {
  const raw = {
    id: 't',
    name: 'T',
    variations: [
      { id: 'a', name: 'A', moves: ['e4'] },
      { id: 'a', name: 'B', moves: ['d4'] },
    ],
  };
  const { opening: result, errors } = normalizeOpening(raw);
  assert.equal(result?.variations.length, 1);
  assert.match(errors[0] ?? '', /duplicate id/);
});

await test('drops sources with a non-string url', () => {
  const { opening: result } = normalizeOpening({
    ...opening(['e4']),
    sources: [{ title: 'A', url: 5 }, 'junk'],
  });
  assert.deepEqual(result?.sources, [{ title: 'A' }]);
});

await test('loadOpeningsFromModules skips schema.json and strips the folder from names', () => {
  const { openings, errors } = loadOpeningsFromModules({
    '/openings/schema.json': { default: {} },
    '/openings/e4/a.json': { default: opening(['e4']) },
  });
  assert.deepEqual(errors, []);
  assert.equal(openings.length, 1);
  assert.equal(openings[0]?.source, 'e4/a.json');
});

await test('loadOpeningsFromFiles reports invalid JSON', async () => {
  const file = (name: string, text: string): OpeningFile => ({
    name,
    text: async () => await Promise.resolve(text),
  });
  const { openings, errors } = await loadOpeningsFromFiles([
    file('good.json', JSON.stringify(opening(['e4']))),
    file('bad.json', '{ nope'),
    file('notes.txt', 'ignored'),
  ]);
  assert.equal(openings.length, 1);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? '', /^bad\.json: /);
});

await test('isSafeUrl only allows http(s) links', () => {
  assert.ok(isSafeUrl('https://lichess.org'));
  assert.ok(!isSafeUrl(['javascript', 'alert(1)'].join(':')));
  assert.ok(!isSafeUrl('data:text/html,x'));
  assert.ok(!isSafeUrl(undefined));
});

await test('moveNumber', () => {
  assert.equal(moveNumber(0), '1.');
  assert.equal(moveNumber(1), '1...');
  assert.equal(moveNumber(4), '3.');
});
