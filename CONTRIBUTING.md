# Contributing

Thanks for helping! There are two main ways to contribute:

1. **Add or improve openings.** This is the most valuable contribution and needs no JavaScript.
2. **Improve the app:** board, trainer, UI or tooling.

By contributing you agree that your contribution is licensed under the project's [MIT License](LICENSE), and you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

You need [Node.js](https://nodejs.org/) 22.18 or newer (or 24.12+).

```bash
git clone https://github.com/MaciejKrawczyk/chess-learning.git
```

```bash
cd chess-learning
```

```bash
npm install
```

```bash
npm run dev
```

`npm install` also sets up the Husky pre-commit hook. On every commit it:

1. formats and lints your staged files (Prettier + ESLint);
2. validates staged opening files;
3. runs the type check and the unit tests.

A commit that fails is blocked; fix the problem and commit again.

## Adding an opening

Follow **[docs/AI_OPENING_AUTHORING.md](docs/AI_OPENING_AUTHORING.md)**. It applies to humans as well as AI agents. In short:

1. Create `openings/<id>.json` from the template.
2. Check every move against at least two trusted sources (listed in the guide), and list them in `sources`.
3. Write a short explanation for every move, in your own words. Do not copy text from copyrighted books or websites.
4. Run `npm run validate`. It must print `0 error(s), 0 warning(s)`.
5. Play the line once in the app.

## Changing the code

- Stack: Vue 3 (`<script setup lang="ts">`), TypeScript, Vite, and Nuxt UI for components. Import Nuxt UI components explicitly; auto-imports are disabled.
- ESLint is very strict on purpose (NASA Power of 10 + Rust-style safety). Read [docs/CODE_QUALITY.md](docs/CODE_QUALITY.md) to see why each rule exists. Fix the code rather than disabling a rule.
- Formatting is automatic: run `npm run format`, or let the pre-commit hook do it.
- Keep `src/lib/` free of Vue and Vite imports. Node runs it directly in the validator and tests.
- Add a unit test in `tests/` for new library code.
- Test UI changes in a browser, on both desktop and a narrow (phone) window.
- Run `npm run check` before opening a pull request. It runs everything CI runs except the build.
- Avoid new runtime dependencies. If one is truly needed, add it to [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Pull requests

- Keep each pull request focused on one opening or one change.
- Describe what you changed and how you tested it. The pull request template has a checklist.
- CI runs `npm run check` and a production build on every pull request, and both must pass.

## Reporting bugs and suggesting openings

Use the [issue templates](https://github.com/MaciejKrawczyk/chess-learning/issues/new/choose). For security problems, see [SECURITY.md](SECURITY.md) instead.
