---
phase: 1
slug: config-compatibility-and-scoped-schema
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-06
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node test runner (`node --test`) + VS Code integration tests (`@vscode/test-electron`) |
| **Config file** | none (script-driven via `package.json`) |
| **Quick run command** | `node --test test/*.mjs` |
| **Full suite command** | `npm test && npm run test-ui` |
| **Estimated runtime** | ~180 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/*.mjs`
- **After every plan wave:** Run `npm test && npm run test-ui`
- **Before `$gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 180 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 1 | CONF-01 | integration | `npm run test-ui` | ✅ | ⬜ pending |
| 1-01-02 | 01 | 1 | CONF-02 | unit + integration | `node --test test/*.mjs && npm run test-ui` | ✅ | ⬜ pending |
| 1-01-03 | 01 | 1 | CONF-03 | unit | `node --test test/*.mjs` | ✅ | ⬜ pending |
| 1-01-04 | 01 | 1 | CONF-04 | unit + integration | `node --test test/*.mjs && npm run test-ui` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `test/scoped-config-test.mjs` — unit stubs for CONF-01/02/03/04
- [ ] `test-ui/tests.cjs` scoped-config scenarios — integration stubs for CONF-01/02/04
- [ ] Existing infrastructure covers framework/runtime needs (no new test framework install required)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Output-channel warning clarity for malformed `scopes` entries | CONF-04 | Message usefulness is subjective | Enable an invalid scope entry, trigger lint, verify warning is actionable and non-spammy |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 180s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
