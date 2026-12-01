// Interactive chess board UI (chess.com "green" look).
// Rendering + input only. Chess rules come from the caller via `getLegalMoves`.
//
// Usage:
//   const board = new Board(el, { onMove, getLegalMoves });
//   board.setPosition(chess.board());   // 8x8 array from chess.js
//   board.setOrientation('white' | 'black');

const FILES = 'abcdefgh';

export class Board {
  constructor(root, { onMove, getLegalMoves } = {}) {
    this.root = root;
    this.onMove = onMove || (() => {});
    this.getLegalMoves = getLegalMoves || (() => []);
    this.orientation = 'white';
    this.position = [];           // [{square, type, color}]
    this.pieceEls = new Map();    // element -> {square, code}
    this.selected = null;
    this.interactive = true;
    this.lastMove = null;
    this.checkSquare = null;
    this.hintSquares = [];
    this.drag = null;

    root.classList.add('board');
    root.innerHTML = '';
    this.squaresLayer = el('div', 'squares');
    this.highlightLayer = el('div', 'highlights');
    this.piecesLayer = el('div', 'pieces');
    this.arrowLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrowLayer.setAttribute('class', 'arrows');
    this.arrowLayer.setAttribute('viewBox', '0 0 100 100');
    this.hintsLayer = el('div', 'move-hints');
    root.append(this.squaresLayer, this.highlightLayer, this.hintsLayer, this.piecesLayer, this.arrowLayer);
    this.drawSquares();

    root.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------- geometry ----------
  squareToXY(square) {
    const f = FILES.indexOf(square[0]);
    const r = Number(square[1]) - 1;
    return this.orientation === 'white' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
  }

  xyToSquare(x, y) {
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return this.orientation === 'white'
      ? FILES[x] + (8 - y)
      : FILES[7 - x] + (y + 1);
  }

  squareFromEvent(e) {
    const rect = this.root.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    return this.xyToSquare(x, y);
  }

  place(node, square) {
    const { x, y } = this.squareToXY(square);
    node.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }

  // ---------- drawing ----------
  drawSquares() {
    this.squaresLayer.innerHTML = '';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const sq = this.xyToSquare(x, y);
        const fileIdx = FILES.indexOf(sq[0]);
        const rank = Number(sq[1]);
        const light = (fileIdx + rank) % 2 === 1;
        const s = el('div', `square ${light ? 'light' : 'dark'}`);
        s.dataset.square = sq;
        if (x === 0) s.append(el('span', 'coord rank', String(rank)));
        if (y === 7) s.append(el('span', 'coord file', sq[0]));
        this.squaresLayer.append(s);
      }
    }
  }

  setOrientation(color) {
    if (color === this.orientation) return;
    this.orientation = color;
    this.drawSquares();
    for (const [node, info] of this.pieceEls) {
      node.classList.add('no-anim');
      this.place(node, info.square);
      requestAnimationFrame(() => node.classList.remove('no-anim'));
    }
    this.renderHighlights();
    this.clearArrows();
  }

  setInteractive(on) {
    this.interactive = on;
    if (!on) this.deselect();
  }

  // chessBoard: 8x8 array as returned by chess.js `board()`
  setPosition(chessBoard, { animate = true } = {}) {
    const next = [];
    for (const row of chessBoard) for (const p of row) if (p) next.push({ square: p.square, code: p.color + p.type.toUpperCase() });

    const unmatchedEls = new Map(this.pieceEls);
    const placements = [];
    const pending = [];

    // 1) Keep pieces that did not move.
    for (const p of next) {
      const hit = [...unmatchedEls].find(([, i]) => i.square === p.square && i.code === p.code);
      if (hit) { unmatchedEls.delete(hit[0]); placements.push([hit[0], p]); }
      else pending.push(p);
    }
    // 2) Move the nearest piece of the same kind (this animates moves, castling, undo).
    for (const p of pending) {
      let best = null; let bestD = Infinity;
      for (const [node, i] of unmatchedEls) {
        if (i.code !== p.code) continue;
        const a = this.squareToXY(i.square); const b = this.squareToXY(p.square);
        const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
        if (d < bestD) { bestD = d; best = node; }
      }
      if (best) { unmatchedEls.delete(best); placements.push([best, p]); }
      else {
        const node = el('div', `piece ${p.code}`);
        node.classList.add('no-anim');
        this.piecesLayer.append(node);
        placements.push([node, p]);
        requestAnimationFrame(() => node.classList.remove('no-anim'));
      }
    }
    // 3) Remove captured pieces.
    for (const [node] of unmatchedEls) { node.remove(); this.pieceEls.delete(node); }

    for (const [node, p] of placements) {
      if (!animate) node.classList.add('no-anim');
      this.place(node, p.square);
      this.pieceEls.set(node, { square: p.square, code: p.code });
      requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove('no-anim')));
    }
    this.position = next;
    this.deselect();
  }

  setLastMove(move) { this.lastMove = move ? { from: move.from, to: move.to } : null; this.renderHighlights(); }
  setCheck(square) { this.checkSquare = square || null; this.renderHighlights(); }
  setHint(squares) { this.hintSquares = squares || []; this.renderHighlights(); }

  flashWrong(squares) {
    for (const sq of squares) {
      const h = el('div', 'hl wrong');
      this.place(h, sq);
      this.highlightLayer.append(h);
      setTimeout(() => h.remove(), 900);
    }
  }

  renderHighlights() {
    [...this.highlightLayer.querySelectorAll('.hl:not(.wrong)')].forEach((n) => n.remove());
    const add = (sq, cls) => { const h = el('div', `hl ${cls}`); this.place(h, sq); this.highlightLayer.append(h); };
    if (this.lastMove) { add(this.lastMove.from, 'last'); add(this.lastMove.to, 'last'); }
    if (this.selected) add(this.selected, 'selected');
    if (this.checkSquare) add(this.checkSquare, 'check');
    for (const sq of this.hintSquares) add(sq, 'hint');
  }

  showArrow(from, to, cls = 'hint') {
    const a = this.squareToXY(from); const b = this.squareToXY(to);
    const x1 = a.x * 12.5 + 6.25; const y1 = a.y * 12.5 + 6.25;
    const x2 = b.x * 12.5 + 6.25; const y2 = b.y * 12.5 + 6.25;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len; const uy = (y2 - y1) / len;
    const head = 4.2; const shaftW = 2.0; const headW = 4.6;
    const ex = x2 - ux * head; const ey = y2 - uy * head;
    const px = -uy; const py = ux;
    const sx = x1 + ux * 2.5; const sy = y1 + uy * 2.5;
    const pts = [
      [sx + px * shaftW / 2, sy + py * shaftW / 2],
      [ex + px * shaftW / 2, ey + py * shaftW / 2],
      [ex + px * headW / 2, ey + py * headW / 2],
      [x2, y2],
      [ex - px * headW / 2, ey - py * headW / 2],
      [ex - px * shaftW / 2, ey - py * shaftW / 2],
      [sx - px * shaftW / 2, sy - py * shaftW / 2],
    ].map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ');
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', pts);
    poly.setAttribute('class', `arrow ${cls}`);
    this.arrowLayer.append(poly);
  }

  clearArrows() { this.arrowLayer.innerHTML = ''; }

  // ---------- selection & legal-move dots ----------
  select(square) {
    this.selected = square;
    this.renderHighlights();
    this.hintsLayer.innerHTML = '';
    const occupied = new Set(this.position.map((p) => p.square));
    for (const m of this.getLegalMoves(square)) {
      const d = el('div', `dot ${occupied.has(m.to) ? 'capture' : ''}`);
      this.place(d, m.to);
      this.hintsLayer.append(d);
    }
  }

  deselect() {
    this.selected = null;
    this.hintsLayer.innerHTML = '';
    this.renderHighlights();
  }

  pieceAt(square) { return this.position.find((p) => p.square === square); }
  elAt(square) { return [...this.pieceEls].find(([, i]) => i.square === square)?.[0]; }

  tryMove(from, to) {
    const legal = this.getLegalMoves(from).some((m) => m.to === to);
    this.deselect();
    if (legal) this.onMove(from, to);
    return legal;
  }

  // ---------- pointer handling (click-click and drag-drop) ----------
  onPointerDown(e) {
    if (e.button === 2) { this.clearArrows(); return; }
    if (!this.interactive || e.button !== 0) return;
    const sq = this.squareFromEvent(e);
    if (!sq) return;
    const canMoveFrom = this.getLegalMoves(sq).length > 0;

    if (this.selected && this.selected !== sq && !canMoveFrom) {
      this.tryMove(this.selected, sq);
      return;
    }
    if (!canMoveFrom) { this.deselect(); return; }

    e.preventDefault();
    const wasSelected = this.selected === sq;
    this.select(sq);
    const node = this.elAt(sq);
    if (!node) return;
    this.drag = { from: sq, node, wasSelected, moved: false, startX: e.clientX, startY: e.clientY };
    node.classList.add('dragging');
    this.moveDragged(e);
  }

  moveDragged(e) {
    const rect = this.root.getBoundingClientRect();
    const size = rect.width / 8;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    this.drag.node.style.transform = `translate(${x}px, ${y}px)`;
  }

  onPointerMove(e) {
    if (!this.drag) return;
    if (Math.hypot(e.clientX - this.drag.startX, e.clientY - this.drag.startY) > 3) this.drag.moved = true;
    this.moveDragged(e);
    const sq = this.squareFromEvent(e);
    this.root.querySelectorAll('.square.drag-over').forEach((n) => n.classList.remove('drag-over'));
    if (sq) this.squaresLayer.querySelector(`[data-square="${sq}"]`)?.classList.add('drag-over');
  }

  onPointerUp(e) {
    if (!this.drag) return;
    const { from, node, wasSelected, moved } = this.drag;
    this.drag = null;
    node.classList.remove('dragging');
    node.classList.add('no-anim');
    this.place(node, from);
    requestAnimationFrame(() => node.classList.remove('no-anim'));
    this.root.querySelectorAll('.square.drag-over').forEach((n) => n.classList.remove('drag-over'));

    const to = this.squareFromEvent(e);
    if (to && to !== from) {
      // Dropped on another square: snap there instantly if legal.
      if (this.getLegalMoves(from).some((m) => m.to === to)) {
        node.classList.add('no-anim');
        this.place(node, to);
      }
      this.tryMove(from, to);
      return;
    }
    if (!moved && wasSelected) this.deselect(); // second click on same piece toggles off
  }
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
