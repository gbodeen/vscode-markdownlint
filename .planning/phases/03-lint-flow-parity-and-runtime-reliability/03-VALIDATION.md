---
phase: 03
slug: lint-flow-parity-and-runtime-reliability
status: ready
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-11
updated: 2026-03-12
---

# Phase 03 - Validation Strategy

> Nyquist validation contract aligned to final Plan 01-03 task IDs and requirement IDs.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | node:test + VS Code extension host integration harness |
| **Config file** | Existing repo configuration (`package.json` scripts + test-ui harness) |
| **Quick run command** | `npm run compile && node --test test/scoped-config-test.mjs --test-name-pattern "PARI|PERF"` |
| **Full suite command** | `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui` |
| **Estimated runtime** | ~90 seconds (quick) / ~180 seconds (full) |

---

## Wave-Level Sampling Cadence

| Wave | Plans | Sampling cadence | Commands |
|------|-------|------------------|----------|
| 1 | 03-01 | After each task commit | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-0[12]"` |
| 2 | 03-02 | After each task commit, plus wave-close integration run | `npm run compile`, `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01|PARI-02"`, `npm run test-ui` |
| 3 | 03-03 | After each task commit, with responsiveness regression gate | `npm run compile`, `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-0[12]"`, `npm run test-ui` |
| Final gate | All of Phase 03 | Before verification handoff | `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui` |

---

## Requirement Traceability Matrix

| Requirement | Covered by tasks | Runnable checks | Sign-off condition |
|-------------|------------------|-----------------|--------------------|
| PARI-01 | 03-01-02, 03-01-03, 03-02-03, 03-03-01, 03-03-03 | `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01"` and `npm run test-ui` | Same-file lint parity holds across active and workspace flows with scoped config changes |
| PARI-02 | 03-01-01, 03-01-03, 03-03-01, 03-03-03 | `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-02"` | Path normalization keeps equivalent forms deterministic and outside-workspace fallback intact |
| PERF-01 | 03-03-01, 03-03-02 | `npm run test-ui` (`scopedConfigOnTypeStability`) | On-type diagnostics settle around throttle cadence without persistent jitter |
| PERF-02 | 03-02-01, 03-02-02, 03-02-03 | `npm run test-ui` (`scopedConfigRefreshBurstLatestWins`) | Config burst updates clear stale state and converge to latest diagnostics |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement(s) | Verification command(s) | Status |
|---------|------|------|----------------|--------------------------|--------|
| 03-01-01 | 01 | 1 | PARI-02 | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-02|outside-workspace|no-match"` | ✅ complete |
| 03-01-02 | 01 | 1 | PARI-01 | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01"` | ✅ complete |
| 03-01-03 | 01 | 1 | PARI-01, PARI-02 | `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-0[12]"` | ✅ complete |
| 03-02-01 | 02 | 2 | PERF-02, PARI-01 | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01|PARI-02"` | ✅ complete |
| 03-02-02 | 02 | 2 | PERF-02, PARI-01 | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01"` | ✅ complete |
| 03-02-03 | 02 | 2 | PERF-02, PARI-01 | `npm run test-ui` | ✅ complete |
| 03-03-01 | 03 | 3 | PERF-01, PARI-01, PARI-02 | `npm run compile` + `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-01|PARI-02"` | ✅ complete |
| 03-03-02 | 03 | 3 | PERF-01 | `npm run test-ui` | ✅ complete |
| 03-03-03 | 03 | 3 | PARI-01, PARI-02, PERF-01, PERF-02 | `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-0[12]"` | ✅ complete |

*Status legend: ✅ complete*

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off Criteria

- [x] Every phase requirement ID maps to runnable automated commands
- [x] Every Phase 03 task ID has an explicit verification command
- [x] Wave-level sampling cadence is explicit for waves 1, 2, and 3
- [x] Verification commands are non-watch and CI-safe
- [x] Full-suite gate is defined before phase verification handoff
- [x] `nyquist_compliant: true` and `wave_0_complete: true` set in frontmatter

**Approval:** Ready for Phase 03 verification execution (`$gsd-verify-work`)
