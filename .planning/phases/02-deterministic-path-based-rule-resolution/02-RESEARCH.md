# Phase 2: Deterministic Path-Based Rule Resolution - Research

**Date:** 2026-03-10
**Phase:** 2
**Requirements:** RESO-01, RESO-02, RESO-03, RESO-04

## Research Objective

Answer: "What do I need to know to PLAN this phase well?"

Specifically, define the safest implementation approach for deterministic path-based scoped rule resolution on top of Phase 1's config compatibility work.

## Inputs Reviewed

- `.planning/REQUIREMENTS.md`
- `.planning/STATE.md`
- `.planning/ROADMAP.md`
- `.planning/PROJECT.md`
- `.planning/phases/01-config-compatibility-and-scoped-schema/01-RESEARCH.md`
- `.planning/phases/01-config-compatibility-and-scoped-schema/01-VERIFICATION.md`
- `extension.mjs`
- `test/scoped-config-test.mjs`
- `test-ui/tests.cjs`
- `node_modules/markdownlint-cli2/markdownlint-cli2.mjs`

Project instruction check results:
- `CLAUDE.md`: not present in repo.
- `.claude/skills/` and `.agents/skills/`: not present in repo.

## Current Baseline (Post-Phase-1)

1. Scoped config parsing/validation already exists in `normalizeScopedConfig` (`extension.mjs`).
2. Malformed `scopes` entries are warn-and-continue (non-fatal), which must be preserved.
3. For file editors, scoped glob selectors are currently retained but not applied.
4. `<non-file-editors>` is already functional for non-file editors.
5. `getConfig` is the shared config source for both active-document lint and workspace lint; this is the correct integration seam to keep behavior centralized.

## Requirement-to-Behavior Mapping

| Requirement | What must be true in code | Key verification signal |
|---|---|---|
| RESO-01 | Resolver applies every matching scoped ruleset for a file path, in declaration order | A test where 2+ scopes match and both contribute distinct rules |
| RESO-02 | If a rule exists globally and in matching scopes, last matching scoped value wins | Global `MD007` plus matching scopes redefine `MD007`; final value equals last matching scope |
| RESO-03 | If multiple matching scopes define same rule, last-listed matching scope wins | Two matching scopes define `MD013`; later scope value wins |
| RESO-04 | Global rules not overridden remain active | Global `MD041` persists when matching scopes do not redefine it |

## Standard Stack

Use the existing project stack; do not pivot architecture.

- `extension.mjs` as the implementation location for resolver helpers and integration.
- `markdownlint-cli2@0.20.0` behavior as matching authority reference.
- Existing path normalization primitives (`posixPath`, `path.posix.relative`) for canonical path input.
- Existing warning/output flow (`outputWarning`) for any non-fatal matcher issues.
- Existing test stack:
  - Node unit tests in `test/*.mjs`
  - VS Code integration tests in `test-ui/tests.cjs`

## Architecture Patterns

## 1) Parse/validate once, resolve by context

Keep Phase 1 validation behavior, then apply a second step that resolves effective rules for the current lint target context.

- Step A: normalize config into `globalConfig + orderedValidScopes + warnings`.
- Step B: resolve effective rules for either:
  - file editor with a normalized path, or
  - non-file editor via `<non-file-editors>`.

## 2) Deterministic ordered overlay

Use explicit ordered overlays, not generic deep merge.

- Base = global rules.
- For each matching scope in listed order, apply keys with ordered overlay semantics:
  - if key exists in `effective`, delete it first
  - then set the scoped key/value
- Rule value replacement is whole-value replacement (including objects), which matches markdownlint config behavior.

This preserves both value precedence and insertion-order precedence for markdownlint key processing.

## 3) Side-effect boundary at `getConfig`

Keep side effects (settings load, `extends`, warning output) in `getConfig`; keep match/merge logic pure where possible.

This keeps Phase 2 testable and prepares for Phase 3 parity reuse.

## 4) Single resolver API for later parity

Even if full workspace parity is Phase 3, Phase 2 should expose one resolver contract that can be reused by both `markdownlintWrapper` and `lintWorkspace` later.

## Recommended Implementation Direction

## A. Introduce a file-path-aware resolver helper

Add helpers near `normalizeScopedConfig` that:

1. Build normalized scoped model from config.
2. Compute lint target context:
   - `isNonFileEditor`
   - `relativePosixPath` (for file editors)
3. Resolve effective config deterministically.

### Suggested contract (planning-level)

```js
normalizeScopedConfig(config, {
  isNonFileEditor,
  relativePath // null for non-file editors
}) => { config: effectiveConfig, warnings }
```

or split into two helpers:

```js
parseScopedConfig(config) => { globalConfig, scopedEntries, warnings }
resolveScopedConfig(parsed, context) => effectiveConfig
```

Both designs are valid; split helpers reduce coupling and make unit tests clearer.

## B. Match against normalized workspace-relative POSIX paths

For file editors, compute a consistent match key using workspace context:

- `workspaceRoot = posixPath(workspaceFolderUri.fsPath)`
- `documentPath = posixPath(uri.fsPath)`
- `relativePath = path.posix.relative(workspaceRoot, documentPath)`

This avoids absolute-path instability and aligns with future Phase 3 parity/path-normalization work.

## C. Preserve `<non-file-editors>` behavior exactly

- Keep `<non-file-editors>` reserved.
- Do not apply normal glob scopes when `isNonFileEditor === true`.
- Do not apply `<non-file-editors>` for file editors.

## D. Keep warning semantics stable

Phase 2 should not regress Phase 1 warning behavior:

- malformed scope structures still warn and continue.
- if matcher evaluation can fail for any selector, skip that selector and warn once per lint pass.

## Don’t Hand-Roll

- Do not introduce a new glob dialect or custom parser semantics.
- Do not use deep-merge utilities for precedence resolution.
- Do not rely on plain spread merge for final precedence-sensitive overlays; preserve deterministic key order.
- Do not mutate a shared config object across lint invocations.
- Do not split resolver logic separately for document/workspace flows.

## Common Pitfalls (Specific to This Phase)

1. **Losing declaration order**
- Converting scopes to unordered maps or sorting keys breaks RESO-02/03.

2. **Matching absolute paths**
- Absolute path matching leads to cross-machine unpredictability and later rework.

3. **Accidental deep merge of rule objects**
- If object-valued rules are deep-merged, precedence becomes ambiguous.

4. **Key-order precedence regression**
- Plain spread/assign can keep overwritten keys in older insertion positions; this can produce surprising markdownlint precedence outcomes.

5. **Workspace-flow lock-in**
- Hardwiring resolver only into one lint path creates parity debt for Phase 3.

6. **Silent matcher exceptions**
- Any selector parse/match exception must be non-fatal and observable.

## Code Touchpoints To Plan Around

Primary:
- `extension.mjs`
  - `normalizeScopedConfig`
  - `getConfig`
  - `markdownlintWrapper`
  - (future reuse target) `lintWorkspace`

Tests:
- `test/scoped-config-test.mjs`
  - Extend with RESO-01/02/03/04-tagged unit tests.
- `test-ui/tests.cjs`
  - Add/extend scenario validating real path-based precedence behavior on open file(s).

## Planning Checklist (What To Decide Before Writing PLAN)

1. Matcher authority implementation detail:
- Use explicit matcher dependency/API that reflects current project behavior.
- Confirm how to handle selector edge cases (e.g., negated patterns).

2. Resolver shape:
- Single function with context object vs parse+resolve split.

3. Path basis policy:
- Workspace-relative POSIX path as canonical key (recommended).
- Fallback behavior when a file is outside workspace root.

4. Scope boundary for Phase 2:
- Implement deterministic resolver + active-document integration now.
- Keep full editor/workspace parity hardening in Phase 3 (per roadmap).

5. Test coverage minimum:
- Unit matrix for precedence/no-match/overlap/global-preservation.
- Integration proof that scoped precedence affects actual diagnostics.

## Suggested Test Matrix for Phase Plan

Unit (`test/scoped-config-test.mjs`):
- `[RESO-01]` multiple matching scopes contribute cumulative non-conflicting rules.
- `[RESO-02]` scoped override beats global for same rule.
- `[RESO-03]` later matching scoped override beats earlier matching scoped value.
- `[RESO-04]` untouched global rules remain in effective config.
- Non-match case: returns global config unchanged.
- Non-file case: only `<non-file-editors>` applies.

Integration (`test-ui/tests.cjs`):
- Configure global + overlapping scopes.
- Open file path that matches both scopes.
- Assert resulting diagnostics correspond to final expected winner rule values.

Verification commands:
- `node --test test/*.mjs`
- `npm run test-ui`
- `npm run lint`
- `npm run compile`

## Open Questions and Default Recommendations

1. Should Phase 2 include full workspace-lint parity implementation?
- **Recommendation:** no; keep resolver reusable and integrate parity in Phase 3 as roadmap intended.

2. Should selector matching explicitly normalize backslashes in selector keys?
- **Recommendation:** yes, normalize selector input consistently with project matcher expectations to reduce Windows surprises.

3. How to handle matcher exceptions on unusual selectors?
- **Recommendation:** warn-and-skip (non-fatal), preserving remaining scope resolution.

## Confidence

**Overall:** HIGH for implementation direction, MEDIUM for exact matcher edge-case policy until explicit selector rules are finalized in the phase plan.

## RESEARCH COMPLETE
