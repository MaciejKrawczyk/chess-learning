# chess-opening-trainer

## 2.0.0

### Major Changes

- Rewritten as a Vue 3 + TypeScript + Vite app with Nuxt UI components.
- New **Study mode**: read an opening like a chess book. It has a table of contents, a board you step through (buttons, arrow keys, Home/End), the main line in compact notation, every move with its explanation, the key ideas and the sources. "Practice this line" jumps to Practice mode on the same line and side.
- chess.js is now a Git dependency (`github:jhlywa/chess.js#v1.4.0`) instead of a vendored copy.
- Opening files are bundled by Vite from `openings/`; `openings/index.json` and the custom Node server are gone.
- Strict code-quality tooling:
  - ESLint following the NASA Power of 10 rules and Rust-style safety rules, using only built-in rules (see `docs/CODE_QUALITY.md`);
  - Prettier;
  - a Husky + lint-staged pre-commit hook;
  - CI running format, lint, type check, tests and build.

### Patch Changes

- Icons are bundled locally; the app makes no third-party requests at runtime.
- Unit tests for the opening loader and helpers.
- Fixed invalid YAML in the bug-report issue template.

## 1.0.0

### Major Changes

- Playable chess board in a chess.com-inspired green style: drag-and-drop and click-click moves, legal-move dots, last-move and check highlights, hint arrows.
- Opening trainer: choose or randomise the opening, variation and side; the user plays both sides; wrong moves are rejected with an explanation; hints; Learn and Practice modes; optional auto-play of the opponent.
- Opening library as a folder of JSON files: 10 openings, 26 lines, with an explanation for every move.
- JSON Schema, validator (`npm run validate`) and a zero-dependency dev server.
- Guide for AI agents and contributors on writing opening files, with trusted sources.
