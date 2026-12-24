# Task 2 — Local reconnaissance and attack-surface map

Same target as task 1: Vidyanta Notice Board 0.4.0 on `http://127.0.0.1:4871`. The
rules of engagement were still inside their window, so I re-ran
`node scripts/check-isolation.js 4871` before starting (all PASS) and every command in
the log points at 127.0.0.1.

## Files

| File | What it is |
|---|---|
| `recon-workbook.xlsx` | Command log (20 entries), Services, Routes and inputs (17 rows), Headers and cookies (11 rows), Hypotheses (15, with 9 test-first), Lab network (33 ports from the recorded VidyaLab scan), Summary. |
| `attack-surface.svg` | Attack-surface map: entry points grouped by who can reach them, the data behind them, and the test-first hypotheses. |
| `recon-summary.pdf` | The written summary built from `templates/recon-summary.docx`. |
| `evidence/nmap-4871.txt` | `nmap -sV -p 4871 127.0.0.1`: 4871/tcp open, http, Node.js Express framework. |
| `evidence/headers.txt` | Response headers for a 200 page, a 404 page, a 401 API answer, the unknown-path 404, `/files`, `/debug/config`. |
| `evidence/cookies-and-api.txt` | Login (form and JSON), the cookie, `/api/me` with a real cookie and with a hand-made one, `/go`, `/debug/config` and the 500 on a missing notice id. |
| `evidence/idor-profile.txt` | What a student cookie gets from `/api/users/1`, `/api/users/3`, `/admin/export` and `PATCH /api/profile`. |
| `evidence/discovery-log.txt` | What a stranger and a lab student see when following links and forms (the black-box pass). |
| `evidence/services.csv` | The recorded VidyaLab scan parsed into rows (`scripts/parse_scan.py`, not a live scan). |

## What stood out

The spider-able part of the site is small: nine URLs, three notices, one search box
and a comment form. The source (`src/app.js`) defines sixteen routes, and eight of
them are linked from nowhere: `POST /notices`, `/api/me`, `/api/notices/:id`,
`/api/users/:id`, `PATCH /api/profile`, `/admin/export`, `/go` and `/debug/config`.
Two of those matter more than anything a link would show you: the session cookie is
just base64 of the email address (no signature), and `/files` joins the `name`
parameter straight onto the uploads folder. I have not exploited either yet — that is
task 3 — but both are written down as H-01 and H-02.

The headers tell their own short story: `X-Powered-By: Express`, no CSP, no
`X-Frame-Options`, no `Referrer-Policy`, no `Cache-Control`, and CORS that echoes
whatever `Origin` the caller sends while allowing credentials. The cookie has
`Path=/` and nothing else (no HttpOnly, no SameSite). A missing notice on the API
answers with a full stack trace.

## Part B — the recorded VidyaLab scan

The scan was run on someone else's authorization and I only read the files. The
first line of the `.nmap` file says `192.0.2.0/27`, but the authorization
(`data/scan-authorization.md`) only covers `192.0.2.0/28`. Host `192.0.2.20` is in
that extra half and the authorization names it as the examination server, so I
excluded those two rows, marked them `Exclude`, and noted it as a scope issue to
report.

Against the asset register: `192.0.2.10` is on the scan but missing from the register
(an IP camera with a very old Boa build and RTSP open), and `192.0.2.13` is in the
register but did not answer. `192.0.2.6` has Redis open that the register does not
list, `192.0.2.7` still allows anonymous FTP although FTP was supposedly switched off
in 2025, `192.0.2.5` still runs Tomcat 9.0.31, and `192.0.2.11` has Prometheus on all
interfaces. I did not test any of it — the five things worth verifying next are
written in the Part B section of the summary.

## Sanitising

Cookie values are cut to `<redacted>`, the host's absolute path is replaced with
`<lab-dir>`, and the host's public address and interface names are redacted. All
addresses in the Part B analysis are the documentation prefixes used by the lab
material (192.0.2.x).
