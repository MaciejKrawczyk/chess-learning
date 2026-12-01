# chess-opening-trainer

## 0.1.0

### Minor Changes

- First beta release.
- **Study mode**: read an opening like a chess book. It has a table of contents, a board you step through (buttons, arrow keys, Home/End), the main line in compact notation, every move with its explanation, the key ideas and the sources. "Practice this line" jumps to Practice mode on the same line and side.
- **Practice mode**: play every move of a line for both sides on a chess.com-style green board.
  - Choose or randomise the opening, variation and side.
  - Wrong moves are rejected with an explanation, including which other line a move belongs to.
  - Two-step hints; Learn and Practice modes; optional auto-play of the opponent.
- Opening library as a folder of JSON files: 10 openings, 26 lines, with an explanation for every move. It comes with a JSON Schema, a validator (`npm run validate`) and a guide for AI agents and contributors with trusted sources.
- Built with Vue 3, TypeScript, Vite and Nuxt UI; chess rules from chess.js (installed from its Git repository at tag `v1.4.0`). Icons are bundled locally, so the app makes no third-party requests at runtime.
- Code-quality tooling:
  - strict ESLint following the NASA Power of 10 rules and Rust-style safety rules, using only built-in rules;
  - Prettier;
  - a Husky + lint-staged pre-commit hook;
  - unit tests;
  - CI.
- Release notes managed with Changesets.
