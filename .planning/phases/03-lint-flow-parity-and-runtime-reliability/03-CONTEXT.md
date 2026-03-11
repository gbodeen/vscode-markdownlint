# Phase 3: Lint Flow Parity and Runtime Reliability - Context

**Gathered:** 2026-03-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Ensure scoped rule resolution behaves consistently across lint entry points, uses normalized workspace-relative path matching across platforms, updates reliably after config changes, and remains responsive during normal editing workflows.

</domain>

<decisions>
## Implementation Decisions

### Parity contract
- For the same file, parity target is full diagnostic parity (not just effective rule resolution parity).
- Parity scope covers all lint entry points involved in extension lint flows, not only one command pair.
- Live parity is preferred when editor content changes (not limited to save-only parity).
- Non-file editor behavior should be included in parity expectations where applicable.

### Path normalization policy
- Canonical matching basis remains workspace-relative POSIX-style paths.
- Files outside any workspace root fall back to global-only rule behavior.
- In multi-root workspaces, matching is isolated per workspace root.
- Equivalent Windows path forms (drive/UNC variants) should normalize to consistent matching outcomes.

### Config refresh behavior
- Config/settings edits should auto-refresh diagnostics for visible editors (workspace-wide lint remains command-driven).
- Stale diagnostics should clear before fresh relinting.
- Rapid config-change bursts should be coalesced into fewer refresh cycles.
- Non-fatal scoped-config warnings should remain output-channel visible (no extra notification surface required).

### On-type responsiveness behavior
- Prioritize stable diagnostic updates over the most aggressive update speed.
- Target around 500ms post-typing diagnostic refresh.
- Keep on-type linting enabled under heavier scoped configs, while coalescing work as needed.
- Prefer stable visual diagnostic updates over immediate high-churn updates.

### Claude's Discretion
- Exact coalescing/cancellation mechanics used to achieve stable on-type behavior.
- Exact internal guard strategy for parity across multiple lint entry points.
- Exact test partitioning between unit and extension-host coverage while preserving the decisions above.

</decisions>

<specifics>
## Specific Ideas

- No new user-facing command surface was requested for this phase.
- Keep behavior deterministic and consistent with existing scoped precedence expectations from Phase 2.

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `normalizeScopedConfig` (`extension.mjs`): centralized scoped parsing and deterministic overlay behavior to preserve across parity paths.
- `getScopedConfigRelativePath` + `posixPath` (`extension.mjs`): current normalization seam for workspace-relative matching.
- `getConfig` (`extension.mjs`): shared config assembly/resolution used by active-document and workspace flows.
- `clearDiagnosticsAndLintVisibleFiles`, `didChangeConfiguration`, and config file watchers (`extension.mjs`): current invalidation/re-lint hooks.
- `requestLint`/`suppressLint` throttling path (`extension.mjs`): existing on-type responsiveness control point.

### Established Patterns
- Fail-soft config behavior with non-fatal warning logging through the extension output channel.
- Shared config resolution is already invoked by both `markdownlintWrapper` and `lintWorkspace`.
- Diagnostic publishing uses generation guarding to avoid stale publish races.
- Integration testing uses event-driven VS Code host scenarios in `test-ui/tests.cjs`.

### Integration Points
- `extension.mjs`: `getConfig`, `markdownlintWrapper`, `lintWorkspace`, and path helper functions are primary parity/normalization touchpoints.
- `extension.mjs`: configuration-change and file-watcher handlers are the primary refresh invalidation touchpoints.
- `test/scoped-config-test.mjs`: unit coverage target for path normalization and resolver edge-case parity.
- `test-ui/tests.cjs`: extension-host parity and runtime refresh behavior verification path.

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-lint-flow-parity-and-runtime-reliability*
*Context gathered: 2026-03-11*
