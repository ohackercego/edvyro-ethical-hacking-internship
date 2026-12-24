'use strict';
// Smoke tests: the features that must keep working after your security fixes.
// They pass on the original target. Run them after every fix: npm test
// The app must keep accepting seed data with plain test passwords through createApp({ data });
// if you change how passwords are stored, convert them when the app starts.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

const SEED = {
  users: [
    { id: 1, email: 'admin.test@example.com', name: 'Test Admin', role: 'admin', password: 'Admin-test-only-1', phone: '+91 01234 59001' },
    { id: 2, email: 'faculty.test@example.com', name: 'Test Faculty', role: 'faculty', password: 'Faculty-test-only-1', phone: '+91 01234 59002' },
    { id: 3, email: 'student.test@example.com', name: 'Test Student', role: 'student', password: 'Student-test-only-1', phone: '+91 01234 59003' },
  ],
  notices: [{ id: 1, title: 'Exam timetable', body: 'See the [timetable](/files?name=timetable-dec.txt).', author: 2, created: '2026-11-20' }],
  comments: [],
};

async function start(t) {
  const app = createApp({ data: SEED, log: () => {} });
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
    const cookie = res.cookies.map((c) => c.split(';')[0]).join('; ');
    assert.ok(cookie, 'login set no cookie');
    return cookie;
  }
  return { req, loginAs };
}

test('the home page lists the notices', async (t) => {
  const { req } = await start(t);
  const res = await req('/');
  assert.equal(res.status, 200);
  assert.match(res.text, /Exam timetable/);
});

test('a wrong password is refused', async (t) => {
  const { req } = await start(t);
  const res = await req('/login', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'student.test@example.com', password: 'not-the-password' }) });
  assert.equal(res.status, 401);
});

test('a logged-in student sees their own account', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/api/me', { headers: { cookie } });
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.text).name, 'Test Student');
});

test('a student can comment on a notice', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const post = await req('/notices/1/comments', { method: 'POST', headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'text=Thanks%2C+see+you+there' });
  assert.ok([302, 303].includes(post.status), `expected a redirect, got ${post.status}`);
  const page = await req('/notices/1', { headers: { cookie } });
  assert.match(page.text, /Thanks, see you there/);
});

test('search finds notices by title', async (t) => {
  const { req } = await start(t);
  const res = await req('/search?q=timetable');
  assert.equal(res.status, 200);
  assert.match(res.text, /Exam timetable/);
});

test('files in the uploads folder can be opened', async (t) => {
  const { req } = await start(t);
  const res = await req('/files?name=timetable-dec.txt');
  assert.equal(res.status, 200);
  assert.match(res.text, /Data Structures/);
});

test('a student can update their own phone number', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('student.test@example.com', 'Student-test-only-1');
  const res = await req('/api/profile', { method: 'PATCH', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ phone: '+91 01234 59999' }) });
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.text).phone, '+91 01234 59999');
});

test('faculty can post a notice', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('faculty.test@example.com', 'Faculty-test-only-1');
  const res = await req('/notices', { method: 'POST', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Lab closed on Friday', body: 'The computer lab is closed on **Friday**.' }) });
  assert.equal(res.status, 201);
  const home = await req('/');
  assert.match(home.text, /Lab closed on Friday/);
});

test('an admin can export the user list', async (t) => {
  const { req, loginAs } = await start(t);
  const cookie = await loginAs('admin.test@example.com', 'Admin-test-only-1');
  const res = await req('/admin/export', { headers: { cookie } });
  assert.equal(res.status, 200);
  assert.match(res.text, /^id,name,email,role,phone/);
});

test('links to pages on this site still redirect', async (t) => {
  const { req } = await start(t);
  const res = await req('/go?to=/notices/1');
  assert.ok([301, 302, 303, 307, 308].includes(res.status), `expected a redirect, got ${res.status}`);
  assert.equal(res.headers.get('location'), '/notices/1');
});
