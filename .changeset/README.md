# Changesets

This folder holds **changesets**: small Markdown files that describe a change for the release notes. `CHANGELOG.md` is generated from them; don't edit it by hand.

## Adding a changeset

Every pull request that changes the app or the openings should add one:

```bash
npx changeset
```

Pick the bump type and write one or two sentences for users. Then commit the new file in `.changeset/` together with your change.

The app is in **beta (0.x)**. Until 1.0.0, use only these two bump types:

- `patch`: fixes, new or corrected opening lines, small UI improvements;
- `minor`: new features, and changes that alter how the app is used or how opening files are written.

Don't use `major` during the beta: it would jump straight to 1.0.0. Version 1.0.0 is a deliberate decision for when the app leaves beta.

Changes that users never see (CI, refactoring, tests) don't need a changeset. Use `npx changeset --empty` if a check asks for one anyway.

## Applying the changesets

Nothing is released automatically. Pending changesets just wait in this folder. When the maintainer decides to cut a version, run:

```bash
npm run version-packages
```

This bumps the version in `package.json`, moves the pending changesets into `CHANGELOG.md` and deletes them. Review and commit the result. The app is private, so nothing is published to npm.

More: [Changesets documentation](https://github.com/changesets/changesets/blob/main/docs/intro-to-using-changesets.md).
