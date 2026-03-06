# vscode-markdownlint Scoped Rule Configuration

## What This Is

This project extends the existing `vscode-markdownlint` extension to support path-aware rule configuration in addition to today’s global-only rule config behavior. The extension will keep current global configuration semantics for backward compatibility while allowing additional glob-targeted rulesets that apply to matching Markdown files.

## Core Value

Allow teams to enforce the right Markdown style per file context without breaking existing configurations or making rule resolution unpredictable.

## Requirements

### Validated

- ✓ Extension lints Markdown files and publishes diagnostics in VS Code — existing
- ✓ Extension supports global markdownlint rule configuration from config files/settings — existing
- ✓ Extension supports autofix/format and workspace lint workflows — existing

### Active

- [ ] Add config support for glob-scoped rulesets alongside existing global rules
- [ ] Apply all glob rulesets whose pattern matches the current document path
- [ ] Resolve duplicate rule keys with deterministic precedence: last-listed matching glob ruleset wins over earlier matching rulesets and global defaults
- [ ] Preserve full backward compatibility for existing global-only configuration files
- [ ] Reuse the project’s current path/pattern matching parser for glob evaluation

### Out of Scope

- Replacing or deprecating global rule configuration behavior — must remain supported
- Introducing a new custom glob dialect — existing project matcher remains authoritative
- Changing markdownlint rule semantics beyond rule selection/precedence by file path

## Context

- Repository is a brownfield VS Code extension with centralized lint orchestration in `extension.mjs`.
- Existing planning artifacts in `.planning/codebase/` document architecture, stack, conventions, testing, and concerns.
- Current behavior applies rule configuration globally; requested enhancement is path-aware overrides such as `"**/test/*.md"` overriding a global `MD007` rule for matching files.
- The behavior expectation is explicit and deterministic: for `src/stuff.md`, global `MD007: {"indent": 4}` applies; for `src/test/stuff.md`, matching glob override `MD007: {"indent": 2}` applies.

## Constraints

- **Compatibility**: Existing global config formats and behavior must continue unchanged — avoids breaking users
- **Performance**: Per-document matching must not materially degrade on-type lint responsiveness — preserves editor UX
- **Runtime**: Must fit current extension architecture and markdownlint-cli2 integration in `extension.mjs` — minimizes risk and drift
- **Determinism**: Rule precedence must be predictable and order-aware for matching globs — avoids configuration ambiguity

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Keep current global config format as baseline | Backward compatibility for existing users/config files | — Pending |
| Add glob-keyed rulesets beside global rules | Enables path-specific behavior without breaking baseline | — Pending |
| Precedence uses declaration order among matching globs | User-defined ordering is intuitive and deterministic | — Pending |
| Last-listed matching glob override wins for same rule key | Matches requested behavior and simplifies conflict resolution | — Pending |
| Use existing project glob/path matcher | Avoids introducing dialect drift and extra dependencies | — Pending |

---
*Last updated: 2026-03-06 after initialization*
