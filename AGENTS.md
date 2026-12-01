# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

A static web app for learning chess openings (no build step, no dependencies).

- `index.html`, `css/style.css`: UI with a chess.com-style green board
- `js/board.js`: board rendering and input (drag-drop and click-click)
- `js/app.js`: trainer logic (pick a line, check moves, hints, learn/practice modes)
- `js/openings.js`: loads and validates opening JSON, using chess.js
- `vendor/chess.js`: chess rules (chess.js 1.4.0, BSD-2)
- `openings/*.json`: the opening library, one opening per file
- `server.js`: zero-dependency dev server; `/api/openings` lists the folder
- `scripts/validate.mjs`: validates openings and rebuilds `openings/index.json`

## Adding or editing openings

**Follow [`docs/AI_OPENING_AUTHORING.md`](docs/AI_OPENING_AUTHORING.md).** It has the template, field rules, workflow and the list of trusted sources. Always run:

```bash
node scripts/validate.mjs
```

and commit the regenerated `openings/index.json` together with your new file.

## Running

```bash
node server.js   # http://localhost:8080
```
