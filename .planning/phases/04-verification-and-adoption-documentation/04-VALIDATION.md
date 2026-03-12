---
phase: 4
slug: verification-and-adoption-documentation
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-11
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node test runner (`node:test`) + VS Code extension-host integration harness |
| **Config file** | none |
| **Quick run command** | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|TEST-02|RESO-02|RESO-03|no-match|PARI-02"` |
| **Full suite command** | `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui` |
| **Estimated runtime** | ~180 seconds |

---

## Sampling Rate

- **After every task commit:** Run `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|TEST-02|RESO-02|RESO-03|no-match|PARI-02"`
- **After every plan wave:** Run `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui`
- **Before `$gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 180 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | TEST-01 | unit | `node --test test/scoped-config-test.mjs --test-name-pattern "RESO-02|RESO-03|no-match|TEST-01"` | ✅ | ⬜ pending |
| 04-01-02 | 01 | 1 | TEST-02 | unit | `node --test test/scoped-config-test.mjs --test-name-pattern "PARI-02|TEST-02|posix"` | ✅ | ⬜ pending |
| 04-02-01 | 02 | 1 | DOCS-01 | docs lint | `npm run lint` | ✅ | ⬜ pending |
| 04-02-02 | 02 | 1 | DOCS-02 | docs proof | `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|<non-file-editors>" README.md package.json` | ✅ | ⬜ pending |
| 04-03-01 | 03 | 2 | TEST-01, TEST-02, DOCS-01, DOCS-02 | integration gate | `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| README narrative clarity for precedence ordering semantics | DOCS-01 | Automated lint/proof checks cannot judge ambiguity | Review `README.md` scoped config section and confirm ordering semantics are explicit and compatibility-first |
| MD007 outcomes table readability and expected-result correctness | DOCS-02 | `rg` presence checks do not verify table interpretability | Confirm table includes at least one non-test file and one `**/test/*.md`-matching file with correct final `MD007.indent` values |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
