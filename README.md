# Ethical Hacking internship — EdVyro (Dec 2026 – Jan 2027)

This repository holds the work I did for the Ethical Hacking track at EdVyro. It is
one repository for the whole track, so tasks 2, 3 and 4 sit next to task 1 instead of
in separate repos.

| Folder | What is in it |
|---|---|
| `practice-target/` | The Vidyanta Notice Board app, copied from the task pack. Runs locally on 127.0.0.1:4871. |
| `task-1-lab/` | Lab setup: rules of engagement, topology, lab record workbook and evidence. |
| `task-2-recon/` | Reconnaissance notes, routes and hypotheses, attack-surface map, summary PDF. |
| `task-3-testing/` | OWASP web testing: test log, findings workbook, proof tests and evidence. |
| `task-4-report/` | Penetration test report, remediation plan and retest log. |

The target is a practice app with weaknesses planted on purpose, and every person in it
is fictional. I only ran it on my own machine and only sent requests to 127.0.0.1.
Nothing here was tested against a real website or against any network I do not own.

## Running the practice target

```bash
cd practice-target
npm install
npm start      # http://127.0.0.1:4871
npm test       # 10 smoke tests
```

It keeps its data in memory, so stopping the server resets every notice, comment and
profile back to the seed data. That is handy after a test that changes something.
