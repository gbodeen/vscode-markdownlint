# Phase 4: Verification and Adoption Documentation - Research

**Date:** 2026-03-11  
**Phase:** 4  
**Requirements:** TEST-01, TEST-02, DOCS-01, DOCS-02

## Research Objective

Answer: "What do I need to know to PLAN this phase well?"

For Phase 4, that means: close verification evidence gaps and publish concise adoption guidance without expanding runtime behavior.

## Inputs Reviewed

- `.planning/phases/04-verification-and-adoption-documentation/04-CONTEXT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/STATE.md`
- `.planning/ROADMAP.md`
- `README.md`
- `test/scoped-config-test.mjs`
- `test-ui/tests.cjs`
- `package.json`

## Baseline Findings (What Is True Today)

1. Verification infrastructure is already strong and green:
- `npm run compile` passes.
- `node --test test/scoped-config-test.mjs --test-name-pattern "RESO-02|RESO-03|no-match|PARI-02"` passes.
- `npm run test-ui` passes.
2. Existing automated coverage already includes most TEST-01/TEST-02 scenarios:
- Precedence: single-match (`[RESO-02]`), overlapping-match (`[RESO-03]`), no-match (`[RESO-04][no-match]`) in `test/scoped-config-test.mjs`.
- Cross-platform normalization: Windows drive, Windows UNC, outside-workspace fallback (`[PARI-02]` variants) in `test/scoped-config-test.mjs`.
- Editor/workspace parity behavior is already exercised in unit and UI layers (`[PARI-01]` tests plus `scopedConfigPathPrecedence` in `test-ui/tests.cjs`).
3. README scoped-config docs are present but incomplete for Phase 4:
- `README.md` describes `scopes` format and malformed-entry behavior.
- It does not yet explicitly document last-match ordering semantics for overlapping selectors.
- It does not include the required concrete `MD007` override example with `**/test/*.md` and expected outcomes.
4. `package.json` `markdownlint.config` descriptions are compatibility-focused today; they should be aligned with final README wording on precedence semantics while staying concise.
5. Phase context decisions narrow scope:
- Keep outputs compact and audit-friendly.
- Use README as primary docs surface.
- No runtime feature work, no migration/troubleshooting/changelog expansion.

## Reusable Assets

| Asset | Reuse in Phase 4 plan |
|---|---|
| `test/scoped-config-test.mjs` helper extraction pattern (`loadScopedConfigHelpers`, `loadScopedPathHelpers`) | Add small requirement-focused assertions without touching runtime code |
| Existing precedence tests (`[RESO-02]`, `[RESO-03]`, `[RESO-04][no-match]`) | Reuse as direct TEST-01 evidence and/or add thin explicit TEST-01 wrappers |
| Existing normalization tests (`[PARI-02]` drive/UNC/outside-workspace) | Reuse as TEST-02 evidence; optionally add explicit POSIX-norm path case to remove ambiguity |
| `test-ui/tests.cjs` (`scopedConfigPathPrecedence`) | Keep parity evidence implicit per context decision; no dedicated new parity artifact required |
| `README.md` `### markdownlint.config` section | Primary destination for DOCS-01 and DOCS-02 content |
| `package.json` `contributes.configuration.properties.markdownlint.config` | Concise semantic alignment with README guidance |

## Requirement Gap Analysis

| Requirement | Current evidence | Gap to close in planning |
|---|---|---|
| TEST-01 | Unit coverage exists for no-match, single-match, overlapping-match precedence scenarios | Make traceability explicit in phase validation docs; optionally add explicit `[TEST-01]` test names to reduce audit ambiguity |
| TEST-02 | Unit coverage exists for Windows drive, UNC, and outside-workspace fallback; parity checks exist | Add one explicit POSIX normalization/parity assertion for complete scenario matrix clarity |
| DOCS-01 | README documents format and malformed-scope behavior | Add explicit ordering semantics and precedence explanation in `README.md` |
| DOCS-02 | No concrete MD007 + `**/test/*.md` example with expected outcomes | Add concrete config snippet and outcome table in `README.md` |

## Standard Stack

Use existing project stack only; no new dependencies.

- Unit tests: `node:test` in `test/scoped-config-test.mjs`
- Extension-host tests: `test-ui/tests.cjs` via `npm run test-ui`
- Docs surfaces: `README.md`, `package.json` setting descriptions
- Existing build/test scripts in `package.json`

## Architecture Patterns

## 1) Verification-First, Runtime-Frozen

Treat Phase 4 as evidence and documentation hardening:
- Prefer test additions/renames in `test/scoped-config-test.mjs` over runtime edits.
- Keep `extension.mjs` unchanged unless a test reveals a real scoped-config contract defect.

## 2) Canonical Scenario Matrix per Requirement

Capture one explicit matrix in validation docs and map each row to an automated check:
- TEST-01: no-match, single-match, overlapping-match.
- TEST-02: POSIX path, Windows drive-letter normalization, Windows UNC normalization, outside-workspace fallback.

This removes ambiguity without requiring large new test suites.

## 3) Single-Source Adoption Guidance

Author precedence semantics once in `README.md` and mirror a concise version in `package.json`:
- README is the normative explanation surface.
- `package.json` should remain short but semantically consistent (especially last-match precedence and `<non-file-editors>` behavior).

## 4) One Authoritative Final Evidence Run

Per phase context, produce one release evidence block at the end (not fragmented partial proofs):
- compile + unit + UI pass evidence
- docs proof checks for required MD007 example and ordering text
- defer unrelated pre-existing failures if they do not affect scoped-config verification/docs outcomes

## Don't Hand-Roll

- Do not add new runtime features, commands, settings, or configuration dialects.
- Do not create a separate docs site/page for this phase; keep primary guidance in `README.md`.
- Do not introduce strict requirement-ID-in-test-name policy as a process change (optional tags are fine).
- Do not rework existing parity architecture; Phase 4 should consume current behavior and prove/document it.

## Common Pitfalls

1. Expanding scope into runtime refactors because tests already exist and "it is easy to tweak."
2. Updating README but leaving `package.json` descriptions semantically inconsistent.
3. Treating current tests as sufficient without writing a requirement-to-test mapping artifact.
4. Missing the required `MD007` + `**/test/*.md` outcomes table and shipping only a prose example.
5. Running only partial checks and skipping the final authoritative gate evidence.

## Code Examples

### README example shape for DOCS-02

```json
{
  "markdownlint.config": {
    "MD007": { "indent": 2 },
    "scopes": {
      "**/test/*.md": {
        "MD007": { "indent": 4 }
      }
    }
  }
}
```

Expected outcomes table to include in README:

| File path | Matching selectors | Effective `MD007.indent` |
|---|---|---|
| `docs/guide.md` | none | `2` |
| `unit/test/cases.md` | `**/test/*.md` | `4` |

### Unit test naming pattern (optional but recommended)

```js
test("[TEST-01][single-match] scoped override beats global for one matching selector", ...);
test("[TEST-02][posix-path] resolves workspace-relative POSIX path deterministically", ...);
```

## Recommended Plan Decomposition

## Plan 04-01: Verification Matrix Finalization (Tests Only)

Scope:
- `test/scoped-config-test.mjs`
- Optional minimal touch in `test-ui/tests.cjs` only if additional parity evidence is needed

Actions:
1. Map TEST-01 scenarios to existing tests; add explicit missing case(s) only.
2. Add explicit POSIX normalization case to complete TEST-02 matrix.
3. Keep runtime untouched.

Suggested commands:
- `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|TEST-02|RESO-02|RESO-03|no-match|PARI-02"`
- `npm run test-ui`

## Plan 04-02: Adoption Documentation

Scope:
- `README.md`
- `package.json`

Actions:
1. In `README.md` `### markdownlint.config`, add explicit ordering/precedence semantics.
2. Add required concrete MD007 override example with `**/test/*.md` and an outcomes table.
3. Align `package.json` `markdownDescription`/`description` wording with README semantics.

Suggested commands:
- `npm run lint`
- `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|<non-file-editors>" README.md package.json`

## Plan 04-03: Validation + Verification Artifacts

Scope:
- `.planning/phases/04-verification-and-adoption-documentation/04-VALIDATION.md`
- `.planning/phases/04-verification-and-adoption-documentation/04-VERIFICATION.md`

Actions:
1. Build requirement-to-check matrix for TEST-01/TEST-02/DOCS-01/DOCS-02.
2. Record one final authoritative gate run and docs proof output.
3. Mark any unrelated pre-existing failures as deferred only if not phase-impacting.

Suggested final gate:
- `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui`
- `npm run lint` (or scoped markdown/docs lint evidence if unrelated baseline lint is deferred)

## Validation Architecture Inputs (For Planner)

| Layer | Goal | Command |
|---|---|---|
| Unit targeted loop | Fast validation of TEST-01/TEST-02 matrix during edits | `node --test test/scoped-config-test.mjs --test-name-pattern "TEST-01|TEST-02|RESO-02|RESO-03|no-match|PARI-02"` |
| UI parity regression check | Ensure docs/test changes did not destabilize integration behavior | `npm run test-ui` |
| Build sanity | Ensure extension bundles remain valid while phase work lands | `npm run compile` |
| Documentation proof | Verify required terms/example are present | `rg -n "MD007|\\*\\*/test/\\*\\.md|last.*match|<non-file-editors>" README.md package.json` |
| Final release evidence | One authoritative phase gate output | `npm run compile && node --test test/scoped-config-test.mjs && npm run test-ui` |

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Requirement audit rejects "implicit" coverage mapping | Phase appears incomplete despite passing tests | Add explicit matrix + optional `[TEST-01]/[TEST-02]` test tags |
| Docs wording drifts between README and setting metadata | User confusion on precedence behavior | Update `README.md` first, then mirror concise semantics in `package.json` |
| Unrelated baseline failures appear during final gate | Verification noise and churn | Follow phase context: defer unrelated failures unless they affect scoped verification/docs |
| Scope creep into runtime logic | Missed milestone and unstable late changes | Keep runtime-frozen rule; Phase 4 focuses on tests/docs/evidence artifacts |

## Plan-Readiness Checklist

- [x] Reusable verification/doc assets identified
- [x] Requirement-level gaps are concrete and file-scoped
- [x] Risks and mitigations are phase-bounded
- [x] Plan decomposition is actionable without runtime expansion
- [x] Validation architecture inputs include concrete commands

## Confidence

**Overall:** HIGH. Phase 4 is primarily evidence packaging and documentation completion; the implementation risk is low if planning stays runtime-frozen and requirement-mapped.

## RESEARCH COMPLETE
