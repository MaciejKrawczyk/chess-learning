import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOpening, stripSan } from '../js/openings.js';

const base = (moves, extra = {}) => ({
  id: 'test', name: 'Test', variations: [{ id: 'v', name: 'V', moves }], ...extra,
});

test('stripSan removes check, mate and annotation symbols', () => {
  assert.equal(stripSan('Bb4+'), 'Bb4');
  assert.equal(stripSan('Qxf7#'), 'Qxf7');
  assert.equal(stripSan('e4!?'), 'e4');
});

test('accepts a valid line and fills in from/to squares', () => {
  const { opening, errors } = normalizeOpening(base([{ san: 'e4', explanation: 'x' }, 'e5', 'Nf3']));
  assert.deepEqual(errors, []);
  const [e4, e5, nf3] = opening.variations[0].moves;
  assert.deepEqual([e4.from, e4.to, e4.explanation], ['e2', 'e4', 'x']);
  assert.equal(e5.explanation, '');
  assert.equal(nf3.to, 'f3');
});

test('rejects an illegal move and drops the variation', () => {
  const { opening, errors } = normalizeOpening(base(['e4', 'e4']));
  assert.equal(opening, null);
  assert.match(errors[0], /illegal move 1\.\.\.e4/);
});

test('reports non-canonical SAN but keeps the line', () => {
  const { opening, errors } = normalizeOpening(base(['e4', 'e5', 'Ng1f3']));
  assert.ok(opening);
  assert.match(errors[0], /should be written "Nf3"/);
});

test('requires id, name and variations', () => {
  assert.equal(normalizeOpening({}).opening, null);
  assert.equal(normalizeOpening({ id: 'a', name: 'A', variations: [] }).opening, null);
});

test('rejects duplicate variation ids', () => {
  const raw = { id: 't', name: 'T', variations: [{ id: 'a', name: 'A', moves: ['e4'] }, { id: 'a', name: 'B', moves: ['d4'] }] };
  const { opening, errors } = normalizeOpening(raw);
  assert.equal(opening.variations.length, 1);
  assert.match(errors[0], /duplicate id/);
});
