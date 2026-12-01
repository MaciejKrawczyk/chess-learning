# ♞ Opening Trainer

[![CI](https://github.com/MaciejKrawczyk/chess-learning/actions/workflows/ci.yml/badge.svg)](https://github.com/MaciejKrawczyk/chess-learning/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Learn chess openings by **playing every move of the line yourself, for both sides**, on a chess.com-style green board. Each move has a short explanation. Wrong moves are rejected and explained, and you can ask for a hint.

## Quick start

```bash
node server.js
```

Then open <http://localhost:8080>. Node 18 or newer is needed; there is nothing to install.

You can also host the folder on any static server (GitHub Pages, `python3 -m http.server`, …). In that case the app reads `openings/index.json` to find the opening files.

## How to use it

1. Choose an **opening**, a **variation** and a **side**, or press **🎲 Random line**. Each of the three can also be set to random.
   - *Side* sets the board orientation and which side is "yours". *Opening's side* picks the side that normally plays the opening (for example Black for the Sicilian).
2. Move the pieces by drag-and-drop or click-click. **You play both sides.**
   - ✓ Correct move: it stays on the board and its explanation appears.
   - ✗ Wrong move: it is taken back, flashed red and counted as a mistake. If the move belongs to another known line, the app tells you which one.
3. **💡 Hint**: the first press highlights the piece to move, the second shows the full move with an arrow and its explanation.
4. **Modes**
   - *Practice*: play from memory.
   - *Learn*: an arrow and the explanation of the next move are shown before you play it.
5. *Auto-play the opponent's moves* (optional): the app plays the other side so you only practise your own moves.

Keyboard: `←` undo, `H` hint, `F` flip the board.

## Opening files

Each opening is one JSON file in [`openings/`](openings/). Each file holds several variations, and every move can carry an explanation:

```json
{
  "id": "italian-game",
  "name": "Italian Game",
  "eco": "C50",
  "side": "white",
  "description": "…",
  "sources": [{ "title": "Wikipedia – Italian Game", "url": "https://en.wikipedia.org/wiki/Italian_Game" }],
  "variations": [
    {
      "id": "giuoco-piano-main",
      "name": "Giuoco Piano: Main Line",
      "moves": [
        { "san": "e4", "explanation": "Occupies the centre…" },
        { "san": "e5", "explanation": "Black claims…" }
      ]
    }
  ]
}
```

- **Add an opening:** drop a `.json` file into `openings/` (sub-folders are fine). With `node server.js` it shows up after a page refresh. For static hosting, run `node scripts/validate.mjs` to rebuild `openings/index.json`.
- **Use your own folder:**
  - Press **📂 Load a folder of opening JSON files** in the app, or
  - run `OPENINGS_DIR=/path/to/folder node server.js`.
- **Validate:** `node scripts/validate.mjs` replays every line with real chess rules. It reports illegal moves, non-standard notation, missing explanations and duplicate ids.
- **Schema:** [`openings/schema.json`](openings/schema.json)
- **Writing openings with AI agents:** see [`docs/AI_OPENING_AUTHORING.md`](docs/AI_OPENING_AUTHORING.md) for the template, rules, workflow and trusted sources.

Included: Italian Game, Ruy Lopez, Sicilian, French, Caro-Kann, Scandinavian, Queen's Gambit (QGD, QGA, Slav), London System, King's Indian and English Opening, with 26 lines in total.

## Board look and piece sets

The board uses chess.com's green colours (`#ebecd0` / `#739552`), the same coordinate placement, yellow last-move highlights, legal-move dots and capture rings.

Pieces are drawn from CSS variables with the same names chess.com uses (`--theme-piece-set-wp` … `--theme-piece-set-bk`). To use another piece set, override them in `css/style.css`:

```css
:root { --theme-piece-set-wp: url("path/to/wp.png"); /* … */ }
```

The bundled set is the open-licensed "cburnett" set. Chess.com's own piece images are their copyrighted assets, so they are not bundled.

## Development

```bash
npm start      # dev server on http://localhost:8080
npm test       # validate all openings + unit tests
```

## Contributing

Contributions are welcome, especially new openings. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [opening authoring guide](docs/AI_OPENING_AUTHORING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

The code, opening data and docs are released under the [MIT License](LICENSE).

Bundled third-party files keep their own licenses (details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- Chess rules: [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, BSD-2-Clause
- Pieces: "cburnett" by Colin M.L. Burnett, GPLv2+

This project is not affiliated with Chess.com or Lichess.
