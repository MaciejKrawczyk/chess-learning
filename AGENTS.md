# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

A Vue 3 + TypeScript + Vite app (UI components from Nuxt UI) for learning chess openings.
It has two modes: **Study** (read a line move by move) and **Practice** (play the line from memory).

- `src/App.vue`: app shell, Study/Practice tabs, loads `openings/**/*.json` with `import.meta.glob`
- `src/components/`: `StudyView`, `PracticeView`, `ChessBoard` and smaller panels
- `src/composables/`: `useStudy` (Study mode); `useTrainer` + `trainerState` + `trainerViews` (Practice mode)
- `src/lib/`: pure TypeScript. `openings.ts` loads and validates opening JSON; `board-geometry.ts`, `chess-helpers.ts` and `settings.ts` hold the rest.
- `src/types.ts`: shared types
- `openings/*.json`: the opening library, one opening per file (schema: `openings/schema.json`)
- `scripts/validate.ts`: validates openings (runs directly with Node's type stripping)
- `tests/`: unit tests (`node --test`)

## Rules for changes

- **Run `npm run check` before you finish.** It runs format check, lint, type check, opening validation and tests. Everything must pass with zero warnings.
- ESLint is deliberately very strict (NASA Power of 10 + Rust-style safety; see `docs/CODE_QUALITY.md`). Fix the code. Don't disable rules. An inline disable needs a reason in the comment, and an unused disable is itself an error.
- No implicit truthiness: write `x === null`, `list.length > 0`, `text !== ''`.
- Boolean variables and parameters start with `is`/`has`/`should`/`can`/`was`/`did`/`will`.
- Functions are at most 60 lines, with at most 3 parameters and complexity 10. Files are at most 400 lines.
- Name your numbers (no magic numbers except -1, 0, 1, 2).
- Import Nuxt UI components explicitly (`import UButton from '@nuxt/ui/components/Button.vue'`). Auto-imports are disabled on purpose.
- Code in `src/lib/` must not import Vue, Vite features or the `@/` alias, because Node runs it directly in the validator and tests. Use relative imports with `.ts` extensions.
- Formatting is Prettier's job: run `npm run format`.
- No dead code: knip (`npm run knip`) fails on unused files, exports and dependencies. Export only what another file imports. An export used only by the validator or tests gets an `@internal` JSDoc tag.
- Add a changeset for user-visible changes (`npx changeset`, or write `.changeset/<name>.md` with front matter `'chess-opening-trainer': patch|minor|major`). Never edit `CHANGELOG.md` by hand; it is generated.

## Adding or editing openings

**Follow [`docs/AI_OPENING_AUTHORING.md`](docs/AI_OPENING_AUTHORING.md).** It has the template, field rules, workflow and the list of trusted sources. Always run:

```bash
npm run validate
```

## Running

```bash
npm run dev
```
