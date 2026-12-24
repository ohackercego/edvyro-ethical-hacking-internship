# Vidyanta Notice Board (practice target)

Your practice target for the Ethical Hacking track: a small notice board for the fictional Vidyanta College, with security weaknesses planted on purpose. You set it up as your lab (Task 1), map it (Task 2), test it (Task 3) and report, fix and retest it (Task 4). The routes are not listed here: finding them is part of the work.

## Safety rules

- Run it only on your own computer or your own virtual machine. It listens on `127.0.0.1:4871` and must stay that way:
  never deploy it, never expose the port, never point a tool at any other address.
- Every person and notice in it is fictional. The test accounts below are for this lab only.
- Stop the server (Ctrl+C) when you are not using it.

## Run it

You need Node.js 20 or newer (22 recommended).

```bash
npm install
npm start        # http://localhost:4871
npm test         # smoke tests: features that must keep working
npm run retest   # two example retests (they fail until those weaknesses are fixed)
```

## Lab test accounts

| Email | Password | Role |
|---|---|---|
| `meera.iyer@vidyanta.example` | `Faculty-lab-2026` | faculty |
| `rohan.das@vidyanta.example` | `Student-lab-2026` | student |
| `fatima.shaikh@vidyanta.example` | `Student-lab-2027` | student |

The site also has an admin account.

## Files

- `src/app.js`: the routes; `src/views.js`: the HTML pages; `src/data.js`: the seed data.
- `vendor/markdown-lite/`: a small Markdown library copied into the project (read its `CHANGELOG.md`).
- `uploads/`: the files that `/files` serves.
- `test/smoke.test.js`: what must keep working; `test/retest.example.test.js`: the retest pattern.

Practice target made by EdVyro. Fictional data only.
