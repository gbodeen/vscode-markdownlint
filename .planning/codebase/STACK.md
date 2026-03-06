# STACK

## Project Type and Entrypoints
- VS Code extension project packaged as `vscode-markdownlint` with extension host entrypoint `bundle.js` and web extension entrypoint `bundle.web.js` from `package.json`.
- Source implementation is primarily one ESM module: `extension.mjs`.
- Runtime helper module for error serialization: `stringify-error.mjs`.
- Bundling target outputs are configured by `webpack.config.js`.

## Languages and Module System
- Primary language: modern JavaScript with JSDoc typing and `// @ts-check` (`extension.mjs`, `stringify-error.mjs`, `webpack.config.js`).
- ESM is used for extension/runtime code (`*.mjs`), while some test harness files use CommonJS (`test-ui/*.cjs`) due to VS Code test-host constraints.
- Type checking is configured via `jsconfig.json` with `"checkJs": true` and `"module": "NodeNext"`.

## Runtime Targets
- Desktop extension host target (Node-based) via webpack `target: "node"` producing `bundle.js` (`webpack.config.js`).
- Web extension target via webpack `target: "webworker"` producing `bundle.web.js` (`webpack.config.js`).
- Minimum VS Code engine compatibility is `^1.97.0` (`package.json` -> `engines.vscode`).
- Activation is on Markdown language documents (`package.json` -> `activationEvents: ["onLanguage:markdown"]`).

## Core Runtime Dependencies
- Only production dependency is `markdownlint-cli2@0.20.0` (`package.json` -> `dependencies`).
- Extension imports markdownlint internals directly:
  - `markdownlint-cli2` main API (`extension.mjs`).
  - `markdownlint-cli2/markdownlint` for `applyFix` and `applyFixes` (`extension.mjs`).
  - `markdownlint-cli2/markdownlint/promise` for `readConfig` (`extension.mjs`).
  - `markdownlint-cli2/markdownlint/helpers` and `markdownlint-cli2/parsers` (`extension.mjs`).
- No database/ORM stack and no backend service framework present.

## Build and Bundle Tooling
- Bundler: webpack 5 (`webpack`, `webpack-cli`, `terser-webpack-plugin` in `package.json`; config in `webpack.config.js`).
- Build scripts:
  - `npm run compile` -> production webpack build.
  - `npm run compile-debug` -> non-minified webpack build.
- Webworker build compatibility shims:
  - Local stubs in `webworker/module-empty.js`, `webworker/os-stub.js`, `webworker/process-stub.js`, `webworker/unicorn-magic-stub.js`.
  - Browser fallbacks for `path`, `stream`, `util` (`webpack.config.js` resolve fallback).

## Linting and Style Tooling
- ESLint flat config in `eslint.config.mjs`.
- Key plugins/configs: `@eslint/js`, `eslint-plugin-n`, `@stylistic/eslint-plugin`, `eslint-plugin-unicorn`.
- Markdown docs linted with `markdownlint-cli2` via script `npm run lint`.
- Repo-level markdown rules in `.markdownlint.json`.

## Testing Tooling
- Unit/integration tests use Node built-in test runner (`node --test`) from `package.json` script `test`.
- UI/extension-host tests use `@vscode/test-electron` (`test-ui/run-tests.mjs`, `test-ui/index.cjs`, `test-ui/tests.cjs`).
- Optional web-extension test script exists: `npm run test-web` using `@vscode/test-web` plus a patch workaround in script command (`package.json`).
- Test directories:
  - `test/` for Node tests.
  - `test-ui/` for VS Code host behavioral tests.

## CI and Automation
- CI workflow in `.github/workflows/ci.yml` runs install, `npm test`, then `npm run test-ui` under xvfb.
- Additional scheduled checkers in `.github/workflows/checkers.yml` run link and spelling checks for docs.
- Dependency update automation is configured via `.github/dependabot.yml` for GitHub Actions.

## Configuration and Metadata Assets
- Extension manifest and contribution model: `package.json`.
- JSON/YAML schema files bundled in repo:
  - `markdownlint-config-schema.json`.
  - `markdownlint-cli2-config-schema.json`.
- Schema sync script copies from installed dependencies: `npm run schema` in `package.json`.
- Snippet contribution source file: `snippets.json`.
- Extension packaging exclusions in `.vscodeignore`.

## Package/Dependency Management
- npm is the package manager (`package.json`, `.npmrc`).
- `.npmrc` sets `ignore-scripts=true` and `package-lock=false`.
- Dependency versions are pinned exactly (no ranges) across `dependencies` and `devDependencies` (`package.json`).

## Practical Planning Notes
- Most feature changes route through `extension.mjs`; it is a high-centrality file and likely merge hotspot.
- Changes affecting both desktop and web extension behavior should be validated against `webpack.config.js` webworker stubs/fallbacks.
- Configuration UX changes usually require edits in both runtime code (`extension.mjs`) and manifest schema/contributions (`package.json`).
