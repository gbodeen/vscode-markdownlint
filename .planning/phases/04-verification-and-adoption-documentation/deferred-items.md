# Deferred Items

## 2026-03-12 - Phase 04 Plan 01 execution

- `npm run test-ui` remains intermittently unstable outside the files changed by this plan:
  - `scopedConfigOnTypeStability` occasionally fails `assert.ok(postBurstDiagnosticChanges <= 4)`.
  - `openLintEditVerifyFixAll` can fail a strict range assertion after earlier timeout runs leave transient workspace/editor state.
  - Final `lintWorkspace` integration step can hit `TEST TIMEOUT` with listener-leak diagnostics in the VS Code host logs.
- During failed UI runs, `README.md` line 1 was temporarily modified (`#  markdownlint`) by test edits and manually restored before continuing.
- Scope note: this plan intentionally changed only `test/scoped-config-test.mjs` and `test-ui/tests.cjs`; no runtime code was modified.

## 2026-03-12 - Phase 04 Plan 02 execution

- `npm run lint` fails on pre-existing lint violations in files outside this plan's scope:
  - `extension.mjs` (`n/no-extraneous-import`, `max-len`, `indent`, `no-continue`, and related style/runtime-rule findings)
  - `test-ui/tests.cjs` (`indent`, `unicorn/consistent-function-scoping`, `unicorn/prefer-single-call`, and related style-rule findings)
- Scope note: plan 04-02 changes only `README.md` and `package.json`; these baseline lint failures are unchanged and deferred.
