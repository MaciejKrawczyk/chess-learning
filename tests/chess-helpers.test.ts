// Unit tests for the chess.js helpers. Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { autoPromotion, legalMovesFrom, positionOf } from '../src/lib/chess-helpers.ts';

const PROMOTION_FEN = '8/P7/8/8/8/8/8/k6K w - - 0 1';

await test('legalMovesFrom lists each target square once', () => {
  const chess = new Chess(PROMOTION_FEN);
  assert.deepEqual(legalMovesFrom(chess, 'a7'), [{ from: 'a7', to: 'a8' }]);
  assert.deepEqual(legalMovesFrom(new Chess(), 'e1'), []);
  assert.equal(legalMovesFrom(new Chess(), 'g1').length, 2);
});

await test('autoPromotion promotes pawns on the last rank to a queen', () => {
  const chess = new Chess(PROMOTION_FEN);
  assert.equal(autoPromotion(chess, { from: 'a7', to: 'a8' }), 'q');
  assert.equal(autoPromotion(new Chess(), { from: 'e2', to: 'e4' }), undefined);
});

await test('positionOf keeps the FEN so play can continue', () => {
  const chess = new Chess();
  chess.move('e4');
  const position = positionOf(chess, { from: 'e2', to: 'e4' });
  assert.equal(new Chess(position.fen).turn(), 'b');
  assert.deepEqual(position.lastMove, { from: 'e2', to: 'e4' });
  assert.equal(position.checkSquare, null);
});
