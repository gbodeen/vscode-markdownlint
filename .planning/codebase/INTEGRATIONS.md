# INTEGRATIONS

## Integration Surface Summary
- Primary platform integration is the VS Code Extension API via `vscode` in `extension.mjs`.
- Primary external engine integration is `markdownlint-cli2` (programmatic API, not shelling out) in `extension.mjs`.
- No first-party backend API, database, or auth-provider integration exists in this repository.

## VS Code Platform Integrations
- Extension lifecycle:
  - `activate(context)` registers all providers, commands, events, and diagnostics in `extension.mjs`.
  - Activation trigger is `onLanguage:markdown` in `package.json`.
- Commands contributed in `package.json` and implemented in `extension.mjs`:
  - `markdownlint.fixAll`
  - `markdownlint.lintWorkspace`
  - `markdownlint.openConfigFile`
  - `markdownlint.toggleLinting`
- Diagnostics and editor services in `extension.mjs`:
  - Diagnostic publishing via `vscode.languages.createDiagnosticCollection`.
  - Code actions via `vscode.languages.registerCodeActionsProvider`.
  - Formatting via `vscode.languages.registerDocumentRangeFormattingEditProvider`.
- Workspace/task integrations:
  - Task definition and problem matcher contributed in `package.json`.
  - Runtime task provider uses `vscode.tasks.registerTaskProvider` and `vscode.CustomExecution` in `extension.mjs`.
- File watching integrations:
  - Watches `**/.markdownlint.{jsonc,json,yaml,yml,cjs}` and `**/.markdownlint-cli2.{jsonc,yaml,cjs}` per workspace folder in `extension.mjs`.

## markdownlint-cli2 Engine Integration
- The extension calls `markdownlintCli2(parameters)` directly (`extension.mjs`), avoiding subprocess execution.
- Lint/fix helpers are consumed from markdownlint internals:
  - `applyFix`, `applyFixes` from `markdownlint-cli2/markdownlint`.
  - `readConfig` and parser/helper modules from markdownlint packages.
- A custom formatter callback captures in-memory results for VS Code diagnostics (`captureResultsFormatter` in `extension.mjs`).
- Workspace lint command reuses the same engine with workspace glob args from `markdownlint.lintWorkspaceGlobs` settings (`extension.mjs`, `package.json`).

## Filesystem and URI Scheme Integrations
- Node-like FS adapter `FsWrapper` proxies markdownlint file operations to `vscode.workspace.fs` in `extension.mjs`.
- For non-filesystem documents, `FsNull` disables FS access and linting is content-only in `extension.mjs`.
- Supported document schemes include:
  - `untitled`, `file`, `vscode-vfs`, `vscode-test-web`, `gist` (`extension.mjs`).
- Custom rule paths can reference another installed extension with `{publisher.extension}/path` syntax and are resolved via `vscode.extensions.getExtension` (`extension.mjs`).

## Configuration and Schema Integrations
- VS Code settings integration is declared in `package.json` under `contributes.configuration` and read at runtime in `extension.mjs`.
- JSON/YAML validation is contributed in `package.json` and points to bundled schema files:
  - `markdownlint-config-schema.json`
  - `markdownlint-cli2-config-schema.json`
- `markdownlint.config` setting in `package.json` references external schema URL `https://raw.githubusercontent.com/.../markdownlint-config-schema.json`.
- Bundled schema files themselves include remote `$id`/`$ref` links to GitHub raw content (`markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`).

## Security and Trust Boundaries
- Workspace Trust is enforced by computing `noImport` for markdownlint when workspace is untrusted, non-file scheme, or non-desktop (`getNoImport` in `extension.mjs`).
- Manifest capability declarations mark untrusted and virtual workspaces as `limited` (`package.json` -> `capabilities`).
- This limits JavaScript-based dynamic config/custom rule/plugin loading in less-trusted contexts.

## Network and External Service Calls
- No direct HTTP client usage (`fetch`, `axios`, `http`, `https`) is present in runtime code (`extension.mjs`).
- User-facing external links are opened via VS Code command `vscode.open` for rule docs/config docs URLs (`extension.mjs`).
- Rule information URLs come from markdownlint result metadata and are surfaced as diagnostic/code-action targets (`extension.mjs`).
- No OAuth flow, tokens, API keys, or auth providers are implemented.

## Extension Host and Platform Variants
- Dual-host support is explicitly configured:
  - Node extension host (`main: ./bundle.js` in `package.json`).
  - Browser/webworker extension host (`browser: ./bundle.web.js` in `package.json`).
- Web build swaps Node-specific modules with stubs/fallbacks in `webpack.config.js` and `webworker/*.js`.

## Toolchain and Ecosystem Integrations
- VS Code test harness integration:
  - Electron host integration tests via `@vscode/test-electron` (`test-ui/run-tests.mjs`).
  - Optional web test integration via `@vscode/test-web` script (`package.json` -> `test-web`).
- CI integration with GitHub Actions in `.github/workflows/ci.yml` and `.github/workflows/checkers.yml`.
- Dependency update integration through Dependabot in `.github/dependabot.yml`.

## Planning Impact Notes
- Most integration changes will require synchronized edits in both `package.json` (manifest contributions) and `extension.mjs` (runtime registration/behavior).
- Integration regressions are most likely around workspace trust behavior, non-file URI schemes, and webworker compatibility stubs.
