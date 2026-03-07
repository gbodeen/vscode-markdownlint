---
phase: 1
slug: config-compatibility-and-scoped-schema
status: ready
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-06
updated: 2026-03-07
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for execution feedback sampling.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node test runner (`node --test`) + VS Code integration tests (`@vscode/test-electron`) |
| **Config file** | Script-driven via `package.json` |
| **Quick run command** | `node --test test/*.mjs` |
| **Integration command** | `npm run test-ui` |
| **Repository gate** | `npm run lint` |
| **Estimated runtime** | 2-5 minutes depending on VS Code test startup |

---

## Sampling Rate

- **After each Plan 01 task commit:** `npm run compile`
- **After Plan 02 Task 1 commit:** `node --test test/*.mjs && npm run test-ui`
- **After doc/validation changes (Plan 02 Tasks 2-3):** `npm run lint`
- **Before verify-work / phase closeout:** `node --test test/*.mjs && npm run test-ui && npm run lint`
- **Max feedback latency:** 5 minutes

---

## Per-Task Verification Map

| Task ID | Plan Task | Requirement IDs | Validation Command(s) | Artifacts | Status |
|---------|-----------|-----------------|------------------------|-----------|--------|
| 01-01-T1 | Plan 01 Task 1: scoped normalization + validation helpers | CONF-01, CONF-02, CONF-04 | `npm run compile` | `extension.mjs` | ✅ complete |
| 01-01-T2 | Plan 01 Task 2: normalize config flow for active/workspace lint | CONF-01, CONF-02 | `npm run compile` | `extension.mjs` | ✅ complete |
| 01-01-T3 | Plan 01 Task 3: non-fatal warning emission for malformed entries | CONF-04 | `npm run compile` | `extension.mjs` | ✅ complete |
| 01-02-T1 | Plan 02 Task 1: scoped regression + malformed-entry tests | CONF-01, CONF-02, CONF-03, CONF-04 | `node --test test/*.mjs && npm run test-ui` | `test/scoped-config-test.mjs`, `test-ui/tests.cjs` | ✅ complete |
| 01-02-T2 | Plan 02 Task 2: manifest/docs scoped contract alignment | CONF-01, CONF-02, CONF-04 | `npm run lint` | `package.json`, `README.md` | ⬜ pending |
| 01-02-T3 | Plan 02 Task 3: finalize validation map | CONF-01, CONF-02, CONF-03, CONF-04 | `npm run lint` | `.planning/phases/01-config-compatibility-and-scoped-schema/01-VALIDATION.md` | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠ flaky*

---

## Wave 0 Requirements

- [x] `test/scoped-config-test.mjs` exists with CONF-01/02/03/04 coverage
- [x] `test-ui/tests.cjs` includes scoped config integration scenario
- [x] Existing test infrastructure supports required checks without adding a new framework

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Output-channel warning clarity for malformed `scopes` entries | CONF-04 | Message usefulness is subjective | Set an invalid scope entry, trigger lint, confirm warning is actionable and non-spammy |

---

## Validation Sign-Off

- [x] All tasks have automated validation or explicit manual check rationale
- [x] Sampling continuity has no long verification gap
- [x] Wave 0 dependencies are satisfied
- [x] No watch-mode-only validation commands
- [x] Feedback latency target is documented
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** ready for execution closeout
