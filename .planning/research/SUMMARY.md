# Project Research Summary

**Project:** vscode-markdownlint Scoped Rule Configuration
**Domain:** Brownfield VS Code extension configuration and lint orchestration
**Researched:** 2026-03-06
**Confidence:** MEDIUM-HIGH

## Executive Summary

This project is an incremental evolution of an existing VS Code extension, not a greenfield rewrite. Research across stack, feature expectations, architecture, and pitfalls converges on one core direction: add path/glob-scoped rule overrides as a deterministic layer on top of the current global configuration behavior, with no regression to existing users.

The practical implementation pattern is to keep `extension.mjs` as the side-effect boundary and isolate scoped resolution into small pure helpers: normalize config shape, match scoped entries against normalized workspace-relative POSIX paths, then merge in declaration order so the last matching scoped entry wins per rule key. This should be reused in both editor lint and workspace lint flows to avoid behavior drift.

The highest delivery risks are precedence contract drift across config sources, path-basis mismatches across OS/workspace types, and performance regressions during on-type linting if matching/merging is recomputed too often. Mitigation is straightforward if phased correctly: lock precedence matrix early, centralize shared resolution logic, then validate parity/performance/trust boundaries before docs polish.

## Key Findings

### Recommended Stack

No stack pivot is needed. The recommended approach is to stay fully inside the current runtime/toolchain: VS Code extension host APIs, `markdownlint-cli2` config/lint pipeline, and JavaScript ESM with JSDoc typing conventions already used in this repository. This minimizes migration risk and preserves current release behavior.

Important implementation detail: avoid introducing a second glob dialect or heavy merge utilities. Deterministic ordered overlays are a better fit for requirements and reduce ambiguity when scoped rules overlap.

**Core technologies:**
- VS Code Extension API (`^1.97.0`): configuration, URI/workspace, diagnostics lifecycle - required for safe brownfield integration.
- `markdownlint-cli2@0.20.0`: source-of-truth config loading and lint engine - preserves parity with existing behavior.
- JavaScript ESM + JSDoc (`checkJs`): implementation surface in `extension.mjs` and helpers - fastest low-risk path for this repository.

### Expected Features

MVP must preserve current global-only config behavior while adding scoped rules that apply by file path, with deterministic ordering for overlapping matches. Users expect the same semantics regardless of config source (`markdownlint.config`, config file, extends chain) and lint mode (active document vs workspace lint).

**Must have (table stakes):**
- Backward-compatible global config behavior - no regressions for existing users.
- Glob-scoped rule blocks - enable per-path markdown rule policies.
- Deterministic precedence - last-listed matching scoped block wins.
- Config-source parity and graceful invalid-config fallback.
- Tests for overlap/order/no-match behavior.

**Should have (competitive):**
- Shared resolver parity between editor lint and workspace lint.
- Optional traceability (matched scopes/winning values) for supportability.
- Cross-platform path normalization correctness and fast config hot-reload.

**Defer (v2+):**
- Active-file "show effective config" command.
- Overlap/specificity advisory warnings.
- Additional UI affordances around rule provenance.

### Architecture Approach

Architecture research supports a side-effect boundary plus pure resolver pattern. Keep activation/events and VS Code integration in `extension.mjs`; introduce focused internal boundaries for config normalization, scoped matching, and ordered merge resolution; route both document and workspace lint paths through the same effective-config builder.

**Major components:**
1. Config ingestion/normalization: produce a stable model of global rules plus ordered scoped entries.
2. Scoped resolver pipeline: match normalized relative path and overlay matching entries deterministically.
3. Shared lint orchestration integration: feed one effective config into both `markdownlintWrapper` and `lintWorkspace`.

### Critical Pitfalls

1. **Precedence contract drift across config sources** - lock and test a precedence matrix before runtime wiring.
2. **Non-deterministic ordering of overlapping scoped blocks** - keep scoped entries as ordered lists, never unordered maps.
3. **Path basis mismatch across platforms/workspaces** - match against normalized workspace-relative POSIX paths only.
4. **Editor/workspace lint divergence** - enforce one shared resolver path for both flows.
5. **On-type performance regressions** - cache compiled scoped matchers/config generations with explicit invalidation.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Config Contract and Scoped Data Model
**Rationale:** Correctness contract must be explicit before integration work to avoid regressions.
**Delivers:** Scoped schema shape, precedence matrix, pure ordered merge implementation, contract unit tests.
**Addresses:** Backward compatibility, deterministic precedence, scoped block support.
**Avoids:** Precedence drift and non-deterministic ordering pitfalls.

### Phase 2: Runtime Integration and Path Matching Parity
**Rationale:** User-visible value arrives when resolver is wired into real lint flows.
**Delivers:** Shared effective-config builder used by `markdownlintWrapper` and `lintWorkspace`; canonical path normalization for matching; warning-based fallback for malformed scoped sections.
**Uses:** Existing VS Code API + `markdownlint-cli2` + current parser/path behavior.
**Implements:** Config resolution/orchestration layer from architecture research.

### Phase 3: Validation and Hardening (Performance + Trust + Cross-Platform)
**Rationale:** Brownfield extensions fail most often at runtime edges, not happy-path semantics.
**Delivers:** Parity integration tests, cross-platform path fixtures, on-type performance guardrails/caching, trusted/untrusted/virtual workspace regression coverage.
**Addresses:** Performance regressions, trust boundary regressions, OS/multi-root mismatch risks.

### Phase 4: UX, Docs, and Observability
**Rationale:** Precedence complexity needs clear user explanations to reduce support burden.
**Delivers:** Documentation updates with overlap examples, optional debug trace mode for matched scopes/winning values, release notes migration guidance.
**Addresses:** Opaque precedence UX and troubleshooting friction.

### Phase Ordering Rationale

- Phase 1 first because all later work depends on a locked precedence contract and stable scoped model.
- Phase 2 second because feature value is realized only when both lint paths share the same resolver behavior.
- Phase 3 before docs finalization to ensure published guidance reflects validated cross-platform/trust/performance behavior.
- Phase 4 last because observability/docs are most accurate after hardening findings are known.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2:** Confirm exact interoperability with existing matcher/parser behavior in this codebase (avoid dialect drift and URI/path edge regressions).
- **Phase 3:** Define measurable on-type latency budget and cache invalidation strategy for medium/large repositories.
- **Phase 3:** Validate trust/noImport behavior across desktop/web/virtual contexts for scoped configuration additions.

Phases with standard patterns (skip research-phase):
- **Phase 1:** Ordered overlay merge and contract/unit-test strategy are well established and already strongly specified.
- **Phase 4:** Documentation/examples and optional debug output patterns are straightforward once runtime behavior is fixed.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Strong fit with existing repo/tooling, but scoped matching details still require code-level validation in both bundles. |
| Features | HIGH | Requirements are explicit and prioritized; MVP boundaries are clear. |
| Architecture | HIGH | Brownfield-safe pattern is coherent and aligns with current extension structure. |
| Pitfalls | HIGH | Risks are concrete, phase-mapped, and directly testable. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- Matcher semantics gap: confirm the exact project-authoritative pattern parser and its edge behavior before finalizing scoped schema examples.
- Performance budget gap: establish acceptable on-type lint latency threshold and benchmark scenario in CI/local validation.
- Trust-mode gap: explicitly verify scoped config handling does not expand JS config execution in untrusted/virtual contexts.
- Workspace parity gap: add a required test asserting same effective rule outcome for document lint and workspace lint on identical files.

## Sources

### Primary (HIGH confidence)
- `.planning/PROJECT.md` - validated requirements, constraints, precedence intent.
- `.planning/research/FEATURES.md` - MVP/P1-P3 feature prioritization and dependency map.
- `.planning/research/ARCHITECTURE.md` - integration boundaries, data flow, and phase build order.
- `.planning/research/PITFALLS.md` - risk register, anti-patterns, and pitfall-to-phase mapping.

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md` - recommended stack continuity and "what not to add" guidance.
- `README.md` / `extension.mjs` references cited in research files - implementation-context corroboration pending direct code validation in planning/execution.

### Tertiary (LOW confidence)
- No external tertiary sources were required for this synthesis; unresolved items are implementation-validation gaps, not source-availability gaps.

---
*Research completed: 2026-03-06*
*Ready for roadmap: yes*
