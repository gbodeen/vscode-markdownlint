# Architecture

**Analysis Date:** 2026-03-06

## Pattern Overview

**Overall:** Event-driven VS Code extension with a single primary module that orchestrates `markdownlint-cli2` for document linting, code actions, formatting, and workspace-wide lint tasks.

**Key Characteristics:**
- Main runtime logic is centralized in `extension.mjs` and activated by VS Code via `package.json` (`main`/`browser`).
- Linting engine behavior is delegated to `markdownlint-cli2`, while VS Code-specific adaptation (diagnostics, commands, providers) is implemented locally.
- Architecture supports both desktop and web extension targets through webpack dual bundles (`bundle.js`, `bundle.web.js`) configured in `webpack.config.js`.
- No long-lived service process exists; behavior is driven by editor/workspace events and command invocations.

## Layers

**Activation and Integration Layer:**
- Purpose: Register extension capabilities with VS Code.
- Contains: `activate`, provider/command/task registrations, subscription lifecycle wiring.
- Location: `extension.mjs`.
- Depends on: VS Code API (`vscode` import), command/provider implementations in same module.

**Lint Orchestration Layer:**
- Purpose: Build lint parameters and execute `markdownlint-cli2` against active content/workspace globs.
- Contains: `markdownlintWrapper`, `lint`, `lintWorkspace`, config and option assembly helpers.
- Location: `extension.mjs` (`getConfig`, `getOptionsDefault`, `getNoImport`, `markdownlintWrapper`).
- Depends on: `markdownlint-cli2` APIs, workspace configuration, file system adapter layer.

**Adapter Layer (Host/File System Compatibility):**
- Purpose: Normalize file access and runtime constraints across filesystem-backed and non-filesystem documents.
- Contains: `FsWrapper` (VS Code fs-backed Node-like adapter), `FsNull` (safe null-fs fallback), URI/path normalization helpers.
- Location: `extension.mjs` (`FsWrapper`, `FsNull`, `posixPath`, `getDocumentWorkspaceFolderUri`).
- Depends on: `vscode.workspace.fs`, Node path utilities.

**Fix and Formatting Layer:**
- Purpose: Convert lint findings into actionable edits.
- Contains: Code action generation, line/document fix logic, range formatting integration.
- Location: `extension.mjs` (`provideCodeActions`, `fixLine`, `fixAll`, `formatDocument`).
- Depends on: `applyFix`/`applyFixes` from `markdownlint-cli2/markdownlint`, VS Code edit APIs.

**Observability and Lifecycle Layer:**
- Purpose: Keep diagnostics/logging coherent as workspace/editor state changes.
- Contains: output channel logging, debounce/throttle handling, diagnostic generation guard, config watcher setup/disposal.
- Location: `extension.mjs` (`outputLine`, `requestLint`, `clearDiagnosticsAndLintVisibleFiles`, watcher functions).
- Depends on: VS Code events, in-memory caches (`runMap`, `ruleNameToInformationUri`, generation counters).

## Data Flow

**Flow A: On-Type / On-Save Document Linting**
1. VS Code event handlers (`onDidChangeTextDocument`, `onDidSaveTextDocument`, `onDidOpenTextDocument`) call lint entry functions in `extension.mjs`.
2. `isMarkdownDocument` filters unsupported language/scheme combinations.
3. `getRun` + throttle logic (`requestLint`) decide immediate vs deferred execution.
4. `markdownlintWrapper` assembles filesystem adapter, configuration, and input content, then calls `markdownlintCli2`.
5. `lint` transforms results into `vscode.Diagnostic` objects and stores fix metadata (`diagnostic.fixInfo`).
6. `diagnosticCollection.set` publishes issues if generation IDs still match (prevents stale writes).

**Flow B: Workspace Lint Command**
1. User runs `markdownlint.lintWorkspace` command (declared in `package.json`, registered in `activate`).
2. Command triggers `lintWorkspaceViaTask`, which executes the custom task created in `activate`.
3. Task uses `LintWorkspacePseudoterminal.open`, then `lintWorkspace` iterates each workspace folder.
4. Each folder run calls `markdownlintCli2` with configured globs (`markdownlint.lintWorkspaceGlobs`).
5. Terminal output is emitted via pseudoterminal and parsed by the contributed problem matcher.

**Flow C: Quick Fix / Format Operations**
1. Diagnostics in editor invoke `provideCodeActions`.
2. Action handlers call `fixLine` for targeted fixes or `fixAll` for full-document/rule-filter fixes.
3. Formatting requests call `formatDocument`, which computes range-scoped fix candidates and returns text edits.

**State Management:**
- Pure in-memory state: `runMap`, `lintingEnabled`, `throttle`, `diagnosticGeneration`, `ruleNameToInformationUri`.
- No persistent extension-owned data store; configuration/state authority is VS Code settings and workspace files.

## Key Abstractions

**`FsWrapper` (File System Bridge):**
- Purpose: Present a Node-like `fs` contract to `markdownlint-cli2` while using `vscode.workspace.fs`.
- Examples: `.access`, `.readdir`, `.readFile`, `.stat`, `.promises.*` in `extension.mjs`.
- Pattern: Adapter pattern with URI/path normalization (including Windows drive/network share handling).

**`FsNull` (Safe Non-Workspace Adapter):**
- Purpose: Block path traversal/config probing for independent/non-filesystem documents.
- Examples: `FsNull.fnError` and bound methods in `extension.mjs`.
- Pattern: Null object pattern.

**Diagnostic-as-Action-Carrier:**
- Purpose: Couple lint findings to fix commands without separate lookup state.
- Examples: `diagnostic.fixInfo` attachment in `lint` and consumption in `provideCodeActions`/`fixLine`.
- Pattern: Enriched transport object between linting and UX actions.

**`LintWorkspacePseudoterminal` (Task Bridge):**
- Purpose: Expose workspace lint execution through VS Code Task/Terminal UX.
- Examples: class in `extension.mjs`, task registration in `activate`.
- Pattern: Command execution facade over internal lint workflow.

## Entry Points

**Extension Activation:**
- Location: `package.json` (`main`, `browser`, `activationEvents`) and `extension.mjs` (`activate`).
- Trigger: Opening/working with Markdown (`onLanguage:markdown`) and command/task usage.
- Responsibilities: Register providers, commands, task provider, file watchers, and diagnostics.

**Commands:**
- Location: command contributions in `package.json`; implementations in `extension.mjs`.
- Key IDs: `markdownlint.fixAll`, `markdownlint.lintWorkspace`, `markdownlint.openConfigFile`, `markdownlint.toggleLinting`, `markdownlint.fixLine`.

**Formatting Provider:**
- Location: `extension.mjs` (`formatDocument` registration).
- Trigger: `editor.action.formatDocument` / `editor.action.formatSelection` for Markdown documents.

## Error Handling

**Strategy:** Catch engine-level failures, log detailed diagnostics, and continue editor operation without crashing activation.

**Patterns:**
- `markdownlintWrapper` and `lintWorkspace` catch `markdownlint-cli2` failures and dynamically import `stringify-error.mjs` for readable logs.
- `getConfig` swallows `extends` resolution errors and falls back to merged defaults/user config.
- Error visibility is routed through `outputChannel` with deferred auto-show (`outputChannelShown`) for noise control.

## Cross-Cutting Concerns

**Security/Trust Gating:**
- `getNoImport` disables JS imports/custom code when workspace trust, scheme, or host capability is restricted.
- Web/virtual/untrusted scenarios are intentionally constrained and reflected in extension capabilities (`package.json`).

**Runtime Portability:**
- Web bundle compatibility uses stubs in `webworker/` (`module-empty.js`, `process-stub.js`, `os-stub.js`, `unicorn-magic-stub.js`) via `webpack.config.js` replacements.

**Configuration Reactivity:**
- File watchers on `**/.markdownlint.{...}` and `**/.markdownlint-cli2.{...}` trigger full visible-file re-lint.
- `onDidChangeConfiguration` resets caches and diagnostics to avoid stale results.

**Responsiveness Controls:**
- 500ms throttle (`throttleDuration`) reduces lint churn while typing.
- Focus mode (`markdownlint.focusMode`) suppresses diagnostics near cursor for reduced distraction.

---

*Architecture analysis: 2026-03-06*
*Update when lint orchestration boundaries or module decomposition changes*
