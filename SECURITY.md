# Security Policy

## Supported versions

Only the latest version on the `main` branch is supported.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report them privately through GitHub's private vulnerability reporting:
<https://github.com/MaciejKrawczyk/chess-learning/security/advisories/new>

Include what you found, how to reproduce it, and its impact. You should get a reply within 7 days.

## Scope

This is a static, client-side app with a small development server (`server.js`). Relevant issues include:

- script injection through opening JSON files (names, explanations, source links);
- path traversal or file disclosure through `server.js`.

`server.js` is a development server. Don't expose it to the public internet; for public hosting, serve the files from a static host.
