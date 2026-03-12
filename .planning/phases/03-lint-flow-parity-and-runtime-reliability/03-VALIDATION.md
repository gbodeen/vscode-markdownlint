---
phase: 03
slug: lint-flow-parity-and-runtime-reliability
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-11
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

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

## Sampling Rate

- **After every task commit:** Run `npm run compile && node --test test/scoped-config-test.mjs --test-name-pattern "PARI|PERF"`
- **After every plan wave:** Run `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui`
- **Before `$gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 90 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | PARI-01 | integration | `npm run test-ui` | ✅ | ⬜ pending |
| 03-01-02 | 01 | 1 | PARI-02 | unit | `node --test test/scoped-config-test.mjs` | ✅ | ⬜ pending |
| 03-02-01 | 02 | 2 | PERF-02 | integration | `npm run test-ui` | ✅ | ⬜ pending |
| 03-03-01 | 03 | 2 | PERF-01 | integration | `npm run test-ui` | ✅ | ⬜ pending |
| 03-03-02 | 03 | 2 | PARI-01, PARI-02, PERF-01, PERF-02 | compile + integration | `npm run compile && npm run test-ui` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
