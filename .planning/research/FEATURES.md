# Feature Research

**Domain:** VS Code Markdown linting extension (path/glob-scoped rule configuration)
**Researched:** 2026-03-06
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Backward-compatible global config behavior | Existing users expect current `.markdownlint*` and `markdownlint.config` behavior to keep working unchanged | MEDIUM | Must preserve current `getConfig` merge behavior when no scoped rules are present |
| Glob-scoped rule blocks in config | Teams commonly need different Markdown rules for docs/tests/changelogs | MEDIUM | Add scoped rules format alongside current global rule object, not as a replacement |
| Per-document path matching for active editor lint | Rule application must reflect the current file path during on-type/on-save linting | MEDIUM | Integrate matching into `markdownlintWrapper` flow before `markdownlintCli2` call |
| Deterministic precedence for overlapping matches | Users need predictable outcomes when multiple globs match a file | LOW | Last-listed matching scoped block wins over earlier matches and global defaults |
| Configuration source parity | Users expect same behavior whether config comes from files, `configFile`, or VS Code settings | HIGH | Must work across `markdownlint.config`, `.markdownlint*`, `.markdownlint-cli2*`, and `markdownlint.configFile` |
| Non-disruptive failure handling | Editor lint should degrade gracefully if scoped config is invalid | MEDIUM | Continue linting with safe fallback and log actionable errors to output channel |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Shared resolver for editor lint and workspace lint | Eliminates "works in editor but not in CI-like workspace lint" confusion | HIGH | Reuse same scoped-rule merge logic in both `markdownlintWrapper` and `lintWorkspace` paths |
| Resolution traceability (matched globs + winning rules) | Speeds debugging for complex mono-repo configs | MEDIUM | Optional output-channel diagnostics showing applied scoped blocks for a document |
| Path normalization correctness across platforms | Reduces Windows/UNC edge-case mis-matches that are hard to diagnose | MEDIUM | Build on existing `posixPath`/`FsWrapper` normalization behavior |
| Hot-reload responsiveness for scoped config edits | Improves UX by reflecting config changes immediately | LOW | Keep existing config watcher behavior and ensure scoped rules trigger full re-lint |
| Workspace trust-safe operation | Avoids introducing new security regressions while expanding config capability | MEDIUM | Keep scoped resolution data-only; do not expand JS import surface beyond existing trust model |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| New custom glob dialect for scoped rules | Users may ask for richer pattern syntax | Creates mismatch with existing matcher behavior and documentation; higher support burden | Reuse existing matcher semantics already used by current workspace glob flow |
| First-match-wins precedence | Seems intuitive for ordered lists | Conflicts with requested behavior and makes later overrides impossible | Use last-listed matching block wins with explicit docs/examples |
| Executable per-path rule logic (JS callbacks) | Maximum flexibility appeal | Security/trust complexity and nondeterministic behavior in editor runtime | Keep scoped config declarative (JSON/YAML/object only) |
| Automatic config rewriting/migration | Convenience for users | Risky edits to user files and noisy diffs in repos | Provide docs/schema examples and optional command guidance only |

## Feature Dependencies

```text
[Scoped ruleset schema]
    └──requires──> [Config ingestion + normalization]
                       └──requires──> [Backward-compatible global config merge]

[Per-document path matching]
    └──requires──> [Path normalization (workspace URI -> posix path)]

[Deterministic precedence resolver]
    └──requires──> [Ordered evaluation of matching scoped blocks]

[Workspace lint parity]
    └──requires──> [Shared scoped-rule resolver used by editor + lintWorkspace]

[Resolution trace output] ──enhances──> [Supportability of precedence/match issues]

[Custom glob dialect] ──conflicts──> [Existing matcher/parser contract]
```

### Dependency Notes

- **Scoped ruleset schema requires config ingestion + normalization:** Scoped blocks must be merged from current configuration entry points before lint invocation.
- **Per-document path matching requires path normalization:** Matching correctness depends on stable path representation across file schemes and platforms.
- **Deterministic precedence resolver requires ordered evaluation:** Merge order must be stable so the last matching block reliably wins.
- **Workspace lint parity requires shared resolver:** Divergent code paths for editor and workspace linting would create inconsistent results.
- **Custom glob dialect conflicts with existing matcher/parser contract:** A second dialect increases ambiguity and maintenance cost.

## MVP Definition

### Launch With (v1)

Minimum viable product - what's needed to validate the concept.

- [ ] Scoped rule block support alongside existing global config.
- [ ] Per-document glob matching using current path/matcher behavior.
- [ ] Deterministic precedence: last-listed matching scoped block wins.
- [ ] Full backward compatibility for global-only configurations.
- [ ] Safe fallback/logging on invalid scoped configuration.
- [ ] Automated coverage for precedence, overlap, and no-match scenarios.

### Add After Validation (v1.x)

Features to add once core is working.

- [ ] Shared resolver parity for `markdownlint.lintWorkspace` and editor linting.
- [ ] Output-channel trace mode to inspect matched globs and winning rule values.
- [ ] Schema/docs updates with scoped examples for `.markdownlint*` and VS Code settings.
- [ ] Performance tuning (cache match results by document path + config generation).

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Command to preview effective config for the active file.
- [ ] Optional warning for overlapping scoped blocks with identical specificity.
- [ ] UI affordance for "why this rule value" in quick-fix/help flows.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Backward-compatible global behavior | HIGH | MEDIUM | P1 |
| Scoped rule block support | HIGH | MEDIUM | P1 |
| Per-document glob matching | HIGH | MEDIUM | P1 |
| Deterministic precedence (last match wins) | HIGH | LOW | P1 |
| Invalid-config fallback + logging | HIGH | MEDIUM | P1 |
| Tests for overlap/order/no-match behavior | HIGH | MEDIUM | P1 |
| Workspace/editor parity resolver | HIGH | HIGH | P2 |
| Resolution trace output | MEDIUM | MEDIUM | P2 |
| Performance caching for repeated matches | MEDIUM | MEDIUM | P2 |
| Active-file effective-config command | MEDIUM | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Competitor A | Competitor B | Our Approach |
|---------|--------------|--------------|--------------|
| File-pattern scoped lint config | ESLint VS Code workflows commonly support `overrides` by glob | markdownlint-cli2 supports configuration layering and glob-driven file targeting | Add explicit scoped rule blocks for per-file rule values inside this extension's config flow |
| Deterministic precedence model | ESLint override order is explicit in config arrays | markdownlint workflows rely on config-file precedence and location | Use explicit last-listed matching block precedence, documented with examples |
| Editor/runtime observability | Some linters expose debug traces via output logs | Many Markdown tools expose limited per-file resolution detail | Provide optional trace output for matched scoped blocks and resolved values |
| Workspace/editor parity | Some ecosystems diverge between editor and CLI behavior | markdownlint-cli2 is often run separately from editor integration | Keep one resolver strategy reused by both live lint and workspace lint command |

## Sources

- `.planning/PROJECT.md` (scoped-rule requirements, precedence, constraints)
- `README.md` sections: Use, Configure, `markdownlint.config`, `markdownlint.configFile`, `markdownlint.lintWorkspaceGlobs`
- `.planning/codebase/ARCHITECTURE.md` (current lint orchestration and data flow)
- `extension.mjs` (`getConfig`, `markdownlintWrapper`, `lintWorkspace`, `FsWrapper`, path normalization behaviors)

---
*Feature research for: path/glob-scoped markdownlint rule configuration in VS Code extension context*
*Researched: 2026-03-06*
