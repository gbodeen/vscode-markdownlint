# Stack Research

**Domain:** Brownfield VS Code extension configuration engine (markdownlint path/glob-scoped rule overrides)
**Researched:** 2026-03-06
**Confidence:** MEDIUM

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| VS Code Extension API | Engine `^1.97.0` | Extension-host settings, Uri/workspace APIs, diagnostics lifecycle | Feature work is config-resolution logic inside the existing extension host; staying in current API preserves compatibility and avoids contribution-point churn. |
| markdownlint-cli2 | `0.20.0` | Lint execution, markdownlint config loading (`readConfig`), output pipeline | Already the runtime lint source of truth; keeping it central prevents editor/workspace behavior drift. |
| JavaScript ESM + JSDoc type-checking | Repo standard (`*.mjs`, `checkJs`) | Implement scoped config resolver in `extension.mjs` without toolchain changes | Fastest safe path for this brownfield feature and aligned with existing build/lint/test conventions. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `markdownlint-cli2/parsers` | bundled with `markdownlint-cli2@0.20.0` | Parse JSONC/YAML/CJS config inputs consistently with current behavior | Use for reading/normalizing config inputs (including `extends`) before applying scoped overrides. |
| Node `path` (`path.posix` + `resolve`) | Node runtime supplied by VS Code host | Normalize document/workspace paths to deterministic glob matching keys | Use before glob evaluation to avoid Windows drive/share edge cases. |
| VS Code workspace URI model + `RelativePattern` | VS Code `^1.97.0` | Preserve multi-root scope and config change invalidation semantics | Use for cache invalidation and document-to-workspace-root scoped matching. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| webpack `5.104.1` | Bundles desktop and web extension targets | Avoid adding Node-only matcher dependencies that can break webworker target assumptions. |
| ESLint `9.39.1` (+ repo plugins) | Enforces style/safety for high-centrality `extension.mjs` edits | Keep function-style and error-handling conventions consistent in feature changes. |

## Installation

```bash
# Core (already pinned in this repo)
npm install markdownlint-cli2@0.20.0

# Supporting (no new package required for scoped rule matching)
# npm install <none>

# Dev dependencies commonly involved in this feature area
npm install -D webpack@5.104.1 eslint@9.39.1 @vscode/test-electron@2.5.2
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Reuse existing markdownlint-cli2-driven config + parser flow | Add a new glob engine (`micromatch`/`minimatch`) | Only if current stack cannot express required semantics and the project accepts glob-dialect divergence. |
| Layer scoped overrides in extension config resolution (`getConfig` path) | Preprocess outside extension via separate CLI wrapper | Use only for CI-only workflows; not appropriate for on-type/on-save diagnostics UX. |
| Keep implementation in JavaScript/JSDoc current module | Migrate this area to TypeScript first | Consider only as part of a broader typed refactor, not as a prerequisite for this milestone. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Introducing a second glob dialect/package for scoped rules | Causes user confusion and matching inconsistencies with existing behavior | Reuse the current project path/pattern parsing behavior and POSIX path normalization flow. |
| Generic deep-merge utility as precedence engine | Can obscure deterministic precedence; requirement is last-listed matching scoped block wins | Apply explicit ordered overlays (global baseline, then matching scoped blocks in declaration order). |
| New runtime dependencies that assume Node-only capabilities | Web extension target (`bundle.web.js`) has constrained environment and stubs | Keep scoped matching logic in existing ESM code and current dependency set. |

## Stack Patterns by Variant

**If configuration stays in `markdownlint.config` setting:**
- Use a schema-compatible scoped-block shape that still allows global-only objects unchanged.
- Because this path already flows through `getConfig`, enabling backward-compatible rollout.

**If configuration comes from `markdownlint.configFile` or `extends`:**
- Resolve file-based config first with existing `readConfig(..., parsers, fs)`, then apply scoped overlays per document path.
- Because inherited/base config should remain the baseline users already rely on.

**If document is in non-file or trust-limited contexts (`noImport` paths):**
- Keep scoped logic pure-data (no dynamic imports or executable config behavior).
- Because existing trust/scheme controls must remain intact while feature behavior stays predictable.

**If workspace is multi-root:**
- Evaluate scoped patterns relative to each document's owning workspace folder URI.
- Because current FS adapter/config lookup is workspace-folder scoped and should not leak across roots.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `vscode` engine `^1.97.0` | `@types/vscode@1.97.0` | Keep API + typing surfaces aligned for extension host changes. |
| `markdownlint-cli2@0.20.0` | Existing `extension.mjs` subpath imports (`/markdownlint`, `/promise`, `/helpers`, `/parsers`) | Avoid major upgrade without validating subpath stability and behavior parity. |
| `webpack@5.104.1` | `terser-webpack-plugin@5.3.16` + current fallback/stub config | Relevant if new utility code impacts web bundle behavior. |

## Practical Guidance for Near-Term Roadmap

1. Implement scoped-rule resolution as a small pure helper adjacent to `getConfig`, returning one final config object per document path.
2. Normalize document paths with existing POSIX conversion before match evaluation to keep Windows/network behavior deterministic.
3. Preserve backward compatibility by short-circuiting to current behavior when no scoped blocks are present.
4. Add tests for precedence order, overlapping match behavior, and global-only config parity before schema/UI adjustments.
5. Defer dependency upgrades or new matcher packages until after scoped behavior is validated in extension + workspace lint paths.

## Sources

- Repository context: `.planning/PROJECT.md` — active scoped-rule requirements and precedence semantics.
- Repository stack map: `.planning/codebase/STACK.md` — runtime/build/test versions and constraints.
- Extension manifest: `package.json` — pinned dependency/tool versions and VS Code engine target.
- Runtime implementation: `extension.mjs` — current config resolution, path normalization, and lint orchestration.

---
*Stack research for: brownfield VS Code markdownlint extension scoped-rule configuration*
*Researched: 2026-03-06*
