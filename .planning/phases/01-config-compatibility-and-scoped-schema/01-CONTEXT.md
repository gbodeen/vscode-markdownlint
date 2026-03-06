# Phase 1: Config Compatibility and Scoped Schema - Context

**Gathered:** 2026-03-06
**Status:** Ready for planning

<domain>
## Phase Boundary

Enable scoped rule configuration in a way that preserves existing global-only behavior and introduces a valid, backward-compatible schema for path-aware rulesets.

</domain>

<decisions>
## Implementation Decisions

### Scoped config shape
- Scoped rules are defined under a top-level `scopes` key.
- `scopes` is an object keyed by match selectors (glob strings plus reserved selectors).
- Each `scopes` entry value is a rules-only markdownlint config object (no extra metadata fields).

### Invalid entry handling
- Malformed `scopes` entries are ignored individually (skip bad scope only).
- Valid `scopes` entries and global rules continue to apply.
- Invalid entries should produce non-fatal warnings.

### Path basis and matching target
- Scoped matching is based on workspace-root-relative file paths.
- Path examples and expected matching use forward-slash (`/`) separators.
- In multi-root workspaces, matching is evaluated per workspace root (file resolves relative to its own root).

### Non-file editor targeting
- Non-file editors are explicitly targetable via reserved selector key `<non-file-editors>` under `scopes`.
- This reserved key is intentionally non-glob and is treated as a special-case selector.

### Claude's Discretion
- Exact warning message wording and deduplication behavior.
- Exact schema expression for reserved selector handling (`<non-file-editors>`).
- Minor naming/details of internal compatibility helpers, as long as user-facing decisions above are preserved.

</decisions>

<specifics>
## Specific Ideas

- Reserved selector key for non-file editors is explicitly: `<non-file-editors>`.
- Keep scoped authoring concise and object-based (no array wrapper format).

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `getConfig` in `extension.mjs`: already merges default + user/workspace config and handles fail-soft `extends` loading.
- `posixPath` in `extension.mjs`: existing path normalization helper that supports forward-slash matching expectations.
- `getDocumentWorkspaceFolderUri` in `extension.mjs`: current workspace-root resolution hook for per-root behavior.
- `schemeSupported` and `schemeFileSystemLike` in `extension.mjs`: existing non-file/file-like routing points relevant to `<non-file-editors>`.

### Established Patterns
- Config handling is fail-soft (catch-and-ignore for non-critical config failures) and should remain non-fatal.
- Lint behavior flows through `markdownlintWrapper` and `optionsDefault.config`; scoped shape should integrate there without changing legacy global semantics.
- Configuration schema and user setting docs are declared via `package.json` contribution schema links.

### Integration Points
- `extension.mjs`: config parsing/normalization path (`getConfig`, lint wrapper parameter assembly).
- `package.json`: `markdownlint.config` schema reference and configuration surface documentation.
- Root schema files (`markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`) if local schema updates/examples are needed for phase compatibility.

</code_context>

<deferred>
## Deferred Ideas

None - discussion stayed within phase scope.

</deferred>

---

*Phase: 01-config-compatibility-and-scoped-schema*
*Context gathered: 2026-03-06*
