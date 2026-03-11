# Deferred Items

## 2026-03-11 - Plan 02-02 lint baseline issue

- `npm run lint` fails because `extension.mjs` has pre-existing lint errors unrelated to this plan's test-only changes.
- Relevant errors include `n/no-extraneous-import`, `max-len`, `unicorn/consistent-function-scoping`, `prefer-const`, `no-continue`, and multiple indentation violations.
- This plan modified only `test/scoped-config-test.mjs`; baseline lint remediation for `extension.mjs` is deferred.
