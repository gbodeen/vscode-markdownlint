# Codebase Concerns Map

## Scope
- Review focus: technical debt, fragility, security, performance, and maintainability in the VS Code extension.
- Primary files reviewed: `extension.mjs`, `webpack.config.js`, `webworker/process-stub.js`, `webworker/os-stub.js`, `test-ui/tests.cjs`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `package.json`, `.npmrc`.

## Priority Risk Register
| Priority | Concern | Why It Matters | Evidence |
| --- | --- | --- | --- |
| P0 | Stale diagnostics race and no lint cancellation | Old lint results can overwrite newer document state, producing confusing diagnostics under rapid edits. | `extension.mjs` (`lint`, `requestLint`, `suppressLint`) |
| P0 | Single global throttle across all documents | Edits across multiple open markdown files compete for one timer/document slot, increasing nondeterministic behavior. | `extension.mjs` (`throttle` object, `requestLint`) |
| P1 | Silent config-extends failures | Bad `extends` path/load failures are swallowed, making misconfiguration hard to detect/debug. | `extension.mjs` (`getConfig`, empty `catch`) |
| P1 | Monolithic extension runtime file | 1,100+ lines in one module raises change risk, review burden, and regression probability. | `extension.mjs` |
| P1 | Webworker compatibility shims are brittle | Upstream dependency changes can break browser bundle behavior without obvious compile-time signals. | `webpack.config.js`, `webworker/*.js` |
| P1 | Limited automated coverage of extension core | Most core behaviors are event-driven but not directly unit tested; regression detection depends on a few integration tests. | `test/*.mjs`, `test-ui/tests.cjs` |
| P2 | Build reproducibility and supply-chain visibility gaps | No lockfile means dependency graph can drift between runs; Dependabot only covers GitHub Actions. | `.npmrc`, `.github/workflows/ci.yml`, `.github/dependabot.yml` |

## Fragile Areas
- Path normalization and virtual FS adaptation are hand-rolled in `extension.mjs` (`FsWrapper`), including Windows drive and UNC handling. This is historically error-prone and hard to reason about for new contributors.
- `openConfigFile` in `extension.mjs` runs asynchronous `Promise.all` work per workspace folder without centralized error handling; failures are mostly silent and multi-root behavior is harder to trace.
- `ruleNameToInformationUri` in `extension.mjs` is a process-wide mutable map keyed only by rule name; interactions between documents/rules rely on assumptions about rule URI stability.

## Security Concerns
- The extension allows custom JavaScript rule loading by design in trusted desktop file workspaces (`extension.mjs` via `getNoImport` and custom rules path handling). This is expected behavior, but still a high-impact trust boundary.
- Custom rule resolution syntax `{extension}/path` resolves via `path.resolve` in `extension.mjs`; path traversal semantics are not constrained to the extension root. Trust model mitigates this, but the blast radius is broad once trusted.
- CI does not currently include explicit dependency vulnerability scanning (`npm audit`, CodeQL, or equivalent) in `.github/workflows/ci.yml`.
- GitHub Actions are pinned to major tags, not commit SHAs, in `.github/workflows/ci.yml` and `.github/workflows/checkers.yml`; this is a known supply-chain hardening gap.

## Performance and Scalability Concerns
- `lintWorkspace` in `extension.mjs` processes workspace folders sequentially; large multi-root workspaces may produce long-running UX with limited progress granularity.
- Frequent editor events (`onDidChangeTextDocument`, `onDidChangeTextEditorSelection`, `onDidChangeVisibleTextEditors`) all feed lint paths in `extension.mjs`; current throttle strategy is simple but coarse.
- Any config file watcher event triggers `clearDiagnosticsAndLintVisibleFiles` in `extension.mjs`, which can cause repeated relint loops in active editing sessions.

## Maintainability and Technical Debt
- `extension.mjs` combines command registration, diagnostics lifecycle, formatting, workspace linting, config resolution, and FS adapters. Refactoring into smaller modules would improve ownership and testability.
- `webpack.config.js` uses several manual `NormalModuleReplacementPlugin` rules and stub modules (`webworker/module-empty.js`, `webworker/unicorn-magic-stub.js`) that must track upstream package behavior.
- Test code in `test-ui/tests.cjs` relies on timed event choreography (`setTimeout`, `setInterval`) and UI side effects; this is effective for smoke coverage but can be flaky across VS Code/runtime changes.

## Testing and Verification Gaps
- Unit tests currently target metadata consistency and `stringify-error` behavior (`test/metadata-test.mjs`, `test/stringify-error-test.mjs`), not core lint lifecycle logic in `extension.mjs`.
- No dedicated tests appear to validate:
  - Concurrent lint request ordering and stale publish prevention in `extension.mjs`.
  - Error surfacing for invalid `markdownlint.config.extends` chains in `extension.mjs`.
  - Multi-root workspace behavior of `openConfigFile` and watcher lifecycle paths in `extension.mjs`.
  - Browser/webworker parity for stubbed modules in `webworker/*.js`.

## Suggested Mitigation Backlog
1. Introduce per-document request tokens/cancellation in `extension.mjs` lint flow, and guard publish on latest token instead of generation-only checks.
2. Emit actionable warnings when config extension loading fails in `extension.mjs` (`getConfig`), including resolved path context.
3. Split `extension.mjs` into modules (config, lint engine adapter, diagnostics/actions, workspace commands, watchers) to reduce blast radius.
4. Add targeted tests for concurrency and config error handling; keep `test-ui/tests.cjs` as smoke layer and add deterministic unit-level coverage.
5. Harden CI/dependency posture: consider lockfile strategy, npm ecosystem Dependabot updates, and vulnerability scanning in `.github/workflows/ci.yml`.
