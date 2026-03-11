# Deferred Items

## 2026-03-11 - Plan 02-02 lint baseline issue

- `npm run lint` fails because `extension.mjs` has pre-existing lint errors unrelated to this plan's test-only changes.
- Relevant errors include `n/no-extraneous-import`, `max-len`, `unicorn/consistent-function-scoping`, `prefer-const`, `no-continue`, and multiple indentation violations.
- This plan modified only `test/scoped-config-test.mjs`; baseline lint remediation for `extension.mjs` is deferred.

## 2026-03-11 - Plan 02-03 lint baseline issue (reconfirmed)

- `npm run lint` still fails on the same pre-existing `extension.mjs` lint baseline after resolving all in-scope `test-ui/tests.cjs` issues.
- Failing categories remain `n/no-extraneous-import`, `max-len`, `unicorn/consistent-function-scoping`, `prefer-const`, `no-continue`, and indentation violations.
- Plan 02-03 intentionally scoped work to `test-ui/tests.cjs` and `02-VALIDATION.md`; extension-wide lint cleanup remains deferred.
