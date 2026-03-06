# Coding Conventions

## Scope and sources
This document maps conventions currently enforced or demonstrated in the repository.
Primary references: `eslint.config.mjs`, `package.json`, `extension.mjs`, `stringify-error.mjs`, `webpack.config.js`, `CONTRIBUTING.md`, `.markdownlint.json`, and `jsconfig.json`.

## Language and module conventions
- Runtime extension code is ESM JavaScript in `.mjs` files (`extension.mjs`, `stringify-error.mjs`).
- Some integration test files use CommonJS `.cjs` due VS Code host requirements (`test-ui/tests.cjs`, `test-ui/index.cjs`).
- `// @ts-check` is used broadly for typed JS checking (`extension.mjs`, `stringify-error.mjs`, `test/stringify-error-test.mjs`).
- Type checking is configured through `jsconfig.json` with `"checkJs": true`.

## Style and linting conventions
- Linting is the primary formatter/style enforcer; there is no Prettier config in repo.
- `npm run lint` runs ESLint on `*.mjs`, `*.js`, `test-ui/*.cjs`, plus Markdown linting (`package.json`).
- ESLint uses flat config + strong baselines: `@eslint/js` all rules, `eslint-plugin-n`, `eslint-plugin-unicorn`, `@stylistic/eslint-plugin` (`eslint.config.mjs`).
- Core style preferences:
- tabs for indentation (`indent: tab`, `@stylistic/indent`)
- double quotes (`quotes: double`)
- semicolons required (`semi: true`)
- quoted object keys (`quoteProps: always`)
- brace style 1TBS (`braceStyle: 1tbs`)
- array bracket spacing required (`array-bracket-spacing: always`)
- max line length 130 (`max-len`)
- Rule set is opinionated but pragmatic: multiple strict rules are intentionally disabled (for example `no-undefined`, `no-magic-numbers`, `prefer-template`, `sort-imports`) in `eslint.config.mjs`.

## Naming and structure patterns
- Constants are lowerCamelCase and grouped near top-level (for example `extensionDisplayName`, `throttleDuration`, `sectionSeverityForError` in `extension.mjs`).
- Regex constants end in `Re` (`customRuleExtensionPrefixRe`, `driveLetterRe`).
- Classes use PascalCase (`FsWrapper`, `FsNull`, `LintWorkspacePseudoterminal`).
- Functions prefer declaration syntax (`function lint (...)`) instead of arrow-assigned functions, matching `func-style: declaration`.
- Event handlers are named after VS Code events (`didChangeTextDocument`, `didSaveTextDocument`).
- File-level layout tends to follow: imports -> constants -> variables -> helper functions -> feature functions -> `activate` export.

## Error handling and logging patterns
- Runtime code favors fail-soft behavior where non-critical operations should not break linting flows.
- Example: config extension loading catches and ignores read errors in `getConfig` (`extension.mjs`).
- Operational exceptions from lint engine are captured and reported to output channel via `stringify-error` (`extension.mjs`, `stringify-error.mjs`).
- Logging is centralized through `outputLine` (timestamp + severity) instead of direct `console.log` in extension runtime (`extension.mjs`).
- Promise chains are common for VS Code/event APIs; explicit `resolve/reject` wrapping is used where cleanup ordering matters (`extension.mjs`, `test-ui/tests.cjs`).

## Configuration, schema, and validation conventions
- User/workspace setting values are validated defensively and normalized with safe fallbacks (for example `getDiagnosticSeverity` checks membership in `diagnosticSeverities` set before mapping).
- Extension configuration schema is declared in `package.json` (`contributes.configuration.properties`).
- JSON and YAML validation are wired to local schema files in root (`markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`).
- Schema files are synchronized from dependencies via `npm run schema` (`package.json` scripts).
- Cross-file schema/version consistency is enforced by tests in `test/metadata-test.mjs`.

## Documentation and repository conventions
- Markdown style is explicitly configured in `.markdownlint.json` (heading structure, list style, fence style, proper names).
- Contributor guidance requires matching existing style and running `npm test`, `npm run test-ui`, and `npm run lint` (`CONTRIBUTING.md`).
- Dependency versions are pinned exactly in `package.json`, also called out in `CONTRIBUTING.md`.

## Practical contributor checklist
- Preserve module type per file role (`.mjs` for extension/runtime, `.cjs` where VS Code test host compatibility requires it).
- Keep tabs, quoted keys, double quotes, and semicolons to satisfy `eslint.config.mjs`.
- Prefer function declarations and existing naming patterns (`didChange...`, `section...`, `...Re`).
- Route runtime errors through existing output/logging patterns; avoid introducing noisy console output.
- Update schema-linked metadata carefully and run metadata tests when touching versions, docs links, or schema files.
