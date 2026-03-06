# Phase 1: Config Compatibility and Scoped Schema - Research

**Date:** 2026-03-06
**Phase:** 1
**Requirements:** CONF-01, CONF-02, CONF-03, CONF-04

## Research Objective

Identify the safest implementation strategy for introducing scoped rule configuration while preserving legacy global behavior in `vscode-markdownlint`.

## Inputs Reviewed

- `.planning/phases/01-config-compatibility-and-scoped-schema/01-CONTEXT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/STATE.md`
- `extension.mjs`
- `package.json`
- `README.md`
- `test-ui/tests.cjs`
- `test/metadata-test.mjs`

## Key Codebase Findings

### Current config flow

- Active-document linting builds config through `getConfig(fs, configuration, uri)` and passes it to `markdownlint-cli2` via `optionsDefault.config` in `markdownlintWrapper`.
- Workspace linting uses the same `getOptionsDefault(fs, configuration)` path in `lintWorkspace`, so config behavior can be kept parity-safe by centralizing scoped config normalization in `getConfig`.
- `getConfig` already has fail-soft behavior for `extends` resolution (errors are swallowed).

### Path and scheme behavior relevant to scoping

- Workspace roots are already resolved via `getDocumentWorkspaceFolderUri`.
- Paths are normalized through `posixPath`, which aligns with the decided forward-slash convention.
- Non-file and file-like routing already exists via `schemeSupported` and `schemeFileSystemLike`; this is the natural hook for `<non-file-editors>`.

### Config schema and docs integration points

- `markdownlint.config` in `package.json` references markdownlint schema and is the user-facing contract entry.
- Repo ships local schema files (`markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`) and validates metadata consistency via `test/metadata-test.mjs`.
- `README.md` documents `markdownlint.config` and `markdownlint.configFile`, so scoped syntax updates must be reflected there in later phases.

### Existing tests and extension behavior patterns

- UI tests currently validate dynamic config updates (`dynamicWorkspaceSettingsChange` in `test-ui/tests.cjs`), which is a good insertion point for scoped config regression coverage.
- Config/file watcher behavior already invalidates and re-lints on config changes; phase 1 can rely on this existing path.

## Requirement Coverage Strategy

### CONF-01: Preserve global-only behavior

- Keep legacy behavior as default path when `scopes` is missing or empty.
- Ensure output config object for legacy shape is byte-for-byte equivalent in semantics to current `defaultConfig + userWorkspaceConfig` merge behavior.
- Add regression tests comparing diagnostics before/after scoped feature for legacy configs.

### CONF-02: Support mixed global + scoped config

- Accept `scopes` at top-level alongside global rule keys.
- Normalize config into:
  - global rule set (legacy keys)
  - scoped definitions map (`scopes`)
- Preserve precedence details for phase 2; phase 1 only needs parsing/acceptance compatibility and safe carriage.

### CONF-03: Use project-authoritative parser/matcher behavior

- Do not introduce a new glob dialect or custom parser semantics.
- Route scope matching through existing markdownlint/cli2 matcher/parsing primitives already used by the project runtime.
- Encapsulate matcher call in one utility to prevent drift between active-document and workspace lint flows.

### CONF-04: Malformed scoped entries are non-fatal warnings

- Validate each `scopes` entry independently.
- Skip only invalid entries; retain valid scoped entries and global rules.
- Emit warning(s) via existing extension output patterns (`outputLine`) without crashing lint operations.

## Recommended Phase-1 Design

### 1) Add config normalization layer in `extension.mjs`

Introduce a focused normalization path inside `getConfig` (or helper it calls):

- Parse top-level config.
- Split known control key `scopes`.
- Validate `scopes` shape:
  - object only
  - values are objects (rules-only)
  - keys can be glob strings or reserved `<non-file-editors>`
- Return normalized config with legacy compatibility preserved.

### 2) Add scoped-entry validator + warning accumulator

- Return `{ validScopes, warnings }` from validator.
- Output warnings through existing logging flow (non-fatal).
- Keep warnings deterministic and deduplicated per lint pass where practical.

### 3) Preserve a single source of truth for file target identity

- Use workspace-relative normalized path for matching inputs.
- Use per-workspace-root resolution in multi-root workspaces.
- Route non-file docs through reserved selector handling (`<non-file-editors>`).

### 4) Keep phase boundary strict

- Do not implement final multi-scope precedence resolution logic here beyond compatibility-safe load/acceptance behavior.
- Full deterministic override semantics remain Phase 2.

## Risks and Mitigations

### Risk: hidden behavior regressions for legacy config

- Mitigation: regression tests for global-only configs in both active-document and workspace lint paths.

### Risk: mismatch between doc/schema/runtime contract

- Mitigation: update schema contract and add tests that exercise accepted/rejected scoped shapes.

### Risk: warning noise

- Mitigation: provide concise, actionable warning text and avoid duplicate spam during rapid typing workflows.

### Risk: matcher drift

- Mitigation: centralize scope-target path preparation and matcher invocation in one helper used by all lint entry points.

## Test Strategy Inputs for Planning

- Unit-level tests around config normalization/validation helpers (new `test/*` coverage).
- UI/integration coverage in `test-ui/tests.cjs` for:
  - global-only regression unchanged
  - mixed global + scoped config acceptance
  - malformed scope warning without crash
- Cross-path parity checks (active document vs workspace lint) begin here and expand in Phase 3.

## Validation Architecture

### Validation goals

- Confirm phase 1 enforces compatibility-first behavior.
- Ensure malformed scoped entries are tolerated safely.
- Ensure scoped config shape is accepted without breaking legacy lint flow.

### Suggested checks

- **CONF-01 check:** Legacy `markdownlint.config` object without `scopes` produces unchanged diagnostics.
- **CONF-02 check:** Config containing legacy keys + `scopes` loads and lints successfully.
- **CONF-03 check:** Scoped matching evaluation path uses existing project matcher semantics (no custom dialect).
- **CONF-04 check:** Invalid scope entry produces warning and lint continues.

### Validation signal quality

- Fast checks should run in unit tests (normalization/validation logic).
- Behavior checks should run in integration tests (`test-ui`) for runtime parity.
- Planner should include explicit verification criteria per requirement ID to avoid ambiguous completion claims.

## Implementation Notes for Planner

- Keep edits concentrated in `extension.mjs` for phase 1 with minimal surface-area changes.
- Add helper functions rather than inlining complex validation into `getConfig`.
- Plan tasks should explicitly track where warning output is visible and how to prevent fatal failures.

## RESEARCH COMPLETE
