'use strict';
// Two example retests. They FAIL on the original target and should PASS once you fix the weakness.
// Copy this pattern for every finding you fix: the failing run is your "before" evidence, the passing run your "after".
// Run: npm run retest
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

const SEED = {
  users: [{ id: 3, email: 'student.test@example.com', name: 'Test Student', role: 'student', password: 'Student-test-only-1', phone: '+91 01234 59003' }],
  notices: [],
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
  return async (path, options = {}) => {
    const res = await fetch(base + path, { redirect: 'manual', ...options });
    return { status: res.status, text: await res.text(), cookies: res.headers.getSetCookie() };
  };
}

test('RT-example-1: the login cookie cannot be read by page scripts (HttpOnly)', async (t) => {
  const req = await start(t);
  const res = await req('/login', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'student.test@example.com', password: 'Student-test-only-1' }) });
  assert.equal(res.status, 200);
  assert.ok(res.cookies.length > 0, 'no cookie was set');
  for (const cookie of res.cookies) assert.match(cookie, /;\s*HttpOnly/i, `cookie without HttpOnly: ${cookie}`);
});

test('RT-example-2: /files refuses names that leave the uploads folder', async (t) => {
  const req = await start(t);
  const res = await req('/files?name=../package.json');
  assert.ok(res.status === 400 || res.status === 404, `expected 400 or 404, got ${res.status}`);
  assert.doesNotMatch(res.text, /"dependencies"/, 'the project file was returned');
});
