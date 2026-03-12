---
phase: 4
slug: verification-and-adoption-documentation
status: execute-ready
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-11
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling and auditable requirement coverage.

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

## Wave-Ordered Sampling Cadence

### Wave 1 (`04-01`, `04-02`)

- After each task commit: run the task-scoped command listed in the matrix below.
- End-of-wave gate: `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui`.
- Documentation proof cadence: run `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|<non-file-editors>" README.md package.json` after each README/package update.

### Wave 2 (`04-03`)

- Task-level cadence: update validation/verification artifacts immediately after each recorded proof step.
- Final authoritative gate (single evidence block): `npm run compile`, `node --test test/scoped-config-test.mjs`, `npm run test-ui`, then docs proof grep.
- Max feedback latency target: 180 seconds for each automated check.

---

## Requirement-to-Plan/Task Matrix

| Requirement | Owning Plan Task(s) | Wave | Primary Evidence Command(s) | Sampling Cadence | Pass Criteria |
|-------------|----------------------|------|-----------------------------|------------------|---------------|
| TEST-01 | 04-01-01, 04-03-02 | 1, 2 | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|RESO-02|RESO-03|no-match"`; full gate unit run in 04-03 | Task commit + final gate | Explicit no-match/single-match/overlap precedence tests pass; no regression in full unit run |
| TEST-02 | 04-01-02, 04-01-03, 04-03-02 | 1, 2 | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-02|PARI-02|posix|drive|unc|outside-workspace"`; `npm run test-ui`; full gate run in 04-03 | Task commit + final gate | Path normalization scenarios pass in unit tests and extension-host parity remains green |
| DOCS-01 | 04-02-01, 04-03-03 | 1, 2 | `rg -n "markdownlint\\.config|scopes|last.*match|precedence" README.md`; docs proof grep during 04-03 | After docs edits + final gate | README language is explicit on ordering semantics and manual clarity check is signed off |
| DOCS-02 | 04-02-02, 04-03-03 | 1, 2 | `rg -n "MD007|\\*\\*/test/\\*\\.md|Effective|indent" README.md`; docs proof grep during 04-03 | After docs edits + final gate | Concrete MD007 scoped example and outcomes table remain present and readable |

---

## Plan Task Verification Map

| Task ID | Plan | Requirement Link | Automated Command | Artifact Updated | Status |
|---------|------|------------------|-------------------|------------------|--------|
| 04-01-01 | 04-01 | TEST-01 | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|RESO-02|RESO-03|no-match"` | test/scoped-config-test.mjs | ✅ complete |
| 04-01-02 | 04-01 | TEST-02 | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-02|PARI-02|posix|drive|unc|outside-workspace"` | test/scoped-config-test.mjs | ✅ complete |
| 04-01-03 | 04-01 | TEST-02 | `npm run test-ui` | test-ui/tests.cjs | ✅ complete |
| 04-02-01 | 04-02 | DOCS-01 | `rg -n "markdownlint\\.config|scopes|last.*match|precedence" README.md` | README.md | ✅ complete |
| 04-02-02 | 04-02 | DOCS-02 | `rg -n "MD007|\\*\\*/test/\\*\\.md|Effective|indent" README.md` | README.md | ✅ complete |
| 04-02-03 | 04-02 | DOCS-01, DOCS-02 | `rg -n "markdownlint\\.config|description|markdownDescription|non-file" package.json` + `npm run lint` | package.json | ✅ complete |
| 04-03-01 | 04-03 | TEST-01, TEST-02, DOCS-01, DOCS-02 | `rg -n "TEST-01|TEST-02|DOCS-01|DOCS-02|04-01|04-02|04-03" .planning/phases/04-verification-and-adoption-documentation/04-VALIDATION.md` | 04-VALIDATION.md | ⬜ planned |
| 04-03-02 | 04-03 | TEST-01, TEST-02, DOCS-01, DOCS-02 | `npm run compile`; `node --test test/scoped-config-test.mjs`; `npm run test-ui`; `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|precedence" README.md package.json` | 04-VERIFICATION.md | ⬜ planned |
| 04-03-03 | 04-03 | DOCS-01, DOCS-02 | `rg -n "manual|DOCS-01|DOCS-02|MD007|outcome" .planning/phases/04-verification-and-adoption-documentation/04-VERIFICATION.md` | 04-VERIFICATION.md | ⬜ planned |

Status legend: ⬜ planned · ✅ complete · ❌ failed · ⚠️ flaky

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Final Gate Contract (`04-03-02`)

The release-evidence block in `04-VERIFICATION.md` must include:

1. Timestamped execution for `npm run compile`.
2. Timestamped execution for `node --test test/scoped-config-test.mjs`.
3. Timestamped execution for `npm run test-ui`.
4. Timestamped docs proof check: `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|precedence" README.md package.json`.
5. Explicit note distinguishing phase-impacting failures from unrelated deferred items.

If an unrelated baseline issue appears, record it as deferred with rationale and keep plan scope bounded.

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
- [x] Requirement matrix maps TEST-01, TEST-02, DOCS-01, DOCS-02 to 04-01/04-02/04-03 task IDs and commands

**Approval:** pending
