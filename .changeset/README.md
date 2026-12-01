# Changesets

This folder holds **changesets**: small Markdown files that describe a change for the release notes. `CHANGELOG.md` is generated from them; don't edit it by hand.

## Adding a changeset

Every pull request that changes the app or the openings should add one:

```bash
npx changeset
```

Pick the bump type and write one or two sentences for users. Then commit the new file in `.changeset/` together with your change.

- `patch`: fixes, new or corrected opening lines, small UI improvements
- `minor`: new features (a new mode, a new setting)
- `major`: big changes that alter how the app is used or how opening files are written

Changes that users never see (CI, refactoring, tests) don't need a changeset. Use `npx changeset --empty` if a check asks for one anyway.

## Releasing

A GitHub Action (`.github/workflows/release.yml`) keeps a **"Version Packages"** pull request open on `main`. Merging it does three things:

1. bumps the version in `package.json`;
2. moves the pending changesets into `CHANGELOG.md`;
3. creates a git tag such as `v2.0.1`.

The app is private, so nothing is published to npm.

More: [Changesets documentation](https://github.com/changesets/changesets/blob/main/docs/intro-to-using-changesets.md).
