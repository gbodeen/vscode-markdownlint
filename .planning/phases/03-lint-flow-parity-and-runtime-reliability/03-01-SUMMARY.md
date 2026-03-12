---
phase: 03-lint-flow-parity-and-runtime-reliability
plan: "01"
subsystem: linting
tags: [vscode-extension, markdownlint, scoped-config, path-normalization, parity]

requires:
  - phase: 02-deterministic-path-based-rule-resolution
    provides: Deterministic scoped parsing and precedence semantics for file/non-file resolution
provides:
  - Canonical workspace-relative path normalization for equivalent Windows drive and UNC forms
  - Shared file-target effective config resolver used by active-document and workspace lint flows
  - Requirement-tagged PARI-01/PARI-02 unit coverage for parity, normalization, and outside-workspace fallback
affects: [03-02-PLAN, 03-03-PLAN, verification]

tech-stack:
  added: []
  patterns:
    - Shared file-target effective-config resolver contract across lint entry points
    - Workspace lint execution resolves scoped config per file target before linting

key-files:
  created: []
  modified:
    - extension.mjs
    - test/scoped-config-test.mjs

key-decisions:
  - "Normalize scoped matching paths to POSIX with Windows drive/UNC canonical casing before computing relative keys."
  - "Resolve workspace lint config per concrete file target via the same resolver used by markdownlintWrapper."

patterns-established:
  - "Entry-point parity: active-document and workspace lint paths call one resolver contract for file targets."
  - "Outside-workspace files return null relative path and keep global-only scoped behavior."

requirements-completed: [PARI-01, PARI-02]

duration: 8m
completed: 2026-03-12
---

# Phase 3 Plan 01: Lint Flow Parity and Runtime Reliability Summary

**Shared file-target scoped-config resolution now produces parity-safe effective rules across active and workspace lint paths with canonical Windows path matching.**

## Performance

- **Duration:** 8m 4s
- **Started:** 2026-03-12T00:30:09Z
- **Completed:** 2026-03-12T00:38:13Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments
- Added canonical scoped path normalization and owning-workspace-only relative key derivation in `extension.mjs`.
- Routed both `markdownlintWrapper` and `lintWorkspace` through a shared file-target effective-config resolver contract.
- Added PARI-01/PARI-02 tagged unit coverage for same-file parity, Windows drive/UNC normalization, and outside-workspace fallback.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add canonical workspace-relative path helper for scoped matching** - `f9cb3e9` (feat)
2. **Task 2: Route active-document and workspace lint flows through one file-target resolver** - `b8ab4c0` (feat)
3. **Task 3: Add requirement-tagged unit tests for parity and path normalization** - `1c7e498` (test)

**Plan metadata:** Pending final docs commit at summary creation time.

## Files Created/Modified
- `extension.mjs` - Added canonical scoped path matching helpers, owning-workspace resolution, shared file-target config contract, and per-target workspace lint config resolution.
- `test/scoped-config-test.mjs` - Added PARI-01 and PARI-02 requirement-tagged parity and path normalization tests.

## Decisions Made
- Use owning workspace roots (not fallback parent directories) for scoped relative-path matching so outside-workspace files remain global-only.
- Keep scoped precedence behavior unchanged by only hardening path canonicalization and entry-point resolver reuse.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test harness constant extraction failed for multiline constant**
- **Found during:** Task 3 (Add requirement-tagged unit tests for parity and path normalization)
- **Issue:** New test loader attempted to extract `schemeFileSystemLike` with a single-line matcher and failed.
- **Fix:** Constructed `schemeFileSystemLike` directly in the VM snippet from extracted scheme constants.
- **Files modified:** `test/scoped-config-test.mjs`
- **Verification:** `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-0[12]"` passed.
- **Committed in:** `1c7e498` (part of task commit)

---

**Total deviations:** 1 auto-fixed (1 Rule 1 bug)
**Impact on plan:** No scope creep; fix was required to make requirement-tagged tests executable.

## Issues Encountered
- None beyond the Task 3 harness extraction fix documented above.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- PARI-01 and PARI-02 implementation and unit coverage are complete and passing.
- Phase 3 follow-up plans can build on a shared file-target resolver contract without reworking scoped precedence semantics.

---
*Phase: 03-lint-flow-parity-and-runtime-reliability*
*Completed: 2026-03-12*

## Self-Check: PASSED
- FOUND: `.planning/phases/03-lint-flow-parity-and-runtime-reliability/03-01-SUMMARY.md`
- FOUND commits: `f9cb3e9`, `b8ab4c0`, `1c7e498`
