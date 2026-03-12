---
phase: 03-lint-flow-parity-and-runtime-reliability
plan: "02"
subsystem: runtime
tags: [vscode, markdownlint, diagnostics, debounce, integration-tests]
requires:
  - phase: 03-lint-flow-parity-and-runtime-reliability
    provides: "Scoped config path normalization and shared file-target resolver from Plan 03-01"
provides:
  - "Coalesced config and watcher-triggered refresh scheduling with latest-write-wins behavior"
  - "Per-document diagnostic publish tokens layered with diagnostic generation guards"
  - "Extension-host coverage for burst markdownlint.config updates converging to final state"
affects: [lint-flow-parity, runtime-reliability, diagnostics]
tech-stack:
  added: []
  patterns: [coalesced-refresh-scheduler, generation-plus-token-guard, event-safe-diagnostics-validation]
key-files:
  created: [.planning/phases/03-lint-flow-parity-and-runtime-reliability/03-02-SUMMARY.md]
  modified: [extension.mjs, test-ui/tests.cjs]
key-decisions:
  - "Coalesce configuration and config-file watcher refreshes with a short debounce to collapse bursts."
  - "Require both diagnostic generation match and latest per-document lint token before publishing diagnostics."
  - "Validate final burst-update diagnostics state from current API diagnostics to avoid missed-event races in integration tests."
patterns-established:
  - "Runtime refreshes from config sources should schedule one relint cycle per burst."
  - "Asynchronous lint publish paths should use global invalidation and per-document ordering guards."
requirements-completed: [PERF-02, PARI-01]
duration: 8m
completed: 2026-03-12
---

# Phase 3 Plan 2: Runtime Config Refresh Reliability Summary

**Config and watcher invalidations now converge through a latest-write-wins refresh cycle, and stale async diagnostics are blocked by generation and per-document token guards.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-12T00:42:35Z
- **Completed:** 2026-03-12T00:50:25Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- Added a coalesced refresh scheduler for `onDidChangeConfiguration` and config/options file watchers so burst edits collapse into one relint cycle.
- Hardened diagnostic publish ordering with per-document lint tokens so stale async completions cannot overwrite newer results.
- Added extension-host integration coverage that updates `markdownlint.config` repeatedly in-session and asserts diagnostics settle to the final config.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add latest-write-wins config refresh coalescing** - `7b9a7c7` (feat)
2. **Task 2: Preserve stale-diagnostic safety during refresh transitions** - `6b2b2c2` (fix)
3. **Task 3: Add integration coverage for config burst updates and refresh parity** - `e2198f4` (test)

## Files Created/Modified

- `extension.mjs` - Added coalesced config refresh scheduling, replaced direct watcher/config invalidation calls, and added per-document publish token guards.
- `test-ui/tests.cjs` - Added `scopedConfigRefreshBurstLatestWins` integration scenario to prove burst updates converge to latest diagnostics.
- `.planning/phases/03-lint-flow-parity-and-runtime-reliability/03-02-SUMMARY.md` - Captures execution outcomes, decisions, and deviations for this plan.

## Decisions Made

- Coalescing window is derived from existing throttle behavior (`Math.max(50, Math.floor(throttleDuration / 2))`) to reduce relint storms without introducing a separate configuration knob.
- Diagnostic publish now requires both matching `diagnosticGeneration` and matching latest lint token for the document, preventing stale same-generation publishes.
- Integration verification for burst updates uses current diagnostics polling after updates complete to avoid timing dependence on a single diagnostics event.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed event-race timeout in burst-update integration test**
- **Found during:** Task 3 (Add integration coverage for config burst updates and refresh parity)
- **Issue:** The new test could miss the final diagnostics-change event and time out despite correct runtime behavior.
- **Fix:** Added post-update diagnostics polling against the target README URI and interval-based convergence checks until final state is observed.
- **Files modified:** `test-ui/tests.cjs`
- **Verification:** `npm run test-ui` passed with `scopedConfigRefreshBurstLatestWins` executing successfully.
- **Committed in:** `e2198f4` (part of Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Auto-fix was required to keep integration coverage deterministic; no scope creep.

## Issues Encountered

- Initial implementation of the new extension-host burst test timed out due event ordering; resolved by validating current diagnostics state directly after burst updates.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Runtime config refresh behavior now has deterministic burst handling and stale-publish protection.
- Plan 03-03 can focus on remaining on-type scheduling/perf refinements with this refresh baseline in place.

---
*Phase: 03-lint-flow-parity-and-runtime-reliability*
*Completed: 2026-03-12*

## Self-Check: PASSED

- FOUND: `.planning/phases/03-lint-flow-parity-and-runtime-reliability/03-02-SUMMARY.md`
- FOUND: `7b9a7c7`
- FOUND: `6b2b2c2`
- FOUND: `e2198f4`
