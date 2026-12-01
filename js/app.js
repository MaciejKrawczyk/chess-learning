import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { loadBundledOpenings, loadOpeningsFromFiles, stripSan } from './openings.js';

const $ = (id) => document.getElementById(id);
const RANDOM = '__random__';

const state = {
  openings: [],
  opening: null,
  variation: null,
  side: 'white',            // the side the user is training (board orientation)
  chess: new Chess(),
  ply: 0,                   // number of moves of the line already played
  mistakes: 0,
  wrongAtPly: 0,
  hintLevel: 0,
  finished: false,
};

const settings = loadSettings();

const board = new Board($('board'), {
  getLegalMoves: (square) => (state.finished || !state.variation ? [] : state.chess.moves({ square, verbose: true })),
  onMove: (from, to) => handleUserMove(from, to),
});

// ---------------------------------------------------------------- setup UI
function fillOpeningSelect() {
  const sel = $('opening-select');
  sel.innerHTML = '';
  sel.append(new Option('🎲 Random opening', RANDOM));
  for (const o of state.openings) sel.append(new Option(`${o.eco ? `${o.eco} · ` : ''}${o.name}`, o.id));
  sel.value = state.openings.some((o) => o.id === settings.opening) ? settings.opening : RANDOM;
  fillVariationSelect();
}

function fillVariationSelect() {
  const sel = $('variation-select');
  const opening = state.openings.find((o) => o.id === $('opening-select').value);
  sel.innerHTML = '';
  sel.append(new Option('🎲 Random variation', RANDOM));
  if (opening) for (const v of opening.variations) sel.append(new Option(v.name, v.id));
  sel.disabled = !opening;
  sel.value = opening && opening.variations.some((v) => v.id === settings.variation) ? settings.variation : RANDOM;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function startFromSelection({ allRandom = false } = {}) {
  if (!state.openings.length) return;
  const oVal = allRandom ? RANDOM : $('opening-select').value;
  const opening = oVal === RANDOM ? pick(state.openings) : state.openings.find((o) => o.id === oVal);
  const vVal = allRandom || oVal === RANDOM ? RANDOM : $('variation-select').value;
  const variation = vVal === RANDOM ? pick(opening.variations) : opening.variations.find((v) => v.id === vVal);
  const sVal = allRandom ? RANDOM : $('side-select').value;
  const side = sVal === RANDOM ? pick(['white', 'black']) : sVal === 'auto' ? (opening.side || 'white') : sVal;
  startLine(opening, variation, side);
}

function startLine(opening, variation, side) {
  Object.assign(state, {
    opening, variation, side,
    chess: new Chess(), ply: 0, mistakes: 0, wrongAtPly: 0, hintLevel: 0, finished: false,
  });
  board.setOrientation(side);
  board.setPosition(state.chess.board(), { animate: false });
  board.setLastMove(null);
  board.setCheck(null);
  board.setHint([]);
  board.clearArrows();

  $('line-title').textContent = opening.name;
  $('line-subtitle').textContent = `${variation.eco ? `${variation.eco} · ` : ''}${variation.name}`;
  $('line-description').textContent = variation.description || opening.description || '';
  $('side-badge').textContent = side === 'white' ? 'Training: White' : 'Training: Black';
  $('side-badge').className = `badge ${side}`;
  renderSources();
  $('explanation').innerHTML = '<p class="muted">Play the first move of the line. You move the pieces for <b>both</b> sides.</p>';
  $('feedback').className = 'feedback';
  $('feedback').textContent = '';
  $('finish-actions').hidden = true;
  updateTurn();
  maybeAutoPlay();
}

function renderSources() {
  const list = $('sources');
  list.innerHTML = '';
  for (const s of state.opening.sources) {
    const li = document.createElement('li');
    if (s.url && /^https?:\/\//i.test(s.url)) { // never render javascript: or data: links from JSON files
      const a = document.createElement('a');
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = s.title || s.url;
      li.append(a);
    } else li.textContent = s.title || '';
    list.append(li);
  }
  $('sources-wrap').hidden = !state.opening.sources.length;
}

// ---------------------------------------------------------------- game flow
const expected = () => state.variation?.moves[state.ply];
const sideToMove = () => (state.chess.turn() === 'w' ? 'white' : 'black');

function handleUserMove(from, to) {
  const exp = expected();
  if (!exp || state.finished) return;
  const piece = state.chess.get(from);
  const isPromotion = piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
  const promotion = isPromotion ? (exp.from === from && exp.to === to && exp.promotion ? exp.promotion : 'q') : undefined;

  let move;
  try { move = state.chess.move({ from, to, promotion }); } catch { move = null; }
  if (!move) { board.setPosition(state.chess.board()); return; }

  if (stripSan(move.san) === stripSan(exp.san)) {
    acceptMove(move, exp, true);
    return;
  }

  // Wrong move: take it back and explain.
  state.chess.undo();
  board.setPosition(state.chess.board());
  board.flashWrong([from, to]);
  state.mistakes++;
  state.wrongAtPly++;
  const other = findOtherVariation(move.san);
  const fb = $('feedback');
  fb.className = 'feedback wrong';
  fb.innerHTML = `<b>✗ ${escapeHtml(move.san)}</b> is not the move in <i>${escapeHtml(state.variation.name)}</i>. Try again.`
    + (other ? `<br><span class="muted">That move belongs to another line: <b>${escapeHtml(other)}</b>.</span>` : '')
    + (state.wrongAtPly >= 2 ? '<br><span class="muted">Stuck? Press <b>Hint</b>.</span>' : '');
  updateStats();
}

function acceptMove(move, exp, byUser) {
  state.ply++;
  state.wrongAtPly = 0;
  state.hintLevel = 0;
  board.setPosition(state.chess.board());
  board.setLastMove(move);
  board.setHint([]);
  board.clearArrows();
  board.setCheck(state.chess.inCheck() ? kingSquare(state.chess.turn()) : null);

  const fb = $('feedback');
  fb.className = 'feedback good';
  fb.innerHTML = byUser ? `<b>✓ ${escapeHtml(move.san)}</b> — correct!` : `Opponent played <b>${escapeHtml(move.san)}</b>.`;
  showExplanation(state.ply - 1);

  if (state.ply >= state.variation.moves.length) { finishLine(); return; }
  updateTurn();
  maybeAutoPlay();
}

function maybeAutoPlay() {
  if (state.finished || !settings.autoOpponent || sideToMove() === state.side) return;
  const exp = expected();
  if (!exp) return;
  board.setInteractive(false);
  setTimeout(() => {
    if (expected() !== exp) return; // line restarted meanwhile
    const move = state.chess.move({ from: exp.from, to: exp.to, promotion: exp.promotion });
    board.setInteractive(true);
    acceptMove(move, exp, false);
  }, 450);
}

function finishLine() {
  state.finished = true;
  board.setInteractive(true);
  const fb = $('feedback');
  fb.className = 'feedback done';
  fb.innerHTML = `🏁 <b>Line complete!</b> ${state.mistakes === 0 ? 'Perfect — no mistakes.' : `${state.mistakes} mistake${state.mistakes > 1 ? 's' : ''}.`}`;
  $('finish-actions').hidden = false;
  $('turn-indicator').textContent = 'Finished';
  $('turn-indicator').className = 'turn-indicator';
  updateStats();
  renderMoveList();
  board.setHint([]);
  board.clearArrows();
}

function updateTurn() {
  const color = sideToMove();
  const yours = color === state.side;
  $('turn-indicator').textContent = `${color === 'white' ? 'White' : 'Black'} to move${yours ? ' (your side)' : ' (opponent — you play it too)'}`;
  $('turn-indicator').className = `turn-indicator ${color}`;
  updateStats();
  renderMoveList();
  if (settings.mode === 'learn') showLearnPreview();
}

function showLearnPreview() {
  const exp = expected();
  if (!exp) return;
  board.clearArrows();
  board.showArrow(exp.from, exp.to, 'learn');
  const n = state.ply;
  $('next-preview').hidden = false;
  $('next-preview').innerHTML = `<div class="label">Next move</div><b>${moveNumber(n)} ${escapeHtml(exp.san)}</b>`
    + (exp.explanation ? `<p>${escapeHtml(exp.explanation)}</p>` : '');
}

function showExplanation(index) {
  const m = state.variation.moves[index];
  $('next-preview').hidden = true;
  $('explanation').innerHTML = `<div class="label">${moveNumber(index)} ${escapeHtml(m.san)}</div>`
    + `<p>${m.explanation ? escapeHtml(m.explanation) : '<span class="muted">No explanation for this move.</span>'}</p>`;
}

function updateStats() {
  const total = state.variation ? state.variation.moves.length : 0;
  $('progress-text').textContent = `${state.ply} / ${total} moves`;
  $('progress-bar').style.width = total ? `${(state.ply / total) * 100}%` : '0';
  $('mistakes').textContent = `Mistakes: ${state.mistakes}`;
}

function renderMoveList() {
  const list = $('move-list');
  list.innerHTML = '';
  const moves = state.variation ? state.variation.moves.slice(0, state.ply) : [];
  for (let i = 0; i < moves.length; i += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    row.append(span('num', `${i / 2 + 1}.`), moveCell(moves, i), moveCell(moves, i + 1));
    list.append(row);
  }
  list.scrollTop = list.scrollHeight;
}

function moveCell(moves, i) {
  const m = moves[i];
  const s = span(`mv${i === state.ply - 1 ? ' current' : ''}`, m ? m.san : '');
  if (m) {
    s.title = m.explanation || '';
    s.addEventListener('click', () => showExplanation(i));
  }
  return s;
}

function hint() {
  const exp = expected();
  if (!exp || state.finished) return;
  state.hintLevel++;
  if (state.hintLevel === 1) {
    board.setHint([exp.from]);
    setFeedback('hint', 'Hint: move the highlighted piece.');
  } else {
    board.setHint([exp.from, exp.to]);
    board.clearArrows();
    board.showArrow(exp.from, exp.to);
    setFeedback('hint', `The move is <b>${escapeHtml(exp.san)}</b>.${exp.explanation ? ` ${escapeHtml(exp.explanation)}` : ''}`);
  }
}

function undo() {
  if (!state.variation || state.ply === 0) return;
  const steps = settings.autoOpponent && state.ply >= 2 && sideToMove() === state.side && !state.finished ? 2 : 1;
  for (let i = 0; i < steps && state.ply > 0; i++) { state.chess.undo(); state.ply--; }
  state.finished = false;
  state.hintLevel = 0;
  $('finish-actions').hidden = true;
  const hist = state.chess.history({ verbose: true });
  board.setPosition(state.chess.board());
  board.setLastMove(hist[hist.length - 1] || null);
  board.setCheck(state.chess.inCheck() ? kingSquare(state.chess.turn()) : null);
  board.setHint([]);
  board.clearArrows();
  setFeedback('', '');
  updateTurn();
  maybeAutoPlay();
}

function setFeedback(cls, html) {
  $('feedback').className = `feedback ${cls}`;
  $('feedback').innerHTML = html;
}

// Does another loaded variation continue from the same moves with this move?
function findOtherVariation(san) {
  const played = state.variation.moves.slice(0, state.ply).map((m) => stripSan(m.san));
  for (const o of [state.opening, ...state.openings.filter((x) => x !== state.opening)]) {
    for (const v of o.variations) {
      if (v === state.variation || v.moves.length <= played.length) continue;
      if (played.every((s, i) => stripSan(v.moves[i].san) === s) && stripSan(v.moves[played.length].san) === stripSan(san)) {
        return o === state.opening ? v.name : o.name;
      }
    }
  }
  return null;
}

function kingSquare(color) {
  for (const row of state.chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === color) return p.square;
  return null;
}

const moveNumber = (i) => `${Math.floor(i / 2) + 1}.${i % 2 ? '..' : ''}`;
function span(cls, text) { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------------------------------------------------------------- settings
function loadSettings() {
  const defaults = { opening: RANDOM, variation: RANDOM, side: RANDOM, autoOpponent: false, mode: 'practice' };
  try { return { ...defaults, ...JSON.parse(localStorage.getItem('opening-trainer') || '{}') }; } catch { return defaults; }
}
function saveSettings() {
  try { localStorage.setItem('opening-trainer', JSON.stringify(settings)); } catch { /* storage unavailable */ }
}

// ---------------------------------------------------------------- wiring
function showLoadErrors(errors) {
  const box = $('load-errors');
  box.hidden = !errors.length;
  box.innerHTML = errors.length ? `<b>${errors.length} problem(s) in opening files:</b><ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : '';
  if (errors.length) console.warn('Opening file problems:\n' + errors.join('\n'));
}

function applyLoaded({ openings, errors }) {
  showLoadErrors(errors);
  state.openings = openings;
  $('opening-count').textContent = `${openings.length} openings · ${openings.reduce((n, o) => n + o.variations.length, 0)} lines`;
  fillOpeningSelect();
  if (openings.length) startFromSelection();
}

$('opening-select').addEventListener('change', () => { settings.opening = $('opening-select').value; settings.variation = RANDOM; saveSettings(); fillVariationSelect(); startFromSelection(); });
$('variation-select').addEventListener('change', () => { settings.variation = $('variation-select').value; saveSettings(); startFromSelection(); });
$('side-select').addEventListener('change', () => { settings.side = $('side-select').value; saveSettings(); startFromSelection(); });
$('mode-select').addEventListener('change', () => {
  settings.mode = $('mode-select').value; saveSettings();
  board.clearArrows(); $('next-preview').hidden = true;
  if (!state.finished && state.variation) updateTurn();
});
$('auto-opponent').addEventListener('change', () => { settings.autoOpponent = $('auto-opponent').checked; saveSettings(); maybeAutoPlay(); });
$('btn-start').addEventListener('click', () => startFromSelection());
$('btn-random').addEventListener('click', () => startFromSelection({ allRandom: true }));
$('btn-next').addEventListener('click', () => startFromSelection({ allRandom: true }));
$('btn-retry').addEventListener('click', () => startLine(state.opening, state.variation, state.side));
$('btn-restart').addEventListener('click', () => state.variation && startLine(state.opening, state.variation, state.side));
$('btn-hint').addEventListener('click', hint);
$('btn-undo').addEventListener('click', undo);
$('btn-flip').addEventListener('click', () => board.setOrientation(board.orientation === 'white' ? 'black' : 'white'));
$('folder-input').addEventListener('change', async (e) => {
  if (!e.target.files.length) return;
  applyLoaded(await loadOpeningsFromFiles(e.target.files));
  e.target.value = '';
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input')) return;
  if (e.key === 'ArrowLeft') undo();
  else if (e.key === 'h') hint();
  else if (e.key === 'f') $('btn-flip').click();
});

$('side-select').value = settings.side;
$('mode-select').value = settings.mode;
$('auto-opponent').checked = settings.autoOpponent;

loadBundledOpenings()
  .then(applyLoaded)
  .catch((e) => showLoadErrors([`${e.message}. Serve the folder over HTTP (e.g. "node server.js") or use "Load folder".`]));
