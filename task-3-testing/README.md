# Task 3 — OWASP web testing lab

18 cards from `guides/test-cards.md`, all 18 run against the same local copy
(`http://127.0.0.1:4871`), all 18 confirmed. Nothing was changed in the application
code — that is Task 4.

## Files

| File | What it is |
|---|---|
| `findings-workbook.xlsx` | Test log with every card, the Findings sheet (18 rows: 4 Critical, 7 High, 7 Medium), severity formulas and the summary counts. |
| `web-testing-findings.pdf` | The written report from `templates/web-testing-findings.docx`. |
| `evidence/F-01.txt` … `F-18.txt` | Small proof for each finding, redacted. |
| `evidence/proofs-before.txt` | `node --test test/proofs.test.js` on the unfixed code: 18 tests, 18 fail. |
| `evidence/baseline.json` | Fingerprints of the target files when testing ran (the code itself is unchanged; the only difference from the Task 1 baseline is `test/proofs.test.js`, which I added). |

The proof tests live in `practice-target/test/proofs.test.js`. Each one checks the
secure behaviour, so they fail now and will pass when the matching fix lands in Task 4.

## The findings in one paragraph each

**Critical.** The session cookie is just base64 of the email address (F-01), so
anyone who knows `admin@vidyanta.example` can write a cookie and be the admin. The
seed data ships that admin account with a fixed password (F-15). `/files` joins the
`name` parameter onto the uploads folder without checking where it lands (F-02), and
`PATCH /api/profile` copies the whole JSON body onto the user object so a student can
set `role: admin` (F-03).

**High.** No limit on failed logins (F-14: ten wrong passwords, eleven attempts,
then the right one works). `/debug/config` answers without login and hands over the
config object (F-09). `/admin/export` has a login check but no role check (F-04).
Comment text is stored and printed unescaped (F-06) and `/search` reflects `q`
unescaped (F-07). CORS echoes whatever `Origin` arrives with credentials allowed
(F-11), and the cookie has no HttpOnly, SameSite or expiry (F-16).

**Medium.** The API answers a missing notice with a 500 and a stack trace (F-10);
`/go?to=` redirects anywhere (F-12); login messages differ for an unknown email and
a wrong password (F-13); security headers are missing and `X-Powered-By: Express`
is on (F-17); the server log writes the submitted password (F-18); `/api/users/:id`
returns any account to any logged-in user (F-05); markdown-lite 0.9.1 renders
`javascript:` links in notices (F-08).

## How I kept it safe and small

Every request went to 127.0.0.1. The XSS markers are `<b>edvyro-test</b>`, never a
script. The path test used `../package.json` from my own project copy, never a system
file. Ten login attempts was the ceiling per account (the AUTH-2 card's limit), and
the target was restarted after every write (comment, notice, profile, role) so its
in-memory data returned to the seed state.

On the markdown card: the card suggests `javascript:void(0)`, and that one does not
render in markdown-lite 0.9.1 because its link pattern stops at the first `)`. A
`javascript:` URL without brackets (`javascript:document.title=1`) does render, so
the finding stands. I wrote that down in `evidence/F-08.txt` instead of pretending
the suggested payload worked.

## What I did not test

Denial of service, password lists, timing analysis beyond the two manual logins, and
actual browser execution of the markers. No ZAP — the cards were done by hand with
curl. Those limits are also written in the PDF.
