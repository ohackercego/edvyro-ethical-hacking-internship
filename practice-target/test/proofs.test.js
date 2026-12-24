'use strict';
// Proof tests: one per confirmed finding (F-01 to F-18). Each test checks the SECURE behaviour,
// so it FAILS on the original target (that failure is the proof) and PASSES after the fix in Task 4.
// Run: node --test test/proofs.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

// Test accounts only: never the lab accounts from the README, never real data.
const SEED = {
  users: [
    { id: 1, email: 'admin.test@example.com', name: 'Test Admin', role: 'admin', password: 'Admin-test-only-1', phone: '+91 01234 59001' },
    { id: 2, email: 'faculty.test@example.com', name: 'Test Faculty', role: 'faculty', password: 'Faculty-test-only-1', phone: '+91 01234 59002' },
    { id: 3, email: 'student.test@example.com', name: 'Test Student', role: 'student', password: 'Student-test-only-1', phone: '+91 01234 59003' },
  ],
  notices: [{ id: 1, title: 'Exam timetable', body: 'See the [timetable](/files?name=timetable-dec.txt).', author: 2, created: '2026-11-20' }],
  comments: [],
};

async function start(t, log, data) {
  const app = createApp({ data: data || SEED, log: log || (() => {}) });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  async function req(path, options = {}) {
    const res = await fetch(base + path, { redirect: 'manual', ...options });
    return { status: res.status, headers: res.headers, text: await res.text(), cookies: res.headers.getSetCookie() };
  }
  async function loginAs(email, password) {
    const res = await req('/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
    assert.equal(res.status, 200, `login as ${email} failed with ${res.status}`);
    return res.cookies.map((c) => c.split(';')[0]).join('; ');
  }
  return { req, loginAs };
}

const JSON_HEADERS = { 'content-type': 'application/json' };

test('F-01: a hand-made cookie for another account is not accepted', async (t) => {
  const { req } = await start(t);
  const forged = 'session=' + Buffer.from('admin.test@example.com').toString('base64');
  const res = await req('/api/me', { headers: { cookie: forged } });
  assert.equal(res.status, 401);
});

test('F-02: /files refuses names that leave the uploads folder', async (t) => {
  const { req } = await start(t);
  const res = await req('/files?name=../package.json');
  assert.ok(res.status === 400 || res.status === 404, `expected 400 or 404, got ${res.status}`);
});

test('F-03: PATCH /api/profile does not let a student change their role', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/api/profile', { method: 'PATCH', headers: { ...JSON_HEADERS, cookie }, body: JSON.stringify({ role: 'admin', phone: '+91 01234 59003' }) });
  const body = res.text ? await res.text() : '';
  assert.ok(res.status === 400 || res.status === 403 || !/admin/.test(body), `role change accepted: ${body}`);
});

test('F-04: a student cannot download the admin export', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/admin/export', { headers: { cookie } });
  assert.equal(res.status, 403);
});

test('F-05: /api/users/:id does not return another account to a student', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/api/users/1', { headers: { cookie } });
  assert.ok(res.status === 403 || res.status === 404, `expected 403 or 404, got ${res.status}`);
});

test('F-06: comment text is escaped when it is shown', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  await req('/notices/1/comments', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie }, body: 'text=marker+%3Cb%3Eedvyro-test%3C%2Fb%3E+end' });
  const page = await req('/notices/1');
  assert.ok(!page.text.includes('<b>edvyro-test</b>'), 'raw <b> marker appeared in the page');
  assert.ok(page.text.includes('&lt;b&gt;edvyro-test&lt;/b&gt;'), 'escaped marker missing');
});

test('F-07: /search escapes the q parameter', async (t) => {
  const { req } = await start(t);
  const res = await req('/search?q=' + encodeURIComponent('<b>edvyro-test</b>'));
  assert.ok(!res.text.includes('<b>edvyro-test</b>'), 'raw marker reflected');
  assert.ok(res.text.includes('&lt;b&gt;edvyro-test&lt;/b&gt;'), 'escaped marker missing');
});

test('F-08: a notice cannot carry a javascript: link', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('faculty.test@example.com', 'Faculty-test-only-1');
  const created = await req('/notices', { method: 'POST', headers: { ...JSON_HEADERS, cookie }, body: JSON.stringify({ title: 'Link test', body: 'A [harmless link](javascript:document.title=1) in a notice.' }) });
  assert.equal(created.status, 201);
  const notice = await req('/api/notices/' + JSON.parse(created.text).id);
  assert.ok(!/href=\\?"javascript:/i.test(notice.text), 'javascript: link rendered');
});

test('F-09: /debug/config is not exposed', async (t) => {
  const { req } = await start(t);
  const res = await req('/debug/config');
  assert.equal(res.status, 404);
});

test('F-10: a missing notice id gives a short 404 without a stack trace', async (t) => {
  const { req } = await start(t);
  const res = await req('/api/notices/999');
  assert.equal(res.status, 404);
  assert.ok(!/at .*app\.js|TypeError/.test(res.text), 'stack trace in the answer');
});

test('F-11: CORS does not echo an arbitrary Origin with credentials', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/api/me', { headers: { origin: 'https://example.org', cookie } });
  const acao = res.headers.get('access-control-allow-origin') || '';
  const acac = res.headers.get('access-control-allow-credentials') || '';
  assert.ok(!(acao === 'https://example.org' && acac === 'true'), `echoed origin ${acao} with credentials ${acac}`);
});

test('F-12: /go only redirects to local paths', async (t) => {
  const { req } = await start(t);
  const res = await req('/go?to=https://example.com');
  assert.ok(!res.headers.get('location') || !/^https?:\/\//i.test(res.headers.get('location')), `external redirect: ${res.headers.get('location')}`);
});

test('F-13: login says the same thing for an unknown email and a wrong password', async (t) => {
  const { req } = await start(t);
  const a = await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'no.such.user@example.com', password: 'whatever' }) });
  const b = await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'student.test@example.com', password: 'wrong-password' }) });
  assert.equal(a.status, b.status);
  assert.equal(a.text, b.text);
});

test('F-14: failed logins are limited', async (t) => {
  const { req } = await start(t);
  let limited = false;
  for (let i = 0; i < 6; i += 1) {
    const res = await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'student.test@example.com', password: 'wrong-' + i }) });
    if (res.status === 429 || res.status === 423) limited = true;
  }
  assert.ok(limited, 'no 429/423 after six failed attempts');
});

test('F-15: the documented default admin password no longer works', async (t) => {
  // The default seed of the practice target (src/data.js) ships an admin account with password admin123.
  const { req } = await start(t, () => {}, { users: [{ id: 1, email: 'admin@vidyanta.example', name: 'Portal Admin', role: 'admin', password: 'admin123', phone: '+91 01234 50001' }], notices: [], comments: [] });
  const res = await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'admin@vidyanta.example', password: 'admin123' }) });
  assert.equal(res.status, 401);
});

test('F-16: the session cookie is HttpOnly and SameSite', async (t) => {
  const { req } = await start(t);
  const res = await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'student.test@example.com', password: 'Student-test-only-1' }) });
  assert.equal(res.status, 200);
  const cookie = res.cookies.find((c) => c.startsWith('session='));
  assert.ok(cookie, 'no session cookie');
  assert.match(cookie, /;\s*HttpOnly/i);
  assert.match(cookie, /;\s*SameSite=(Lax|Strict)/i);
});

test('F-17: responses carry the security headers and no framework banner', async (t) => {
  const { req } = await start(t);
  const res = await req('/');
  assert.ok(res.headers.get('content-security-policy'), 'no CSP');
  assert.ok(res.headers.get('x-content-type-options'), 'no nosniff');
  assert.ok(res.headers.get('x-frame-options') || /frame-ancestors/.test(res.headers.get('content-security-policy') || ''), 'no frame protection');
  assert.ok(res.headers.get('referrer-policy'), 'no Referrer-Policy');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('F-18: the server log never contains the submitted password', async (t) => {
  const lines = [];
  const { req } = await start(t, (...args) => lines.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')));
  await req('/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'student.test@example.com', password: 'Secret-test-9' }) });
  assert.ok(lines.length > 0, 'expected at least one log line for a login attempt');
  assert.ok(!lines.join('\n').includes('Secret-test-9'), 'password appears in the log');
});
