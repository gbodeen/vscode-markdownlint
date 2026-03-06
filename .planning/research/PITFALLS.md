# Pitfalls Research

**Domain:** Brownfield VS Code lint extension config evolution (glob/path-scoped markdownlint rules + deterministic precedence)
**Researched:** 2026-03-06
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Precedence Contract Drift Across Config Sources

**What goes wrong:**
Scoped overrides are merged in a way that changes existing precedence behavior between `.markdownlint-cli2.*`, `.markdownlint.*`, `markdownlint.config`, and defaults. Existing users see rule behavior change without changing their config.

**Why it happens:**
The current extension already layers defaults and settings before delegating to `markdownlint-cli2`; adding scoped merging in only one layer can accidentally invert existing precedence guarantees described in README.

**How to avoid:**
Define and lock a precedence matrix before coding. Keep current global precedence intact, then apply scoped matching inside the resolved effective config with deterministic "last matching scoped entry wins" semantics.

**Warning signs:**
`markdownlint.openConfigFile` users report regressions after upgrade; same file has different rule values than before despite unchanged global config.

**Phase to address:**
Phase 1 - Config Contract and Data Model

---

### Pitfall 2: Non-Deterministic Ordering for Multiple Matching Scopes

**What goes wrong:**
When multiple globs match a file, winner selection is unstable or depends on object key order instead of declaration order.

**Why it happens:**
Implementations often normalize scoped entries into maps/objects, which lose intentional sequence semantics.

**How to avoid:**
Represent scoped entries as an ordered list and evaluate in declaration order every time. Add tests asserting that reordering entries changes outcomes predictably.

**Warning signs:**
Reordering two matching scoped entries does not change rule output, or changes differ between Node/browser bundles.

**Phase to address:**
Phase 1 - Config Contract and Data Model

---

### Pitfall 3: Path Basis Mismatch (URI Path vs fsPath vs Relative Path)

**What goes wrong:**
Glob scopes match differently by platform or workspace type (Windows drive letters, UNC, virtual/workspace FS), causing overrides to apply in desktop but not web or multi-root setups.

**Why it happens:**
Current code has explicit path normalization logic (`posixPath`, `FsWrapper` drive/share handling). New matching code that bypasses this normalization will diverge.

**How to avoid:**
Normalize to one canonical, POSIX-style, workspace-relative path for match evaluation and reuse existing path/parser behavior used by the extension.

**Warning signs:**
`**/test/*.md` matches on macOS but fails on Windows; file-specific diagnostics differ between folders in the same multi-root workspace.

**Phase to address:**
Phase 2 - Runtime Integration and Path Matching

---

### Pitfall 4: Editor Lint and Workspace Lint Divergence

**What goes wrong:**
Open-document linting and `markdownlint.lintWorkspace` produce different rule outcomes for the same file.

**Why it happens:**
The extension has two execution paths (`markdownlintWrapper` for documents, `lintWorkspace` for task mode). If scoped merge logic is implemented in only one path, behavior splits.

**How to avoid:**
Centralize scoped config resolution in a shared helper used by both lint flows. Add an integration test that compares outcomes for a sample file under both commands.

**Warning signs:**
Problems panel from workspace lint disagrees with diagnostics in editor for the same Markdown document.

**Phase to address:**
Phase 2 - Runtime Integration and Path Matching

---

### Pitfall 5: Silent Failure of Scoped Config Loading

**What goes wrong:**
Invalid `extends` or malformed scoped sections are silently ignored, leading users to believe overrides are broken.

**Why it happens:**
Current `getConfig` intentionally swallows `extends` errors; extending this pattern to scoped parsing hides high-value debugging signals.

**How to avoid:**
Keep fallback behavior, but emit targeted warnings to output channel with file/path context and fallback mode. Treat malformed scoped blocks as recoverable but visible errors.

**Warning signs:**
No errors in UI, but scoped rules never apply; only default/global diagnostics appear.

**Phase to address:**
Phase 2 - Runtime Integration and Path Matching

---

### Pitfall 6: On-Type Performance Regressions from Repeated Scope Resolution

**What goes wrong:**
Typing latency increases because each lint pass recompiles glob patterns and repeatedly merges large scoped rule objects.

**Why it happens:**
Lint is triggered frequently (`onType` + throttle). Without caching compiled patterns/effective configs per workspace and config generation, cost repeats on every keystroke.

**How to avoid:**
Cache compiled scoped matchers and pre-merged static layers keyed by workspace URI + config generation. Invalidate on config watcher events only.

**Warning signs:**
High CPU while typing in large docs; diagnostics noticeably lag after edits in repositories with many scoped entries.

**Phase to address:**
Phase 2 - Runtime Integration and Path Matching

---

### Pitfall 7: Trust Boundary Regression for JavaScript Config/Rules

**What goes wrong:**
Scoped feature accidentally enables JS config evaluation/custom imports in untrusted or virtual workspaces.

**Why it happens:**
The extension already gates imports via `noImport` and trust checks. New parsing shortcuts that manually load config or evaluate JS can bypass that contract.

**How to avoid:**
Route scoped behavior through existing trusted `markdownlint-cli2` paths and preserve `noImport` semantics. Add untrusted/virtual workspace regression tests.

**Warning signs:**
Scoped JS config works in an environment where current extension intentionally blocks JS imports.

**Phase to address:**
Phase 3 - Validation (Security and Trust)

---

### Pitfall 8: Opaque UX for "Why This Rule Value Won"

**What goes wrong:**
Users cannot determine which scoped block matched or why one rule value overrode another, causing support load and config churn.

**Why it happens:**
Precedence logic becomes more complex, but current UX mainly exposes diagnostics and static docs; there is no built-in "effective config explanation" for a file.

**How to avoid:**
Document precedence with concrete examples and add optional debug logging that prints matching scopes and final winner per rule when troubleshooting.

**Warning signs:**
Repeated issues asking why `MD007` differs between nearby files; users disable rules globally to avoid confusion.

**Phase to address:**
Phase 4 - UX, Docs, and Observability

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Implement scoped merge only in `markdownlintWrapper` | Faster initial feature demo | Editor/task inconsistency and hard-to-debug regressions | Never |
| Treat scoped entries as object keys instead of ordered list | Less code for lookup | Breaks deterministic "last matching wins" guarantee | Never |
| Recompute glob parsing every lint call | Simpler state model | Typing performance degradation in medium/large repos | Only in temporary prototype behind flag |
| Keep silent catch for all scoped parse errors | No noisy logs | Users cannot diagnose broken config, repeated support issues | Only for non-fatal fallback if warning is still emitted |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| `markdownlint-cli2` config resolution | Applying scoped merge before/after CLI config layering inconsistently | Preserve existing source precedence, then apply scoped precedence deterministically in one shared resolution pipeline |
| VS Code configuration API (`workspace.getConfiguration`) | Assuming global/workspace/resource scope semantics are identical for `extends` | Respect existing `inspect` logic and base path rules (`userHome` vs workspace folder) |
| `FsWrapper` + path conversion | Matching globs against raw `fsPath` without POSIX normalization | Match against canonical normalized path consistent with current `FsWrapper`/`posixPath` behavior |
| Workspace lint task vs live diagnostics | Implementing scope support in only one lint flow | Reuse one helper for both `lintWorkspace` and document lint paths |
| File watchers for config changes | Caching scoped matchers without invalidation on config updates | Tie cache invalidation to existing config/options watcher events and settings changes |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Per-keystroke glob compilation | Typing lag and delayed diagnostics | Compile once per config generation and reuse compiled matchers | Noticeable with 20+ scoped patterns and on-type linting |
| Deep merge of full rule objects on each lint pass | CPU spikes in active editing sessions | Precompute base layers; merge only matching deltas per file | Repos with many enabled/customized rules |
| Re-lint storms after config edits | Burst of diagnostics clears/repopulates repeatedly | Debounce config-triggered full relint and avoid duplicate invalidations | Multi-root workspaces with several config files |
| No parity test between editor and workspace lint paths | Late discovery of divergent behavior | Add CI scenario that compares rule output for representative files in both modes | Any release adding config semantics |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Manually loading/evaluating scoped JS config to "simplify" implementation | Trust model bypass in untrusted/virtual environments | Keep all config execution through existing `noImport`-aware markdownlint-cli2 flow |
| Allowing unrestricted `extends` traversal in new scoped config code paths | Unexpected filesystem access expansion in trusted mode | Reuse existing resolution behavior and log final resolved paths in debug mode |
| Emitting full absolute paths in normal warnings | Workspace path disclosure in shared logs/screenshots | Keep detailed path output behind explicit debug mode |
| Ignoring trust/host permutations in tests | Security regression ships unnoticed | Add targeted tests for trusted desktop, untrusted, and virtual workspace modes |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Ambiguous precedence wording in docs | Users cannot predict final rule value | Publish precedence table and "last matching scope wins" examples with overlapping globs |
| No visibility into matched scopes | Confusion and repeated issue reports | Add troubleshooting logging showing matched scopes and winning override order |
| Config edits appear ineffective due to stale cache | Perceived extension unreliability | Invalidate scoped caches on watcher/config changes and confirm via output channel message |
| Workspace command and live editor disagree | Trust in extension drops | Keep resolution logic shared and test parity in UI test suite |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Scoped Rules Feature:** Often missing explicit precedence matrix - verify behavior across default/settings/config file/scoped layers.
- [ ] **Glob Matching:** Often missing cross-platform normalization - verify identical matches on POSIX and Windows-style paths.
- [ ] **Deterministic Merge:** Often missing order tests - verify "last listed matching scope wins" with overlapping patterns.
- [ ] **Runtime Parity:** Often missing dual-path validation - verify editor lint and workspace lint produce same rule outcome.
- [ ] **Performance:** Often missing stress checks - verify on-type latency with realistic scoped config size.
- [ ] **Trust/Security:** Often missing environment regression tests - verify JS import blocking remains intact in untrusted/virtual workspaces.
- [ ] **Diagnostics UX:** Often missing actionable warnings - verify malformed scoped config produces clear output channel guidance.

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Precedence contract drift | HIGH | Freeze release branch, codify precedence matrix, add regression tests from user reports, patch with compatibility mode if needed |
| Path basis mismatch | MEDIUM | Add canonical path helper, backfill platform fixtures, rerun parity tests for workspace/editor flows |
| Silent scoped parse failure | LOW | Add warning output with fallback notice, include config location, provide docs troubleshooting snippet |
| On-type performance regression | MEDIUM | Introduce scoped matcher cache + invalidation, profile hot path, add performance guardrail scenario |
| Trust boundary regression | HIGH | Disable risky code path immediately, route through `noImport` flow, add trust-mode tests before re-enable |
| UX ambiguity | LOW | Add docs examples and debug logging command; close support loop with reproducible precedence explanation |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Precedence contract drift | Phase 1 - Config Contract and Data Model | Unit matrix tests for all config sources + overlapping scopes |
| Non-deterministic ordering | Phase 1 - Config Contract and Data Model | Reordering tests proving last matching scope wins deterministically |
| Path basis mismatch | Phase 2 - Runtime Integration and Path Matching | Cross-platform path fixtures and multi-root matching tests |
| Editor/workspace divergence | Phase 2 - Runtime Integration and Path Matching | Integration test comparing results of document lint vs workspace lint for same files |
| Silent scoped parse failure | Phase 2 - Runtime Integration and Path Matching | Tests asserting warning logs and safe fallback behavior |
| On-type performance regression | Phase 2 - Runtime Integration and Path Matching | Benchmark/assertion for lint responsiveness under scoped config load |
| Trust boundary regression | Phase 3 - Validation (Security and Trust) | Trusted/untrusted/virtual workspace test matrix with JS import constraints |
| Opaque UX for precedence | Phase 4 - UX, Docs, and Observability | Docs examples + debug output validation in support scenarios |

## Sources

- `.planning/PROJECT.md` (active requirements and constraints for scoped rule support)
- `.planning/codebase/ARCHITECTURE.md` (dual lint flows, FS/path adaptation, event-driven execution)
- `.planning/codebase/CONCERNS.md` (known fragility: silent config failures, limited core coverage, responsiveness risk)
- `README.md` Configure section (current config precedence and `extends` behavior expectations)
- `extension.mjs` (`getConfig`, `markdownlintWrapper`, `lintWorkspace`, watcher lifecycle, trust/noImport behavior)

---
*Pitfalls research for: vscode-markdownlint path-scoped rule config and precedence merging*
*Researched: 2026-03-06*
