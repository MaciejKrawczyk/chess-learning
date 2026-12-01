# Security Policy

## Supported versions

Only the latest version on the `main` branch is supported.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report them privately through GitHub's private vulnerability reporting:
<https://github.com/MaciejKrawczyk/chess-learning/security/advisories/new>

Include what you found, how to reproduce it, and its impact. You should get a reply within 7 days.

## Scope

This is a static, client-side app: the production build in `dist/` is plain HTML, CSS and JavaScript with no server. Relevant issues include:

- script injection through opening JSON files (names, explanations, source links). The app renders all text with Vue's escaping, never uses `v-html`, and only renders `http(s)` source links;
- vulnerabilities in dependencies.

`npm run dev` and `npm run preview` start local development servers. Don't expose them to the public internet; for public hosting, serve `dist/` from a static host.
