---
phase: 2
slug: deterministic-path-based-rule-resolution
status: ready
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-11
updated: 2026-03-11
---

# Phase 2 - Validation Strategy

> Execution-ready validation contract for deterministic path-based scoped rule resolution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node test runner (`node --test`) + VS Code integration tests (`@vscode/test-electron`) |
| **Unit command** | `node --test test/scoped-config-test.mjs` |
| **Integration command** | `npm run test-ui` |
| **Compile command** | `npm run compile` |
| **Repository gate** | `npm run lint` |
| **Estimated runtime** | 4-8 minutes (UI tests dominate runtime) |

---

## Sampling Cadence

- **After resolver implementation changes (02-01 tasks):** `npm run compile && node --test test/scoped-config-test.mjs`
- **After resolver unit-test additions (02-02 tasks):** `node --test test/scoped-config-test.mjs`
- **After integration flow updates (02-03 tasks 1-2):** `npm run test-ui`
- **After validation-doc updates (02-03 task 3):** `npm run lint`
- **Before phase closeout / verify-work:** `node --test test/scoped-config-test.mjs && npm run test-ui && npm run compile && npm run lint`

---

## Per-Task Verification Map

| Task ID | Plan Task | Requirement IDs | Validation Command(s) | Artifacts | Status |
|---------|-----------|-----------------|------------------------|-----------|--------|
| 02-01-T1 | Plan 01 Task 1: ordered scoped parsing + path matching | RESO-01 | `npm run compile` | `extension.mjs` | ✅ complete |
| 02-01-T2 | Plan 01 Task 2: deterministic overlay precedence semantics | RESO-02, RESO-03 | `npm run compile` | `extension.mjs` | ✅ complete |
| 02-01-T3 | Plan 01 Task 3: callsite wiring + fallback/warning preservation | RESO-04 | `npm run compile` | `extension.mjs` | ✅ complete |
| 02-02-T1 | Plan 02 Task 1: runtime-aligned resolver helper extraction | RESO-01, RESO-04 | `node --test test/scoped-config-test.mjs` | `test/scoped-config-test.mjs` | ✅ complete |
| 02-02-T2 | Plan 02 Task 2: precedence matrix tests (`RESO-01/02/03`) | RESO-01, RESO-02, RESO-03 | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-0[123]\"` | `test/scoped-config-test.mjs` | ✅ complete |
| 02-02-T3 | Plan 02 Task 3: fallback/non-file preservation tests | RESO-04 | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-04|no-match|non-file\"` | `test/scoped-config-test.mjs` | ✅ complete |
| 02-03-T1 | Plan 03 Task 1: integration scenario for overlapping scoped precedence | RESO-01, RESO-02, RESO-03, RESO-04 | `npm run test-ui` | `test-ui/tests.cjs` | ✅ complete |
| 02-03-T2 | Plan 03 Task 2: runtime `markdownlint.config` mutation resilience | RESO-01, RESO-02, RESO-03 | `npm run test-ui` | `test-ui/tests.cjs` | ✅ complete |
| 02-03-T3 | Plan 03 Task 3: phase validation strategy artifact | RESO-01, RESO-02, RESO-03, RESO-04 | `npm run lint` | `.planning/phases/02-deterministic-path-based-rule-resolution/02-VALIDATION.md` | ✅ complete |

*Status: ✅ complete · ⬜ pending · ❌ failing*

---

## Requirement Traceability

| Requirement ID | Verification Evidence | Primary Command(s) | Source Plans |
|----------------|------------------------|--------------------|--------------|
| RESO-01 | All matching file scopes are applied in deterministic sequence | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-01\"`, `npm run test-ui` | 02-01, 02-02, 02-03 |
| RESO-02 | Global-vs-scoped collision resolved by deterministic winner semantics | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-02\"`, `npm run test-ui` | 02-01, 02-02, 02-03 |
| RESO-03 | Overlapping scoped collisions resolve to deterministic last-winner behavior | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-03\"`, `npm run test-ui` | 02-01, 02-02, 02-03 |
| RESO-04 | Non-overridden globals/fallback paths remain intact, including non-file behavior | `node --test test/scoped-config-test.mjs --test-name-pattern \"RESO-04|no-match|non-file\"`, `npm run test-ui` | 02-01, 02-02, 02-03 |

---

## Manual-Only Checks

| Behavior | Requirement | Why Manual | Instructions |
|----------|-------------|------------|--------------|
| Output-channel warning readability for malformed scoped entries | RESO-04 | Message usefulness/actionability is subjective | Apply malformed `markdownlint.config.scopes` entry, trigger lint, confirm warning text is actionable and non-fatal |

---

## Validation Sign-Off

- [x] Every plan task (02-01/02/02/02-03) has explicit command coverage
- [x] RESO-01 through RESO-04 are traceable to runnable checks
- [x] Compile, unit, integration, and lint gates are all represented
- [x] Validation commands are non-watch and executable in CI/local shells
- [x] Nyquist frontmatter fields are complete (`nyquist_compliant: true`, `wave_0_complete: true`)

**Approval:** ready for verify-work and phase closeout automation.
