# Code quality rules

This project is linted very strictly, based on two models of "safe code":

- the **NASA/JPL "Power of 10" rules** for safety-critical software (Gerard J. Holzmann, _The Power of 10: Rules for Developing Safety-Critical Code_, IEEE Computer, 2006): <https://spinroot.com/gerard/pdf/P10.pdf>;
- **Rust-style safety**: no implicit nulls, no escape hatches from the type system, exhaustive matching, explicit types at boundaries, errors as values that must be handled.

**Only built-in rules are used.** That means rules that ship with ESLint itself, with [typescript-eslint](https://typescript-eslint.io/rules/) and with the official [eslint-plugin-vue](https://eslint.vuejs.org/rules/). No custom rules are written. The full configuration, grouped by rule, is in [`eslint.config.ts`](../eslint.config.ts).

Every rule is an **error**, and lint runs with `--max-warnings 0`. Unused `eslint-disable` comments are themselves errors.

## NASA Power of 10, rule by rule

| #   | NASA rule                                         | How it is enforced here                                                                                                                                                                                                                                                                      |
| --- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Simple control flow: no goto, setjmp or recursion | `no-labels`, `no-continue`, `no-else-return`, `no-lonely-if`, `no-nested-ternary`, `no-sequences`, `complexity` (max 10); `with` and labelled statements are banned via `no-restricted-syntax`. _Limit:_ no built-in rule can detect recursion in general.                                   |
| 2   | Every loop has a fixed upper bound                | `while`, `do…while` and `for…in` are banned (`no-restricted-syntax`); only bounded `for`/`for…of` loops remain. Also `for-direction`, `no-constant-condition` (loops included), `no-unmodified-loop-condition`, `no-unreachable-loop`.                                                       |
| 3   | No dynamic memory allocation after initialization | Not applicable to a garbage-collected language. The closest checks forbid prototype tricks: `no-extend-native`, `no-proto`, `no-new-wrappers`, `no-object-constructor`, `no-array-constructor`.                                                                                              |
| 4   | Functions fit on one page (about 60 lines)        | `max-lines-per-function` (60), `max-statements` (20), `max-params` (3), `max-depth` (3), `max-nested-callbacks` (3), `max-lines` per file (400). For Vue files also `vue/max-lines-per-block`, `vue/max-props`, `vue/max-template-depth`.                                                    |
| 5   | At least two assertions per function              | _No built-in rule can count assertions._ Runtime checks are written as TypeScript type narrowing, which `strict-boolean-expressions` and `no-unnecessary-condition` force to be explicit. Unit tests cover the library code.                                                                 |
| 6   | Declare data in the smallest possible scope       | `no-var`, `prefer-const`, `block-scoped-var`, `one-var` (never), `no-implicit-globals`, `no-multi-assign`, `@typescript-eslint/no-shadow`.                                                                                                                                                   |
| 7   | Check every return value; validate parameters     | `@typescript-eslint/no-floating-promises`, `no-misused-promises`, `@typescript-eslint/no-unused-expressions`, `consistent-return`, `array-callback-return`. Parameters are validated by strict TypeScript types, and JSON input is checked at runtime in `src/lib/openings.ts`.              |
| 8   | Limit the preprocessor                            | JavaScript's equivalent is code built at runtime: `no-eval`, `@typescript-eslint/no-implied-eval`, `no-new-func`, `no-script-url`, and dynamic `import()` is banned.                                                                                                                         |
| 9   | Restrict pointers (one level of dereference)      | Parameters are read-only (`no-param-reassign` with `props: true`). The only exception is an explicitly named `state` object, like Rust's `&mut self`. Also `no-invalid-this`, `@typescript-eslint/no-non-null-assertion`.                                                                    |
| 10  | Compile with all warnings on; zero warnings       | `--max-warnings 0`, every rule set to `error`, the strictest typescript-eslint presets (`strictTypeChecked`, `stylisticTypeChecked`), `reportUnusedDisableDirectives`, and `no-warning-comments` (no TODO/FIXME left behind). TypeScript itself runs with `strict` plus extra flags (below). |

## Rust-style safety

| Rust idea                                    | Rules                                                                                                                                                                                    |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No implicit truthiness (`if` needs a `bool`) | `@typescript-eslint/strict-boolean-expressions`, with strings, numbers and nullable values all disallowed. Write `x !== null`, `list.length > 0`. Also `no-implicit-coercion`, `eqeqeq`. |
| Exhaustive `match`                           | `@typescript-eslint/switch-exhaustiveness-check`. Mappings use a complete `Record<Union, …>`, so the compiler rejects a missing case.                                                    |
| No `unsafe` escape hatches                   | `no-explicit-any`, the `no-unsafe-*` family, `no-non-null-assertion`, `consistent-type-assertions` (no object-literal assertions), `ban-ts-comment`.                                     |
| Explicit function signatures                 | `explicit-function-return-type`, `explicit-module-boundary-types`.                                                                                                                       |
| Errors are values that must be handled       | `no-floating-promises`, `promise-function-async`, `return-await` (always), `only-throw-error`, `prefer-promise-reject-errors`, `use-unknown-in-catch-callback-variable`.                 |
| Immutable by default                         | `prefer-const`, `@typescript-eslint/prefer-readonly`, `no-param-reassign`, `readonly` interface fields for state.                                                                        |
| No magic values                              | `@typescript-eslint/no-magic-numbers`: only -1, 0, 1, 2 are allowed, and every other number needs a named constant.                                                                      |
| Clear naming (`is_empty()`)                  | `@typescript-eslint/naming-convention`: camelCase, PascalCase types, and booleans prefixed with `is`/`has`/`should`/`can`/`was`/`did`/`will`.                                            |
| No enums or namespaces                       | Banned (`no-restricted-syntax`); use string-literal unions. This also keeps the code runnable by Node's type stripping.                                                                  |

### Deliberately not enabled

- `@typescript-eslint/prefer-readonly-parameter-types`: it reports every DOM and Vue type (such as `PointerEvent` or `Ref`), because they are mutable by design. It would force casts, which would make the code less safe, not more.

## TypeScript compiler options

On top of `strict`: `noUncheckedIndexedAccess` (array/record access may be `undefined`), `exactOptionalPropertyTypes`, `noImplicitReturns`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noPropertyAccessFromIndexSignature`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`.

## Vue

The rules from `eslint-plugin-vue`'s `flat/recommended` set, plus most of its "uncategorized" rules. Among them:

- `<script setup lang="ts">` only;
- type-based `defineProps`/`defineEmits`, with props always destructured;
- no `v-html`;
- explicit button types;
- no unused props, refs or emits;
- single-payload events;
- typed `ref`s;
- `useTemplateRef`.

## Unused code: knip

[knip](https://knip.dev/) runs in two modes (`npm run knip`), and both must be clean:

- **default**: the whole project (app, scripts, tests, configs). It finds unused files, exports, types and dependencies, and imports of packages missing from `package.json`.
- **production + strict**: only the shipped app (`src/`). It finds code that exists only for tests or tools, and dev-only packages used by the app. An export meant only for the validator and tests is marked `@internal`.

This continues NASA rule 6 (smallest scope): anything not used outside its file is not exported. Configuration: [`knip.json`](../knip.json).

## Formatting and git hooks

- **Prettier** owns formatting (`.prettierrc.json`); `eslint-config-prettier` turns off every lint rule that would conflict.
- **Husky + lint-staged** pre-commit hook (`.husky/pre-commit`), in this order:
  1. formats and lints staged files;
  2. validates staged opening files;
  3. runs the full type check, knip and the unit tests.
- **CI** (`.github/workflows/ci.yml`) runs `npm run check` and the production build.
