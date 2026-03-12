# Deferred Items

## 2026-03-12 - Phase 04 Plan 01 execution

- `npm run test-ui` remains intermittently unstable outside the files changed by this plan:
  - `scopedConfigOnTypeStability` occasionally fails `assert.ok(postBurstDiagnosticChanges <= 4)`.
  - `openLintEditVerifyFixAll` can fail a strict range assertion after earlier timeout runs leave transient workspace/editor state.
  - Final `lintWorkspace` integration step can hit `TEST TIMEOUT` with listener-leak diagnostics in the VS Code host logs.
- During failed UI runs, `README.md` line 1 was temporarily modified (`#  markdownlint`) by test edits and manually restored before continuing.
- Scope note: this plan intentionally changed only `test/scoped-config-test.mjs` and `test-ui/tests.cjs`; no runtime code was modified.
