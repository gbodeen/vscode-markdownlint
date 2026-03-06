# Codebase Structure

**Analysis Date:** 2026-03-06

## Directory Layout

```text
vscode-markdownlint/
├── .github/                             # GitHub workflows and issue templates
│   ├── ISSUE_TEMPLATE/                  # Issue form/template content
│   └── workflows/                       # CI/checker workflows
├── .planning/                           # Planning artifacts (generated/manual)
│   └── codebase/                        # Codebase mapping docs
├── .vscode/                             # Local launch/debug configs
├── images/                              # Extension marketplace assets
├── test/                                # Node test runner unit/metadata tests
├── test-ui/                             # VS Code integration/UI tests and fixtures
├── webworker/                           # Browser-target stubs/shims for webpack
├── extension.mjs                        # Primary extension source module
├── stringify-error.mjs                  # Error serialization helper
├── package.json                         # Extension manifest, scripts, contributions
├── webpack.config.js                    # Dual target bundling (node + webworker)
├── eslint.config.mjs                    # Lint/style rules for JS/ESM/CJS files
├── README.md                            # User-facing documentation
├── CONTRIBUTING.md                      # Contributor workflow and standards
├── CHANGELOG.md                         # Release history
├── snippets.json                        # Markdown snippet contributions
├── markdownlint-config-schema.json      # JSON schema (generated from dependency)
└── markdownlint-cli2-config-schema.json # CLI2 schema (generated from dependency)
```

## Directory Purposes

**`.github/workflows/`:**
- Purpose: CI and quality automation.
- Contains: `ci.yml`, `checkers.yml`.
- Key files: `ci.yml` runs install, tests, lint/build, and UI tests.

**`test/`:**
- Purpose: Fast Node-based tests for helpers and metadata consistency.
- Contains: `*-test.mjs` files.
- Key files: `test/stringify-error-test.mjs`, `test/metadata-test.mjs`.

**`test-ui/`:**
- Purpose: End-to-end VS Code host behavior checks.
- Contains: CommonJS test harness + VS Code integration scenarios.
- Key files: `test-ui/tests.cjs`, `test-ui/index.cjs`, `test-ui/run-tests.mjs`, `test-ui/first-line.cjs`.

**`webworker/`:**
- Purpose: Browser build compatibility shims for dependencies expecting Node APIs.
- Contains: `*-stub.js` modules and `module-empty.js`.
- Key files: `webworker/process-stub.js`, `webworker/os-stub.js`.

**Root (flat source layout):**
- Purpose: Core extension logic and project config are intentionally top-level.
- Core files: `extension.mjs`, `stringify-error.mjs`, `package.json`, `webpack.config.js`.
- Pattern: Minimal submodule decomposition; most runtime behavior lives in one source file.

## Key File Locations

**Entry Points:**
- `extension.mjs`: Runtime entry implementation (`activate`) for extension host.
- `package.json`: Declares activation event, command contributions, `main` (`bundle.js`), and `browser` (`bundle.web.js`).

**Configuration and Tooling:**
- `package.json`: Scripts (`test`, `compile`, `test-ui`, `schema`) and dependency versions.
- `webpack.config.js`: Build pipeline and environment substitutions for web target.
- `eslint.config.mjs`: Lint rules and file-type-specific configuration.
- `.markdownlint.json`: Repo markdown style enforcement.

**Core Logic:**
- `extension.mjs`: Lint orchestration, diagnostics, command handlers, task provider, formatting provider, watcher lifecycle.
- `stringify-error.mjs`: Recursive Error/AggregateError serialization used in logging.

**Testing:**
- `test/*.mjs`: Node `--test` suite.
- `test-ui/*.cjs` and `test-ui/run-tests.mjs`: VS Code integration tests via `@vscode/test-electron`.

**Documentation and Metadata:**
- `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`: User/dev docs.
- `markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`: Generated schemas copied from dependencies.

## Naming and Organization Conventions

**Files:**
- Runtime source uses ESM extension `*.mjs` (for example `extension.mjs`, `stringify-error.mjs`).
- UI test harness uses CommonJS `*.cjs` where VS Code host compatibility requires `require`.
- Unit test files use suffix pattern `*-test.mjs` in `test/`.
- Web shims use explicit stub naming (`*-stub.js`, `module-empty.js`) in `webworker/`.

**Commands and Settings:**
- Command IDs use `markdownlint.*` prefix (for example `markdownlint.fixAll`).
- Configuration keys use `markdownlint.*` prefix and are declared in `package.json`.

**Layout Pattern:**
- Functional grouping is by concern directory (`test`, `test-ui`, `webworker`) with a flat root for primary source.
- Contributed assets (`snippets.json`, schemas, icon) are colocated at repository root for straightforward packaging references.

## Where to Add New Code

**New Extension Runtime Behavior:**
- Primary implementation: `extension.mjs` near related handler/provider sections.
- Shared helper (if reusable beyond one code path): add or extend helper module like `stringify-error.mjs`.
- Corresponding tests: add/extend `test/*.mjs` and `test-ui/tests.cjs` scenarios.

**New VS Code Contribution (command/setting/snippet):**
- Manifest update: `package.json` (`contributes`, `activationEvents`, command metadata).
- Implementation: command/provider function in `extension.mjs`.
- Docs/snippets: `README.md` and `snippets.json` as needed.

**New Browser Compatibility Work:**
- Add/adjust shims in `webworker/`.
- Wire replacements/fallbacks in `webpack.config.js`.
- Validate via web-target compile/test workflow.

## Special Directories and Generated Artifacts

**`.planning/codebase/`:**
- Purpose: Generated planning references (including this map).
- Source: Mapper workflow output.
- Committed: Yes, when planning state is tracked.

**Bundled outputs (`bundle.js`, `bundle.web.js`):**
- Purpose: Packaged extension entry artifacts.
- Source: Generated by `npm run compile` via `webpack.config.js`.
- Committed: Depends on workflow; treated as build artifacts in development.

**Schema files:**
- Files: `markdownlint-config-schema.json`, `markdownlint-cli2-config-schema.json`.
- Source: Copied from dependency packages by `npm run schema`.
- Committed: Yes; CI/test flow validates they stay up-to-date.

---

*Structure analysis: 2026-03-06*
*Update when top-level layout, test organization, or build output conventions change*
