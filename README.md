# ♞ Opening Trainer

> **Beta (v0.1.0).** Things may still change; feedback and new openings are welcome.

[![CI](https://github.com/MaciejKrawczyk/chess-learning/actions/workflows/ci.yml/badge.svg)](https://github.com/MaciejKrawczyk/chess-learning/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Learn chess openings in two steps, on a chess.com-style green board:

1. **📖 Study**: read an opening the way you would in a chess book. Step through the line move by move, with each move's explanation, the key ideas and the sources.
2. **♟ Practice**: play every move of the line yourself, **for both sides**. Wrong moves are rejected and explained, and you can ask for a hint.

Built with [Vue 3](https://vuejs.org/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/) and [Nuxt UI](https://ui.nuxt.com/). Chess rules come from [chess.js](https://github.com/jhlywa/chess.js).

## Quick start

You need [Node.js](https://nodejs.org/) 22.18 or newer (or 24.12+).

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints (usually <http://localhost:5173>).

## How to use it

### Study mode

- Pick a line in the **Openings** list on the left. It shows each opening's ECO code and the side that plays it (**W**/**B**).
- Step through the moves with the ◀ ▶ buttons or the keyboard: `←` `→` move, `Home` `End` jump, `F` flip the board. You can also click any move in the notes or in the compact main line.
- The right-hand panel shows:
  - the opening's **key ideas**;
  - the whole **main line** in compact notation;
  - every move with its **explanation**, with the current move highlighted;
  - the **sources**.
- When you are ready, press **Practice this line as White/Black**. It opens Practice mode on that line, from the side the board is facing.

### Practice mode

1. Choose an **opening**, a **variation** and a **side**, or press **🎲 Random line**. Each of the three can also be set to random. _Opening's side_ picks the side that normally plays the opening.
2. Move the pieces by drag-and-drop or click-click. **You play both sides.**
   - ✓ Correct move: it stays on the board and its explanation appears.
   - ✗ Wrong move: it is taken back, flashed red and counted as a mistake. If the move belongs to another known line, the app tells you which one.
3. **💡 Hint**: the first press highlights the piece to move, the second shows the full move with an arrow and its explanation.
4. **Modes**
   - _Practice_: play from memory.
   - _Learn_: an arrow and the explanation of the next move are shown before you play it.
5. **Auto-play the opponent's moves** (optional): the app plays the other side, so you only practise your own moves.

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
  "sources": [
    { "title": "Wikipedia – Italian Game", "url": "https://en.wikipedia.org/wiki/Italian_Game" }
  ],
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

- **Add an opening:** drop a `.json` file into `openings/` (sub-folders are fine). Vite bundles every file in the folder. With `npm run dev` running, the app reloads as soon as you save.
- **Use your own folder at runtime:** in Practice mode, press **📂 Load a folder of opening JSON files**.
- **Validate:** `npm run validate` replays every line with real chess rules. It reports illegal moves, non-standard notation, missing explanations and duplicate ids.
- **Schema:** [`openings/schema.json`](openings/schema.json)
- **Writing openings with AI agents:** see [`docs/AI_OPENING_AUTHORING.md`](docs/AI_OPENING_AUTHORING.md) for the template, rules, workflow and trusted sources.

Included: Italian Game, Ruy Lopez, Sicilian, French, Caro-Kann, Scandinavian, Queen's Gambit (QGD, QGA, Slav), London System, King's Indian and English Opening, with 26 lines in total.

## Scripts

| Command                | What it does                                                            |
| ---------------------- | ----------------------------------------------------------------------- |
| `npm run dev`          | Development server with hot reload                                      |
| `npm run build`        | Production build into `dist/` (type check first)                        |
| `npm run preview`      | Serve the production build locally                                      |
| `npm run lint`         | ESLint, very strict, zero warnings allowed                              |
| `npm run lint:fix`     | ESLint with automatic fixes                                             |
| `npm run format`       | Format everything with Prettier                                         |
| `npm run format:check` | Check formatting without changing files                                 |
| `npm run type-check`   | Full TypeScript check (`vue-tsc`)                                       |
| `npm run knip`         | Find unused files, exports and dependencies ([knip](https://knip.dev/)) |
| `npm run validate`     | Validate all opening files                                              |
| `npm run test:unit`    | Unit tests (Node's built-in test runner)                                |
| `npm test`             | Validate openings, then run unit tests                                  |
| `npm run check`        | Everything CI runs: format, lint, knip, types, tests                    |
| `npm run icons`        | Regenerate the bundled icon subset (after upgrading Nuxt UI)            |
| `npx changeset`        | Describe your change for the release notes                              |

The built app in `dist/` is static and uses relative paths, so it can be hosted anywhere (for example GitHub Pages).

## Code quality

- **ESLint** follows the NASA/JPL "Power of 10" rules and Rust-style safety rules. It uses only rules that ship with ESLint, typescript-eslint and the official Vue plugin. See [`docs/CODE_QUALITY.md`](docs/CODE_QUALITY.md).
- **TypeScript** runs in strict mode, with extra checks such as `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- **Prettier** formats all code.
- **knip** finds unused files, exports and dependencies, both for the whole project and for the shipped app alone (production mode).
- **Husky** pre-commit hook: lints and formats staged files, validates changed openings, then type-checks, runs knip and runs the unit tests. A commit that fails any of these is blocked.
- **CI** (GitHub Actions) runs the same checks plus a production build on every push and pull request.
- **Release notes** use [Changesets](https://github.com/changesets/changesets). Each pull request adds a short note in `.changeset/`, and [`CHANGELOG.md`](CHANGELOG.md) is generated from them by `npm run version-packages` (run by hand; nothing is released automatically). See [`.changeset/README.md`](.changeset/README.md).

## Board look and piece sets

The board uses chess.com's green colours (`#ebecd0` / `#739552`), the same coordinate placement, yellow last-move highlights, legal-move dots and capture rings.

Pieces are drawn from CSS variables with the same names chess.com uses (`--theme-piece-set-wp` … `--theme-piece-set-bk`). To use another piece set, override them in `src/assets/main.css`:

```css
:root {
  --theme-piece-set-wp: url('path/to/wp.png'); /* … */
}
```

The bundled set is the open-licensed "cburnett" set. Chess.com's own piece images are their copyrighted assets, so they are not bundled.

## Project structure

```
src/
  App.vue                 app shell: header, Study/Practice tabs, opening loading
  components/
    StudyView.vue         Study mode (contents, board, annotated line)
    PracticeView.vue      Practice mode (trainer)
    ChessBoard.vue        the board: rendering, drag-drop, click-click
    …                     smaller panels (SetupPanel, FeedbackCard, MoveList, …)
  composables/
    useStudy.ts           Study mode state
    useTrainer.ts         Practice mode logic (with trainerState.ts, trainerViews.ts)
  lib/                    pure TypeScript: opening loading/validation, board geometry, helpers
  types.ts                shared types
openings/                 the opening library (JSON)
scripts/validate.ts       opening validator (runs directly with Node)
tests/                    unit tests
```

## Contributing

Contributions are welcome, especially new openings. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [opening authoring guide](docs/AI_OPENING_AUTHORING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

The code, opening data and docs are released under the [MIT License](LICENSE).

Third-party parts keep their own licenses (details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- Chess rules: [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause, installed from its Git repository at tag `v1.4.0`
- Pieces: "cburnett" by Colin M.L. Burnett, GPLv2+
- UI: [Vue](https://vuejs.org/), [Nuxt UI](https://ui.nuxt.com/) and [Tailwind CSS](https://tailwindcss.com/), all MIT
- Icons: [Lucide](https://lucide.dev/), ISC

This project is not affiliated with Chess.com or Lichess.
