# Task 1 — Legal scope and isolated lab

## What I set up

I used option A from the guide: the EdVyro practice target (Vidyanta Notice Board
0.4.0), running on Node.js 24.22.2 on my own machine. I did not use Docker or a VM,
so there is no port publishing or host-only adapter to worry about — the app itself
binds to 127.0.0.1:4871 and that is the only place it listens.

To start it:

```bash
cd practice-target
npm install
npm start        # http://127.0.0.1:4871
npm test         # 10 smoke tests, all pass (see evidence/npm-test.txt)
```

## Files

| File | What it is |
|---|---|
| `rules-of-engagement.pdf` | Signed and dated 24 December 2026, before the first test. Target, version, allowed techniques, stop conditions and window. |
| `lab-topology.svg` | Diagram of the lab and the isolation boundary. |
| `lab-record.xlsx` | Lab inventory, the 11 isolation checks and the session log. 8 pass, 3 are N/A (no Docker, no VM, no proxy), 0 fail. |
| `baseline.json` | SHA-256 of the 17 files of the practice target, saved after `npm install` and before testing. |
| `evidence/isolation-check.txt` | Output of `node scripts/check-isolation.js 4871` — 127.0.0.1 answers, every other interface on the machine refuses. |
| `evidence/listening-ports.txt` | `ss -tlnp` for port 4871. Only `127.0.0.1:4871` is listening. |
| `evidence/firewall-status.txt` | Host firewall: iptables INPUT policy is DROP and 4871 is not in any accept rule. |
| `evidence/phone-test.png`, `evidence/phone-test.txt` | Attempt to reach the lab from outside the machine; connection refused / timed out. |
| `evidence/npm-test.txt` | The 10 smoke tests, run after install. |
| `evidence/versions.txt` | Node, npm, OS, browser and curl versions used. |

## Isolation, in short

The app listens on loopback only. `check-isolation.js 4871` tries 127.0.0.1 and then
every address that belongs to the machine (the public interface and the private
bridge addresses); only 127.0.0.1 answers. On top of that the host firewall drops
incoming traffic by default.

One honest note about the "phone test": there was no phone available for this
session. I did the same check from the host's public address with curl, and from
three independent nodes outside the network (check-host.net). All of them timed out
or were refused. The screenshot in `evidence/phone-test.png` is Chromium's error page
for that address, with the address blacked out.

I used a separate Chromium profile (Chrome for Testing, started fresh, no sync, no
saved passwords, no extensions) for every lab request, and only the fictional
`@vidyanta.example` accounts from the README.

## What I deliberately did not do

No ZAP, no Burp, no Docker, no VM. They were optional and adding them would not have
made the lab any more isolated than loopback plus a DROP policy.

## Sanitising

The host's public IPv4 and IPv6 addresses and the interface names are replaced with
placeholders in the evidence files. The private 172.x / 192.168.x addresses of the
machine's docker bridges are left as they were because they are not routable from
outside, but they say nothing about the lab either. No cookie, password or real name
appears in any file here.
