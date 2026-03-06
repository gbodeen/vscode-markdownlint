# Testing Guide

## Scope and sources
This document maps how testing is implemented and executed in the repository.
Primary references: `package.json`, `test/stringify-error-test.mjs`, `test/metadata-test.mjs`, `test-ui/run-tests.mjs`, `test-ui/index.cjs`, `test-ui/tests.cjs`, `test-ui/first-line.cjs`, and `.github/workflows/ci.yml`.

## Test frameworks and runtimes
- Unit/invariant tests use Node's built-in test runner (`node:test`) in `test/*.mjs`.
- Assertions in unit tests are done through test context assertions (`t.assert.equal`, `t.assert.ok`) in `test/stringify-error-test.mjs` and `test/metadata-test.mjs`.
- UI/integration tests use VS Code's extension test harness via `@vscode/test-electron` (`test-ui/run-tests.mjs`).
- UI test implementation files are CommonJS (`test-ui/*.cjs`) to satisfy VS Code host behavior constraints.

## Test suite structure
- `test/stringify-error-test.mjs`: focused unit tests for pure helper behavior, including nested `cause` and `AggregateError` handling.
- `test/metadata-test.mjs`: repository consistency test that validates version references across docs and schema artifacts.
- `test-ui/tests.cjs`: scenario-driven VS Code integration tests for diagnostics, quick fixes, workspace command behavior, and dynamic settings changes.
- `test-ui/index.cjs`: sequential runner that executes exported scenarios in order.
- `test-ui/first-line.cjs`: fixture custom rule used to verify dynamic custom rule loading.

## Execution model and commands
- `npm test` runs:
- `node --test --experimental-test-coverage`
- `npm run lint`
- `npm run compile`
- `npm run schema`
- `git diff --exit-code`
- `npm run test-ui` runs `node ./test-ui/run-tests.mjs` to execute extension-host integration scenarios.
- `npm run ci` is the local umbrella command: `npm test && npm run test-ui` (`package.json`).

## Mocks, fixtures, and isolation patterns
- No heavy mocking framework is used (no Jest/Sinon in dependencies); tests prefer real module behavior and lightweight stubs.
- Unit tests create plain Error-like objects instead of mock libraries (`test/stringify-error-test.mjs`).
- UI tests use real workspace files as fixtures (`README.md`, `CHANGELOG.md`) and interact via VS Code commands/events (`test-ui/tests.cjs`).
- `testWrapper` in `test-ui/tests.cjs` provides cleanup guarantees:
- disposes all listeners/disposables
- reverts and closes active editor
- removes temporary workspace settings file `.vscode/settings.json` if created
- enforces 10s timeout per scenario to prevent hangs

## Async/event testing patterns
- UI scenarios are event-driven and rely on VS Code event hooks (`onDidChangeActiveTextEditor`, `onDidChangeDiagnostics`, `onDidOpenTerminal`).
- Helper wrappers (`testWrapper`, `callbackWrapper`) normalize Promise rejection and cleanup order in `test-ui/tests.cjs`.
- Diagnostics assertions often gate on state flags (for example `fixedAll`, `validated`) to avoid duplicate event handling.

## Coverage approach
- Coverage is collected for Node test suites through `--experimental-test-coverage` in `npm test`.
- There is no configured minimum threshold or explicit coverage gate in `package.json` scripts.
- Practical confidence comes from combining:
- pure-function unit tests (`test/stringify-error-test.mjs`)
- metadata/invariant checks (`test/metadata-test.mjs`)
- VS Code behavior scenarios (`test-ui/tests.cjs`)

## CI execution
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) runs:
- `npm install --no-package-lock`
- `npm test`
- `npm run test-ui` under virtual display via `coactions/setup-xvfb`
- Separate `checkers` workflow (`.github/workflows/checkers.yml`) runs link/spell checks for Markdown docs; it complements quality but is not part of code test execution.

## Practical guidance for adding tests
- Put deterministic logic checks in `test/*.mjs` with `node:test`.
- Put VS Code behavior/regression checks in `test-ui/tests.cjs` and add them to exported `tests` list.
- Reuse `testWrapper` cleanup contract for any new UI scenario to avoid test pollution.
- If a feature updates schema/version-linked docs, extend `test/metadata-test.mjs` expectations.
- Validate changes with both `npm test` and `npm run test-ui` before considering work complete.
