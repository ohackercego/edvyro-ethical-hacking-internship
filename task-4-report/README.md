# Task 4 — Penetration test report and retest

The report, the remediation plan and the retest log for the 18 findings from Task 3.
Every fix is a separate commit in `practice-target/`, the commit message starts with
the finding ID, and each fix was followed by both test suites.

## Files

| File | What it is |
|---|---|
| `pentest-report.pdf` | 8 pages, from `templates/pentest-report-template.docx`: document control, executive summary, scope, methodology with dates, risk method, findings summary, detailed findings, remediation and retest appendix, residual risk, evidence index. |
| `report-workbook.xlsx` | Findings register (18 rows), Remediation plan, Retest log, Summary (18 Fixed: 4 Critical, 7 High, 7 Medium). |
| `evidence/proofs-after.txt` | `node --test test/proofs.test.js` after the last fix: 18 tests, 18 pass. |
| `evidence/smoke-after.txt` | `node --test test/smoke.test.js` after the last fix: 10 tests, 10 pass. |

## What was fixed, in commit order

| ID | Fix | Commit |
|---|---|---|
| F-01 | Random session ids kept on the server; the cookie carries only the id | `6722f53` |
| F-02 | `/files`: simple names only, resolved path must stay inside `uploads/` | `44a18fb` |
| F-03 | `PATCH /api/profile` copies only `name` and `phone` | `e0d03e9` |
| F-04 | `/admin/export` returns 403 unless the caller is an admin | `0050920` |
| F-05 | `/api/users/:id` only for the owner or an admin | `27be41c` |
| F-06 | Comment text escaped with `esc()` when printed | `b24f980` |
| F-07 | `q` escaped on the search page | `000e1a0` |
| F-08 | markdown-lite upgraded to 0.9.2 with a scheme allow-list | `71e4833` |
| F-09 | `/debug/config` route removed | `6ffa956` |
| F-10 | 404 for a missing notice; generic 500 with the stack only in the log | `c058b0e` |
| F-11 | CORS echo middleware removed | `585ca81` |
| F-12 | `/go` accepts local paths only | `9e5bc42` |
| F-13 | One login message: "Invalid email or password." | `939341d` |
| F-14 | Five failures then 429 for 15 minutes, per email + IP | `a244be9` |
| F-15 | Default passwords refused; the admin seed password is no longer shipped | `eaf3b34` |
| F-16 | Cookie: HttpOnly, SameSite=Lax, Max-Age, Secure when the request is https | `134b8c8` |
| F-17 | CSP, nosniff, X-Frame-Options, Referrer-Policy; `x-powered-by` off | `d01797d` |
| F-18 | Structured log events without the password | `c88f7ed` |

## Retest

Before: `node --test test/proofs.test.js` on the code from Task 3 → 18 tests, 18 fail
(`task-3-testing/evidence/proofs-before.txt`). After each fix the finding's own proof
test passed and the 10 smoke tests still passed; after the last commit all 18 proof
tests pass and both example retests (`npm run retest`) pass too.

No finding is marked Reduced or Unresolved. The honest list of what is still true
about this small app — plain HTTP, lab passwords still stored as plain text in the
seed file (the default is gone and no admin password ships), sessions in memory, no
CSRF token beyond SameSite=Lax, the in-memory rate limit — is in the "Residual risk
and recommendations" section of the report.

## Siblings

For each fix I checked the neighbours named in the Remediation plan sheet: the
profile update against the notice POST, the comment escape against the title and
search pages, the path check against nothing else that reads a file, and the role
check against the other admin-looking routes. Two siblings turned into their own
findings rather than extra edits: `/api/users/:id` (F-05) and the export (F-04).
