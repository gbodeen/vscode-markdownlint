# Architecture Research

**Domain:** Brownfield VS Code lint extension (path-aware markdown rule resolution)
**Researched:** 2026-03-06
**Confidence:** HIGH

## Standard Architecture

### System Overview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                    VS Code Host Integration Layer                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌────────────────────┐ │
│  │ Event Handlers      │  │ Command/Task Hooks  │  │ Diagnostics/Actions│ │
│  │ (onType/onSave/etc) │  │ (lintWorkspace/fix) │  │ (publish/fix links)│ │
│  └──────────┬──────────┘  └──────────┬──────────┘  └──────────┬─────────┘ │
│             │                        │                        │           │
├─────────────┴────────────────────────┴────────────────────────┴───────────┤
│                Config Resolution and Lint Orchestration Layer             │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ markdownlintWrapper / lintWorkspace                                 │   │
│  │ - document/workspace context                                        │   │
│  │ - effective config resolution (global + ordered matching globs)     │   │
│  │ - markdownlint-cli2 parameter assembly                              │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────────────┤
│                   Engine + Platform Adapter Layer                          │
│  ┌─────────────────┐  ┌────────────────┐  ┌─────────────────────────────┐ │
│  │ FsWrapper/FsNull│  │ readConfig     │  │ markdownlintCli2            │ │
│  │ (workspace fs)  │  │ (extends load) │  │ (lint/fix execution engine) │ │
│  └─────────────────┘  └────────────────┘  └─────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Event/command adapters (`activate` handlers) | Trigger lint/fix/config operations from editor and workspace events | VS Code subscriptions and command registration in `extension.mjs` |
| Context builder | Normalize URI, workspace root, and scheme behavior before linting | `getDocumentWorkspaceFolderUri`, `posixPath`, scheme guards |
| Config source reader | Load baseline config from `markdownlint.config`, `configFile`, and `extends` | `getConfig`, `getConfigFileArguments`, `readConfig` |
| Path/glob resolver (new boundary) | Determine which glob blocks apply to current file and merge deterministically | Pure function that returns effective rule object from `{global, globEntries, documentPath}` |
| Lint engine adapter | Pass resolved config and content to markdownlint-cli2 and capture results | `markdownlintWrapper`, `lintWorkspace`, `markdownlintCli2` formatter capture |
| Diagnostics/fix adapter | Convert lint output to diagnostics and fixes | `lint`, `provideCodeActions`, `fixLine`, `fixAll`, `formatDocument` |

## Recommended Project Structure

```text
extension.mjs                     # Keep activation/event wiring and VS Code registration
stringify-error.mjs               # Existing error serialization helper
lib/                              # New internal boundaries for scoped config integration
├── config/
│   ├── normalize-config.mjs      # Normalize user config into {globalRules, scopedEntries}
│   ├── match-scoped-rules.mjs    # Apply glob matcher to a document-relative path
│   └── merge-rules.mjs           # Deterministic merge: global -> matching entries (ordered)
├── lint/
│   └── build-options-default.mjs # Shared builder for document + workspace lint paths
└── cache/
    └── scoped-config-cache.mjs   # Optional cache keyed by workspace/config generation
test/
├── scoped-config-merge-test.mjs  # Unit tests for precedence and tie-break behavior
└── scoped-config-match-test.mjs  # Unit tests for path/glob matching rules
test-ui/
└── scoped-config-workflow.cjs    # Integration tests through VS Code host behavior
```

### Structure Rationale

- **`extension.mjs`:** Keep lifecycle and VS Code APIs centralized to minimize activation-risk in a brownfield extension.
- **`lib/config/`:** Isolate pure resolution logic so precedence behavior is testable without VS Code host dependencies.
- **`lib/lint/`:** Enforce one lint-parameter path for both single-document and workspace lint modes.
- **`lib/cache/`:** Optional performance boundary that can be added after correctness is verified.
- **`test/` and `test-ui/`:** Split deterministic resolver tests from VS Code integration behavior.

## Architectural Patterns

### Pattern 1: Deterministic Overlay Chain

**What:** Resolve effective rules by applying global rules first, then each matching scoped block in declaration order.
**When to use:** When multiple globs may match the same path and conflicts must be deterministic.
**Trade-offs:** Predictable behavior and simple debugging, but order-sensitive configs can surprise users if undocumented.

**Example:**
```javascript
function resolveEffectiveRules(globalRules, scopedEntries, relativePath) {
  const effective = { ...globalRules };
  for (const entry of scopedEntries) {
    if (entry.matches(relativePath)) {
      Object.assign(effective, entry.rules);
    }
  }
  return effective;
}
```

### Pattern 2: Pure Resolver Behind Side-Effect Boundary

**What:** Keep file system reads, VS Code configuration lookup, and workspace trust checks in wrapper code, while resolver/merge logic remains pure.
**When to use:** In extensions where behavior must be unit-tested rapidly without launching VS Code.
**Trade-offs:** Slightly more module boundaries, but much higher confidence for precedence and edge-case handling.

**Example:**
```javascript
// Side-effect boundary in wrapper
const model = normalizeConfig(await getConfig(fs, configuration, document.uri));
const effectiveRules = resolveEffectiveRules(model.globalRules, model.scopedEntries, relativePath);

// Pure result passed to engine
parameters.optionsDefault.config = effectiveRules;
```

### Pattern 3: Shared Resolver for Document and Workspace Paths

**What:** Use one config-resolution pipeline for `markdownlintWrapper` and `lintWorkspace` so both modes apply identical scoped rule precedence.
**When to use:** Any time the extension has both per-document lint and batch workspace lint commands.
**Trade-offs:** Prevents drift between modes, but requires careful handling of path roots and virtual schemes.

## Data Flow

### Request Flow

```text
[Editor change/save/open]
    ↓
[lint(document)]
    ↓
[markdownlintWrapper]
    ↓
[build document context: workspace root + relative path + scheme]
    ↓
[resolve effective rules: global + matching scoped entries]
    ↓
[markdownlintCli2(parameters.optionsDefault.config = effectiveRules)]
    ↓
[results -> diagnostics/fix metadata]
    ↓
[diagnosticCollection.set]
```

### State Management

```text
[VS Code settings + config files]
    ↓ (load/invalidate)
[Config model + optional compiled matcher cache]
    ↓ (read per lint call)
[markdownlintWrapper / lintWorkspace]
    ↓
[Diagnostics and quick-fix state in memory]
```

### Key Data Flows

1. **Document lint flow:** document URI is converted to workspace-relative path, scoped entries are matched, then merged config is passed to `markdownlintCli2` for that document run.
2. **Workspace lint flow:** each workspace folder uses the same resolver semantics for every target path, preventing “lint on save” vs “lint workspace” rule drift.
3. **Invalidation flow:** `onDidChangeConfiguration` and config file watchers clear derived state so new glob rules apply without restart.
4. **Virtual/untitled safety flow:** non-file schemes keep trust/no-import protections, and scoped matching degrades safely when a stable filesystem-relative path is unavailable.

## Build Order Implications

1. **Define config model first:** introduce an internal model that can represent both legacy global config and new scoped entries without breaking current callers.
2. **Ship pure merge semantics next:** implement and test deterministic precedence (global -> matching entries; last matching wins per key) before wiring into runtime paths.
3. **Integrate document lint path:** wire resolver into `markdownlintWrapper` first because it is the fastest feedback loop and most user-visible path.
4. **Integrate workspace lint path:** update `lintWorkspace` to call the same builder, then verify parity with document lint behavior.
5. **Add invalidation and optional cache:** only after correctness, add cache keyed by config generation/workspace to reduce repeated glob compilation.
6. **Finalize with UI tests:** validate behavior across save/type/workspace command and config watcher updates.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k Markdown files, <=20 scoped globs | No dedicated cache required; prioritize correctness and deterministic merge behavior. |
| 1k-50k files or 20-200 scoped globs | Cache parsed/compiled scoped entries per workspace and invalidate on config changes. |
| 50k+ files or very large monorepos | Precompute per-workspace matcher objects, reduce re-parsing, and consider selective lint target narrowing for workspace tasks. |

### Scaling Priorities

1. **First bottleneck:** repeated parsing/normalization of scoped config on every lint call. Fix with config-generation cache.
2. **Second bottleneck:** repeated glob matching for rapid on-type lint. Fix with precompiled matcher functions and minimal per-call allocations.

## Anti-Patterns

### Anti-Pattern 1: Mutating Shared Config Objects Across Documents

**What people do:** Reuse one mutable config object and patch it per document match.
**Why it's wrong:** Rule leakage between files causes non-deterministic diagnostics and hard-to-reproduce bugs.
**Do this instead:** Treat resolution output as immutable per lint invocation; clone/compose per request.

### Anti-Pattern 2: Divergent Logic Between `markdownlintWrapper` and `lintWorkspace`

**What people do:** Implement scoped matching in document lint only, leaving workspace lint on legacy behavior.
**Why it's wrong:** Users see contradictory results between on-save and task-based linting.
**Do this instead:** Route both paths through one shared config builder/resolver pipeline.

### Anti-Pattern 3: Matching Globs Against Raw URI Strings

**What people do:** Apply patterns to full URIs (`vscode-vfs://...`) or absolute platform-specific paths without normalization.
**Why it's wrong:** Globs become scheme/OS dependent and fail unpredictably across local, remote, and web scenarios.
**Do this instead:** Match against normalized workspace-relative POSIX paths, with explicit fallback behavior for independent documents.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| `markdownlint-cli2` | Direct function call via `markdownlintCli2(parameters)` | Effective config must be fully resolved before invocation. |
| `markdownlint` config loader (`readConfig`) | Async read of `extends` chain in `getConfig` | Keep backward compatibility with existing `extends` semantics. |
| VS Code workspace APIs | `workspace.getConfiguration`, `workspace.fs`, file watchers | Config invalidation must include both settings and file changes. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `getConfig` -> scoped resolver | Direct function call with normalized config model | Preserve existing default merge (`MD013: false`) and trust constraints. |
| Scoped resolver -> `markdownlintWrapper` | Return plain effective rules object | Keep resolver pure and host-agnostic for unit tests. |
| Shared builder -> `lintWorkspace` | Same API as document path builder | Ensures parity between task-based and interactive lint behavior. |
| Watchers/config change -> cache/resolution state | Event-driven invalidation | Clear stale compiled matchers/config generations on any relevant change. |

## Sources

- `.planning/PROJECT.md`
- `.planning/codebase/ARCHITECTURE.md`
- `.planning/codebase/STRUCTURE.md`
- `extension.mjs`
- `/Users/gabrielbodeen/.codex/get-shit-done/templates/research-project/ARCHITECTURE.md`

---
*Architecture research for: per-path/glob config resolution in vscode-markdownlint*
*Researched: 2026-03-06*
