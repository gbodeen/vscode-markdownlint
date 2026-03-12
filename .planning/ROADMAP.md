# Roadmap: vscode-markdownlint Scoped Rule Configuration

## Overview

This roadmap delivers path-aware markdownlint rule overrides without breaking existing global configuration behavior. Work is sequenced to establish a safe scoped config contract first, then deterministic per-path rule resolution, then runtime parity/performance hardening, and finally verification and user guidance so teams can adopt the feature confidently.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Config Compatibility and Scoped Schema** - Preserve global behavior while adding valid glob-scoped ruleset structure. (completed 2026-03-07)
- [x] **Phase 2: Deterministic Path-Based Rule Resolution** - Resolve effective rules by applying all matching scopes with stable last-match precedence. (completed 2026-03-11)
- [x] **Phase 3: Lint Flow Parity and Runtime Reliability** - Ensure editor/workspace parity, normalized path behavior, and responsive linting under config changes. (completed 2026-03-12)
- [x] **Phase 4: Verification and Adoption Documentation** - Prove behavior through automated coverage and publish clear precedence examples. (completed 2026-03-12)

## Phase Details

### Phase 1: Config Compatibility and Scoped Schema
**Goal**: Users can add scoped rule configuration to existing markdownlint configs without breaking legacy global-only behavior.
**Depends on**: Nothing (first phase)
**Requirements**: CONF-01, CONF-02, CONF-03, CONF-04
**Success Criteria** (what must be TRUE):
  1. A global-only config produces the same lint outcomes as before the feature.
  2. A config can include both global rules and glob-scoped rulesets in one file and load successfully.
  3. Scoped matching uses the project-authoritative parser/matcher behavior for glob evaluation.
  4. Malformed scoped entries do not crash linting and are surfaced as non-fatal warnings.
**Plans**: TBD

### Phase 2: Deterministic Path-Based Rule Resolution
**Goal**: Users get one predictable effective rule set for any Markdown file path based on ordered matching scopes.
**Depends on**: Phase 1
**Requirements**: RESO-01, RESO-02, RESO-03, RESO-04
**Success Criteria** (what must be TRUE):
  1. For a given file path, every matching scoped ruleset contributes to resolution.
  2. If a rule is defined globally and in matching scopes, the last-listed matching scoped value is used.
  3. If multiple matching scopes define the same rule, the last-listed matching scope wins.
  4. Global rules that are not overridden by matching scopes remain active.
**Plans**: TBD

### Phase 3: Lint Flow Parity and Runtime Reliability
**Goal**: Scoped resolution behaves consistently across lint entry points and remains responsive during normal editing workflows.
**Depends on**: Phase 2
**Requirements**: PARI-01, PARI-02, PERF-01, PERF-02
**Success Criteria** (what must be TRUE):
  1. The same file resolves to the same effective rules in active-document linting and workspace linting.
  2. Scoped matching uses normalized workspace-relative paths and yields consistent results across supported platforms.
  3. Config edits invalidate prior resolution state so re-linting reflects the latest scoped values without stale carryover.
  4. On-type linting remains responsive with scoped resolution enabled.
**Plans**: TBD

### Phase 4: Verification and Adoption Documentation
**Goal**: Maintainers and users can verify correctness and understand exactly how scoped precedence behaves in practice.
**Depends on**: Phase 3
**Requirements**: TEST-01, TEST-02, DOCS-01, DOCS-02
**Success Criteria** (what must be TRUE):
  1. Automated tests pass for no-match, single-match, and overlapping-match precedence scenarios.
  2. Automated tests pass for path normalization and parity scenarios, including cross-platform path forms.
  3. Documentation clearly explains scoped config format, ordering semantics, and precedence behavior.
  4. Documentation includes a concrete `MD007` override example using `**/test/*.md` with expected outcome.
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Config Compatibility and Scoped Schema | 2/2 | Complete   | 2026-03-07 |
| 2. Deterministic Path-Based Rule Resolution | 3/3 | Complete | 2026-03-11 |
| 3. Lint Flow Parity and Runtime Reliability | 3/3 | Complete | 2026-03-12 |
| 4. Verification and Adoption Documentation | 3/3 | Complete   | 2026-03-12 |
