// Strict ESLint configuration.
//
// Only rules that ship with ESLint itself, typescript-eslint and the official Vue
// plugin are used (no custom rules). They are grouped by the guideline they enforce:
//   - NASA/JPL "Power of 10" rules for safety-critical code (Holzmann, 2006)
//   - Rust-style safety: no implicit nulls, no `any`, exhaustive matching,
//     explicit types at boundaries, immutability by default, no truthiness tricks.
// Formatting is left to Prettier (eslint-config-prettier turns off conflicting rules).
// Every rule is an error and lint runs with --max-warnings 0 (NASA rule 10).
// The mapping of rules to guidelines is documented in docs/CODE_QUALITY.md.
import { globalIgnores } from 'eslint/config';
import type { Linter } from 'eslint';
import js from '@eslint/js';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import pluginVue from 'eslint-plugin-vue';
import skipFormatting from 'eslint-config-prettier/flat';

// ---------------------------------------------------------------- NASA Power of 10
const nasaRules: Linter.RulesRecord = {
  // Rule 1: simple control flow. No goto-like constructs, no hidden flow.
  'no-labels': 'error',
  'no-continue': 'error',
  'no-else-return': ['error', { allowElseIf: false }],
  'no-lonely-if': 'error',
  'no-nested-ternary': 'error',
  'no-sequences': 'error',
  'no-useless-return': 'error',
  complexity: ['error', 10],

  // Rule 2: every loop has a fixed upper bound. Only bounded `for`/`for…of`
  // loops are allowed; `while`, `do…while` and `for…in` are banned (see no-restricted-syntax).
  'for-direction': 'error',
  'no-constant-condition': ['error', { checkLoops: 'all' }],
  'no-unmodified-loop-condition': 'error',
  'no-unreachable-loop': 'error',

  // Rule 3: no dynamic allocation after initialization. Not applicable to a
  // garbage-collected language; the closest checks are below (no prototype tricks).
  'no-extend-native': 'error',
  'no-proto': 'error',
  'no-new-wrappers': 'error',
  'no-object-constructor': 'error',
  'no-array-constructor': 'error',

  // Rule 4: functions fit on one printed page (60 lines).
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
  'max-statements': ['error', 20],
  'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
  'max-params': ['error', 3],
  'max-depth': ['error', 3],
  'max-nested-callbacks': ['error', 3],

  // Rule 5: assertions. Runtime checks are expressed as TypeScript narrowing,
  // which these rules force to be explicit (see also the Rust section).
  'no-self-compare': 'error',
  'use-isnan': ['error', { enforceForIndexOf: true }],
  'valid-typeof': ['error', { requireStringLiterals: true }],

  // Rule 6: data in the smallest possible scope.
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  'block-scoped-var': 'error',
  'one-var': ['error', 'never'],
  'no-implicit-globals': 'error',
  'no-multi-assign': 'error',

  // Rule 7: check every return value and validate parameters.
  'array-callback-return': ['error', { checkForEach: true }],
  'consistent-return': 'error',
  'no-unused-expressions': 'off', // replaced by the TypeScript version below
  'no-promise-executor-return': 'error',
  'require-atomic-updates': 'error',

  // Rule 8: no preprocessor tricks. In JavaScript: no code built from strings,
  // no dynamic imports.
  'no-eval': 'error',
  'no-implied-eval': 'off', // replaced by the TypeScript version
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-caller': 'error',
  'no-iterator': 'error',

  // Rule 9: restrict indirection. Parameters are read-only; no `this` aliasing tricks.
  'no-param-reassign': ['error', { props: true, ignorePropertyModificationsFor: ['state'] }],
  'no-invalid-this': 'error',
  'no-extra-bind': 'error',
  'no-useless-call': 'error',

  // Rule 10: all warnings on, zero tolerated (--max-warnings 0 in package.json).
  'no-console': ['error', { allow: ['warn', 'error'] }],
  'no-debugger': 'error',
  'no-alert': 'error',
  'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'xxx', 'hack'] }],
};

// Constructs banned outright, with the reason shown in the error message.
const restrictedSyntax: Linter.RuleEntry = [
  'error',
  {
    selector: 'WhileStatement',
    message: 'NASA rule 2: use a bounded for/for…of loop instead of while.',
  },
  {
    selector: 'DoWhileStatement',
    message: 'NASA rule 2: use a bounded for/for…of loop instead of do…while.',
  },
  {
    selector: 'ForInStatement',
    message: 'NASA rule 2: use for…of over Object.keys/entries instead of for…in.',
  },
  { selector: 'LabeledStatement', message: 'NASA rule 1: no labels (goto-like control flow).' },
  { selector: 'WithStatement', message: 'NASA rule 1: no with statements.' },
  {
    selector: 'ImportExpression',
    message: 'NASA rule 8: no dynamic import(); use static imports.',
  },
  {
    selector: 'TSEnumDeclaration',
    message: 'Use a union of string literals instead of enum (erasable syntax).',
  },
  { selector: 'TSNamespaceDeclaration', message: 'Use ES modules instead of namespaces.' },
  {
    selector: "UnaryExpression[operator='delete']",
    message: 'Do not delete properties; build a new object instead.',
  },
];

// ---------------------------------------------------------------- Rust-style safety
const rustRules: Linter.RulesRecord = {
  // No implicit truthiness: conditions must be real booleans (like Rust's `if`).
  '@typescript-eslint/strict-boolean-expressions': [
    'error',
    {
      allowString: false,
      allowNumber: false,
      allowNullableObject: false,
      allowNullableBoolean: false,
      allowNullableString: false,
      allowNullableNumber: false,
      allowAny: false,
    },
  ],
  'no-implicit-coercion': ['error', { allow: [] }],
  eqeqeq: ['error', 'always'],

  // Exhaustive `match`: every case of a union must be handled.
  '@typescript-eslint/switch-exhaustiveness-check': [
    'error',
    { requireDefaultForNonUnion: true, considerDefaultExhaustiveForUnions: false },
  ],

  // No escape hatches from the type system (no `unsafe` blocks).
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/consistent-type-assertions': [
    'error',
    { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
  ],
  '@typescript-eslint/ban-ts-comment': [
    'error',
    { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true, 'ts-nocheck': true },
  ],

  // Explicit types at every boundary (like Rust function signatures).
  '@typescript-eslint/explicit-function-return-type': [
    'error',
    { allowExpressions: true, allowTypedFunctionExpressions: true },
  ],
  '@typescript-eslint/explicit-module-boundary-types': 'error',

  // Errors are values that must be handled (Result-like discipline).
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/promise-function-async': 'error',
  '@typescript-eslint/return-await': ['error', 'always'],
  '@typescript-eslint/only-throw-error': 'error',
  '@typescript-eslint/prefer-promise-reject-errors': 'error',
  '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
  '@typescript-eslint/no-unused-expressions': 'error',
  '@typescript-eslint/no-implied-eval': 'error',

  // Immutability and shadowing.
  '@typescript-eslint/prefer-readonly': 'error',
  'no-shadow': 'off',
  '@typescript-eslint/no-shadow': ['error', { hoist: 'all' }],
  'no-use-before-define': 'off',
  '@typescript-eslint/no-use-before-define': [
    'error',
    { functions: false, classes: true, variables: true },
  ],

  // No magic values: name your constants.
  'no-magic-numbers': 'off',
  '@typescript-eslint/no-magic-numbers': [
    'error',
    {
      ignore: [-1, 0, 1, 2],
      ignoreArrayIndexes: false,
      ignoreDefaultValues: true,
      ignoreTypeIndexes: true,
      enforceConst: true,
    },
  ],

  // Boolean names read as questions (is/has/should/...), like Rust's `is_empty()`.
  '@typescript-eslint/naming-convention': [
    'error',
    {
      selector: 'default',
      format: ['camelCase'],
      leadingUnderscore: 'forbid',
      trailingUnderscore: 'forbid',
    },
    {
      selector: 'variable',
      modifiers: ['const', 'global'],
      format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
    },
    { selector: 'import', format: ['camelCase', 'PascalCase'] },
    { selector: 'typeLike', format: ['PascalCase'] },
    { selector: 'objectLiteralProperty', format: null },
    { selector: 'typeProperty', format: null },
    {
      selector: ['variable', 'parameter'],
      types: ['boolean'],
      format: ['PascalCase'],
      prefix: ['is', 'has', 'should', 'can', 'was', 'did', 'will'],
    },
  ],

  // Type hygiene.
  '@typescript-eslint/consistent-type-imports': [
    'error',
    { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
  ],
  '@typescript-eslint/consistent-type-exports': 'error',
  '@typescript-eslint/no-import-type-side-effects': 'error',
  '@typescript-eslint/require-array-sort-compare': 'error',
  '@typescript-eslint/default-param-last': 'error',
  '@typescript-eslint/method-signature-style': 'error',
  '@typescript-eslint/no-loop-func': 'error',
  '@typescript-eslint/prefer-enum-initializers': 'error',
};

// ---------------------------------------------------------------- general best practices
const bestPractices: Linter.RulesRecord = {
  curly: ['error', 'all'],
  'default-case-last': 'error',
  'dot-notation': 'off',
  '@typescript-eslint/dot-notation': 'error',
  'guard-for-in': 'error',
  'no-await-in-loop': 'error',
  'no-constructor-return': 'error',
  'no-empty-function': 'off',
  '@typescript-eslint/no-empty-function': 'error',
  'no-lone-blocks': 'error',
  'no-new': 'error',
  'no-plusplus': 'error',
  'no-return-assign': ['error', 'always'],
  'no-template-curly-in-string': 'error',
  'no-throw-literal': 'off',
  'no-unneeded-ternary': 'error',
  'no-useless-assignment': 'error',
  'no-useless-computed-key': 'error',
  'no-useless-concat': 'error',
  'no-useless-rename': 'error',
  'no-void': 'error',
  'object-shorthand': ['error', 'always'],
  'operator-assignment': 'error',
  'prefer-arrow-callback': 'error',
  'prefer-exponentiation-operator': 'error',
  'prefer-object-has-own': 'error',
  'prefer-object-spread': 'error',
  'prefer-regex-literals': 'error',
  'prefer-rest-params': 'error',
  'prefer-spread': 'error',
  'prefer-template': 'error',
  radix: 'error',
  'require-await': 'off',
  '@typescript-eslint/require-await': 'error',
  'symbol-description': 'error',
  yoda: 'error',
};

// ---------------------------------------------------------------- Vue (official plugin)
const vueRules: Linter.RulesRecord = {
  'vue/block-lang': ['error', { script: { lang: 'ts' } }],
  'vue/block-order': ['error', { order: ['script[setup]', 'template', 'style'] }],
  'vue/component-api-style': ['error', ['script-setup']],
  'vue/component-name-in-template-casing': [
    'error',
    'PascalCase',
    { registeredComponentsOnly: false },
  ],
  'vue/custom-event-name-casing': ['error', 'kebab-case'],
  'vue/define-emits-declaration': ['error', 'type-literal'],
  'vue/define-props-declaration': ['error', 'type-based'],
  'vue/define-props-destructuring': ['error', { destructure: 'always' }],
  'vue/define-macros-order': ['error', { order: ['defineProps', 'defineEmits'] }],
  'vue/eqeqeq': ['error', 'always'],
  'vue/html-button-has-type': 'error',
  'vue/no-boolean-default': ['error', 'default-false'],
  'vue/no-duplicate-attr-inheritance': 'error',
  'vue/no-empty-component-block': 'error',
  'vue/no-import-compiler-macros': 'error',
  'vue/no-multiple-objects-in-class': 'error',
  'vue/no-ref-object-reactivity-loss': 'error',
  'vue/no-required-prop-with-default': 'error',
  'vue/no-root-v-if': 'error',
  'vue/no-setup-props-reactivity-loss': 'error',
  'vue/no-static-inline-styles': 'error',
  'vue/no-template-target-blank': 'error',
  'vue/no-undef-components': 'error',
  'vue/no-undef-properties': 'error',
  'vue/no-unused-emit-declarations': 'error',
  'vue/no-unused-properties': ['error', { groups: ['props'] }],
  'vue/no-unused-refs': 'error',
  'vue/no-use-v-else-with-v-for': 'error',
  'vue/no-useless-mustaches': 'error',
  'vue/no-useless-v-bind': 'error',
  'vue/no-v-html': 'error',
  'vue/no-v-text': 'error',
  'vue/prefer-separate-static-class': 'error',
  'vue/prefer-true-attribute-shorthand': 'error',
  'vue/prefer-use-template-ref': 'error',
  'vue/require-explicit-slots': 'error',
  'vue/require-macro-variable-name': 'error',
  'vue/require-typed-ref': 'error',
  'vue/v-for-delimiter-style': ['error', 'in'],
  'vue/v-on-handler-style': ['error', ['method', 'inline-function']],
  // Size limits for components (NASA rule 4 applied to templates).
  'vue/max-lines-per-block': ['error', { script: 300, template: 150, skipBlankLines: true }],
  'vue/max-props': ['error', { maxProps: 8 }],
  'vue/max-template-depth': ['error', { maxDepth: 8 }],
  // Correctness and clarity.
  'vue/match-component-import-name': 'error',
  'vue/next-tick-style': ['error', 'promise'],
  'vue/no-content-outside-block': 'error',
  'vue/no-custom-modifiers-on-v-model': 'error',
  'vue/no-deprecated-html-elements': 'error',
  'vue/no-duplicate-class-names': 'error',
  'vue/no-negated-v-if-condition': 'error',
  'vue/no-props-shadow': 'error',
  'vue/no-shadow-native-events': 'error',
  'vue/no-undef-directives': 'error',
  'vue/no-unsupported-features': ['error', { version: '^3.5.0' }],
  'vue/prefer-define-options': 'error',
  'vue/prefer-prop-type-boolean-first': 'error',
  'vue/prefer-single-event-payload': 'error',
  'vue/require-typed-object-prop': 'error',
  'vue/slot-name-casing': 'error',
  'vue/v-if-else-key': 'error',
};

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,vue}'],
  },

  globalIgnores(['**/dist/**', '**/coverage/**', '**/node_modules/**']),

  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  vueTsConfigs.strictTypeChecked,
  vueTsConfigs.stylisticTypeChecked,

  {
    name: 'app/strict-rules',
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error',
    },
    rules: {
      ...nasaRules,
      ...rustRules,
      ...bestPractices,
      'no-restricted-syntax': restrictedSyntax,
    },
  },

  {
    name: 'app/vue-rules',
    files: ['**/*.vue'],
    rules: vueRules,
  },

  {
    // Tests are allowed literal expected values and longer test bodies.
    name: 'app/tests',
    files: ['tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      'max-lines-per-function': 'off',
    },
  },

  {
    // Tool configuration files consist of option values (limits, sizes).
    name: 'app/config-files',
    files: ['*.config.ts'],
    rules: { '@typescript-eslint/no-magic-numbers': 'off' },
  },

  {
    name: 'app/node-scripts',
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },

  // Must be last: turns off every rule that conflicts with Prettier.
  skipFormatting,
);
