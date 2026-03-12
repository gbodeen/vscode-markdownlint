# Phase 3: Lint Flow Parity and Runtime Reliability - Research

**Date:** 2026-03-11  
**Phase:** 3  
**Requirements:** PARI-01, PARI-02, PERF-01, PERF-02

## Research Objective

Answer: "What do I need to know to PLAN this phase well?"

This phase should close the remaining runtime gap between scoped-rule resolution semantics and real extension lint flows, while keeping editor updates stable and responsive.

## Inputs Reviewed

- `.planning/phases/03-lint-flow-parity-and-runtime-reliability/03-CONTEXT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/STATE.md`
- `.planning/ROADMAP.md`
- `.planning/PROJECT.md`
- `extension.mjs`
- `test/scoped-config-test.mjs`
- `test-ui/tests.cjs`
- `package.json`
- `node_modules/markdownlint-cli2/markdownlint-cli2.mjs`

Project instruction check results:
- `CLAUDE.md`: not present in repo.
- `.claude/skills/`: not present.
- `.agents/skills/`: not present.

## Baseline Findings (What Is True Today)

1. `normalizeScopedConfig` already provides deterministic scope overlay semantics for file and non-file contexts (`extension.mjs`).
2. Active-document linting path (`markdownlintWrapper`) passes document URI context into `getConfig`, so scoped matching can apply for open documents.
3. Workspace lint path (`lintWorkspace`) currently calls `getConfig` once per workspace with `uri = workspaceFolderUri`; this yields an empty relative path and returns global-only config, so scoped per-file behavior is not parity-safe for workspace command execution.
4. Path normalization currently uses `posixPath(...)` + `path.posix.relative(...)`, but Windows case/UNC equivalence is not normalized (e.g., drive-letter/host casing differences can produce false outside-workspace results).
5. Config-change invalidation clears diagnostics and relints visible editors, but rapid setting/file-change bursts are not coalesced.
6. On-type scheduling is time-based (`throttleDuration = 500`) and can still publish stale out-of-order results for the same document when multiple lint runs overlap.

## Requirement-to-Implementation Map

| Requirement | Planning implication |
|---|---|
| PARI-01 | Introduce one shared "effective config for file" contract used by all lint entry points that operate on files (active doc, fix/format, workspace command path). |
| PARI-02 | Harden relative-path canonicalization to stable workspace-relative POSIX keys, including Windows drive/UNC normalization and multi-root isolation. |
| PERF-01 | Add scheduling guards so on-type updates stay near 500ms and prefer stable diagnostics over churn. |
| PERF-02 | Add/standardize cache invalidation boundaries so config updates cannot reuse stale resolution state; coalesce refresh storms. |

## Standard Stack

Use current project/runtime stack; do not introduce new dependencies.

- `extension.mjs` for runtime implementation.
- Existing `micromatch` + `markdownlint-cli2` integration.
- Existing VS Code event hooks and diagnostic generation model.
- Existing test layers:
  - Unit tests: `node --test test/scoped-config-test.mjs`
  - Extension-host tests: `npm run test-ui`

## Architecture Patterns

## 1) Shared Effective-Config Contract Across Lint Entry Points

Create one helper that resolves effective config for a specific lint target URI and workspace root, and make all lint flows call it.

Recommended planning-level contract:

```js
async function getEffectiveConfigForLintTarget(fs, configuration, {
  targetUri,
  workspaceFolderUri,
  logWarning
}) => { config, contextMeta }
```

Use this helper from:
- `markdownlintWrapper` (active document/fix/format parity path)
- workspace lint implementation (per-file execution path)

This is the PARI-01 anchor: same file -> same config resolution path.

## 2) Canonical Path Key Policy (Workspace-Relative POSIX)

Keep workspace-relative POSIX keys, but normalize before `path.posix.relative`:

- Convert separators to `/`.
- Normalize equivalent Windows path forms:
  - drive letter casing (`C:` vs `c:`)
  - UNC host/share casing
- Preserve multi-root isolation by always deriving relative path from the specific owning workspace folder.
- If file is outside workspace root, return `null` and use global-only behavior.

This closes PARI-02 without changing scoped precedence semantics from Phase 2.

## 3) Workspace Lint Parity Strategy

Current workspace command executes one markdownlint-cli2 run per workspace with one config object, which cannot express per-file scoped overrides from extension settings.

Plan direction:
- Keep command-driven workspace lint UX.
- Internally execute workspace lint in per-file parity mode:
  - enumerate candidate files using existing workspace globs
  - resolve effective config per file
  - lint each file with matching config
  - preserve terminal/problem-matcher output compatibility

If full refactor is too large for one plan, split into:
1. parity-safe config resolution helper + targeted workspace runner seam,
2. workspace command plumbing to use that seam.

## 4) Runtime Reliability Strategy

### Config refresh coalescing

Introduce a short debounce for config-triggered relint events (settings updates + config/options file watchers):
- clear diagnostics immediately (or once at cycle start),
- schedule one visible-editor relint per burst.

### Stale publish guard for on-type

Add a per-document lint run token (or captured `document.version`) so older async lint completions cannot overwrite newer diagnostics for the same document.

These two controls address PERF-01 and PERF-02 while matching the Phase 3 context preference for stable updates over max churn.

## Actionable Implementation Guidance

1. Add path-canonicalization helper(s) near `getScopedConfigRelativePath` in `extension.mjs` and route all relative-path derivation through them.
2. Extract a reusable config-resolution helper consumed by both `markdownlintWrapper` and workspace lint flow.
3. Refactor workspace lint execution to resolve config per file, not once per workspace.
4. Add config-refresh debounce orchestration around `didChangeConfiguration` and file-watcher callbacks.
5. Add per-document stale-result guards in `lint` publish path.
6. Keep warning behavior fail-soft and output-channel visible.

## Don’t Hand-Roll

- Do not introduce a new glob engine or selector dialect.
- Do not duplicate scoped-resolution logic across entry points.
- Do not deep-merge rule values during overlay (Phase 2 semantics must remain whole-value last-wins).
- Do not add user-facing commands/settings in this phase unless required by parity implementation.

## Common Pitfalls

1. Computing workspace config once and assuming it is file-specific.
2. Treating Windows path case differences as distinct paths.
3. Breaking non-file editor behavior while hardening file-path parity.
4. Spamming relint cycles on rapid config writes from formatters/auto-save.
5. Letting older async lint results overwrite newer diagnostics.
6. Writing tests that only assert command invocation, not parity behavior outcomes.

## Code Examples

### Example: Windows-safe canonicalization seam

```js
function canonicalPathForMatch(fsPath, isWindowsLike) {
  let p = posixPath(fsPath);
  if (isWindowsLike) {
    p = p.replace(/^([A-Za-z]):/, (_, d) => `${d.toLowerCase()}:`);
    p = p.replace(/^\/\/([^/]+)\//, (_, host) => `//${host.toLowerCase()}/`);
  }
  return p;
}
```

### Example: per-document stale publish guard

```js
const lintEpochByDocument = new Map();

function nextLintEpoch(uri) {
  const key = uri.toString();
  const next = (lintEpochByDocument.get(key) || 0) + 1;
  lintEpochByDocument.set(key, next);
  return next;
}

function canPublish(uri, epoch) {
  return lintEpochByDocument.get(uri.toString()) === epoch;
}
```

## Validation Architecture

### Validation goals

- Prove same-file parity across lint entry points (PARI-01).
- Prove path-form normalization parity across supported forms (PARI-02).
- Prove on-type responsiveness remains stable under scoped configs (PERF-01).
- Prove config-change refresh invalidates stale state and coalesces bursts (PERF-02).

### Test layering

1. **Unit (`test/scoped-config-test.mjs`)**
- Add requirement-tagged path normalization tests for canonical relative-path computation:
  - Windows drive letter case variants
  - UNC host/share case variants
  - outside-workspace fallback (`null`)
  - multi-root isolation cases
- Keep these pure and runtime-aligned by extracting helper sources from `extension.mjs` (same pattern already used in file).

2. **Extension-host integration (`test-ui/tests.cjs`)**
- Add parity scenario asserting the same file gets same rule outcome after:
  - active-document lint path
  - workspace lint command path (or parity seam invoked by command)
- Add config-change burst scenario:
  - apply rapid `configuration.update("config", ...)` mutations
  - assert final diagnostics reflect latest config only
  - assert no stale MD019/other code persists after final state
- Add on-type stability scenario:
  - perform rapid edits
  - assert final diagnostics correspond to latest content and no flip-flop after settle window

3. **Build/lint gates**
- `npm run compile`
- `node --test test/scoped-config-test.mjs`
- `npm run test-ui`
- `npm run lint` (noting existing deferred baseline lint issues in `extension.mjs` remain a known risk unless in-scope cleanup is planned)

### Suggested requirement-tagged checks

- `[PARI-01][active-vs-workspace]`
- `[PARI-02][windows-drive-normalization]`
- `[PARI-02][windows-unc-normalization]`
- `[PERF-01][on-type-stable-latest]`
- `[PERF-02][config-refresh-coalesced]`
- `[PERF-02][stale-state-cleared-before-relint]`

## Plan-Readiness Checklist

- Decide whether workspace parity is implemented via per-file markdownlint-cli2 runs or an equivalent parity-safe runner.
- Decide exact debounce window for config-refresh bursts.
- Decide stale-publish guard mechanism (document version vs explicit epoch).
- Define requirement-tagged tests before implementation tasks are written.

## Confidence

**Overall:** HIGH on parity gap identification and required architecture direction; MEDIUM on exact workspace command internals until planner chooses the per-file execution strategy.

## RESEARCH COMPLETE
