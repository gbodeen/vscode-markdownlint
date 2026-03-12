# Requirements: vscode-markdownlint Scoped Rule Configuration

**Defined:** 2026-03-06
**Core Value:** Allow teams to enforce the right Markdown style per file context without breaking existing configurations or making rule resolution unpredictable.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Configuration Model

- [x] **CONF-01**: User can keep existing global rule configuration format with no behavior change
- [x] **CONF-02**: User can define glob-scoped rulesets alongside global rules in the same config
- [x] **CONF-03**: Glob-scoped rules are evaluated using the project's current parser/matcher behavior
- [x] **CONF-04**: Malformed glob-scoped entries are ignored safely and surfaced as non-fatal warnings

### Rule Resolution

- [x] **RESO-01**: For a given Markdown file path, all matching glob-scoped rulesets are applied
- [x] **RESO-02**: If a rule exists in global config and matching glob-scoped rulesets, the last-listed matching glob value overrides
- [x] **RESO-03**: If multiple matching glob-scoped rulesets define the same rule, the last-listed matching glob value wins
- [x] **RESO-04**: Global rules not overridden by matching glob-scoped rulesets remain effective

### Linting Parity

- [x] **PARI-01**: Effective rule resolution for a file is identical between active-document linting and workspace linting
- [x] **PARI-02**: Matching uses normalized workspace-relative paths so behavior is consistent across supported platforms

### Reliability and Performance

- [x] **PERF-01**: Scoped rule resolution does not introduce noticeable on-type lint responsiveness regressions
- [x] **PERF-02**: Config changes invalidate cached resolution state and prevent stale rule application

### Verification and Documentation

- [x] **TEST-01**: Automated tests cover no-match, single-match, and overlapping-match precedence scenarios
- [x] **TEST-02**: Automated tests cover path normalization/parity scenarios (including cross-platform path forms)
- [x] **DOCS-01**: User documentation includes glob-scoped config format, ordering semantics, and precedence examples
- [x] **DOCS-02**: Documentation includes concrete example where global `MD007` is overridden by `**/test/*.md` for matching files

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Diagnostics and Tooling

- **TOOL-01**: User can inspect the effective resolved rule set for the active file from a command
- **TOOL-02**: User can optionally enable warnings for overlapping glob patterns that redefine the same rule

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Replacing or removing existing global rule configuration | Backward compatibility is a hard requirement |
| Introducing a new custom glob dialect | Existing matcher behavior is required for consistency |
| Changing markdownlint rule semantics beyond per-file rule selection | This milestone is about config scoping and precedence only |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CONF-01 | Phase 1 | Complete |
| CONF-02 | Phase 1 | Complete |
| CONF-03 | Phase 1 | Complete |
| CONF-04 | Phase 1 | Complete |
| RESO-01 | Phase 2 | Complete |
| RESO-02 | Phase 2 | Complete |
| RESO-03 | Phase 2 | Complete |
| RESO-04 | Phase 2 | Complete |
| PARI-01 | Phase 3 | Complete |
| PARI-02 | Phase 3 | Complete |
| PERF-01 | Phase 3 | Complete |
| PERF-02 | Phase 3 | Complete |
| TEST-01 | Phase 4 | Complete |
| TEST-02 | Phase 4 | Complete |
| DOCS-01 | Phase 4 | Complete |
| DOCS-02 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 16 total
- Mapped to phases: 16
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-06*
*Last updated: 2026-03-06 after roadmap creation*
