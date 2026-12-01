# Contributing

Thanks for helping! There are two main ways to contribute:

1. **Add or improve openings.** This is the most valuable contribution and needs no JavaScript.
2. **Improve the app:** board, trainer, UI or tooling.

By contributing you agree that your contribution is licensed under the project's [MIT License](LICENSE), and you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

You only need [Node.js](https://nodejs.org/) 18 or newer. There are no dependencies to install.

```bash
git clone https://github.com/MaciejKrawczyk/chess-learning.git
cd chess-learning
npm start          # http://localhost:8080
npm test           # validate openings + unit tests
```

## Adding an opening

Follow **[docs/AI_OPENING_AUTHORING.md](docs/AI_OPENING_AUTHORING.md)**. It applies to humans as well as AI agents. In short:

1. Create `openings/<id>.json` from the template.
2. Check every move against at least two trusted sources (listed in the guide), and list them in `sources`.
3. Write a short explanation for every move, in your own words. Do not copy text from copyrighted books or websites.
4. Run `npm run validate`. It must print `0 error(s)`. Commit the regenerated `openings/index.json` too.
5. Play the line once in the app.

## Changing the code

- Plain ES modules, no build step and no framework. Please keep it that way unless there is a strong reason.
- Match the existing style: 2-space indent, single quotes, semicolons (see `.editorconfig`).
- Don't add runtime dependencies. If a library is truly needed, vendor a pinned copy in `vendor/` with its license and add it to [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Test your change in a browser, on both desktop and a narrow (phone) window.
- Run `npm test` before opening a pull request.

## Pull requests

- Keep each pull request focused on one opening or one change.
- Describe what you changed and how you tested it. The pull request template has a checklist.
- CI runs `npm test` on every pull request, and it must pass.

## Reporting bugs and suggesting openings

Use the [issue templates](https://github.com/MaciejKrawczyk/chess-learning/issues/new/choose). For security problems, see [SECURITY.md](SECURITY.md) instead.
