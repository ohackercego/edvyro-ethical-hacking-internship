'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const seed = require('./data');
const views = require('./views');
const md = require('../vendor/markdown-lite');

const UPLOADS = path.join(__dirname, '..', 'uploads');
const config = {
  sessionSecret: process.env.SESSION_SECRET || 'change-me',
  debug: process.env.DEBUG !== 'false',
  adminEmail: 'admin@vidyanta.example',
  // Documented defaults from old demo copies: never allowed to log in.
  defaultPasswords: ['admin123', 'password', 'change-me'],
  uploads: UPLOADS,
};

const today = () => new Date().toISOString().slice(0, 10);

// options.data: seed data in the same shape as src/data.js (the tests pass their own).
// options.log: where log lines go (the tests pass a function that keeps them).
function createApp(options = {}) {
  const db = structuredClone(options.data || seed);
  const log = options.log || ((...args) => console.log(...args));
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Security headers; Express's banner is switched off.
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Content-Security-Policy', "default-src 'self'; style-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'self'");
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Session ids are random and live on the server; the cookie carries only the id.
  const sessions = new Map();
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

  function sessionIdFrom(req) {
    const cookie = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith('session='));
    return cookie ? decodeURIComponent(cookie.slice('session='.length)) : null;
  }

  function currentUser(req) {
    const id = sessionIdFrom(req);
    if (!id) return null;
    const session = sessions.get(id);
    if (!session) return null;
    if (session.expires < Date.now()) {
      sessions.delete(id);
      return null;
    }
    return db.users.find((u) => u.id === session.userId) || null;
  }

  function requireLogin(req, res, next) {
    req.user = currentUser(req);
    if (!req.user) return res.status(401).json({ error: 'Please log in.' });
    next();
  }

  const usersById = () => Object.fromEntries(db.users.map((u) => [u.id, u]));

  app.get('/', (req, res) => res.send(views.home(db.notices, currentUser(req))));

  app.get('/notices/:id', (req, res) => {
    const notice = db.notices.find((n) => n.id === Number(req.params.id));
    if (!notice) return res.status(404).send(views.notFound(currentUser(req)));
    const comments = db.comments.filter((c) => c.noticeId === notice.id);
    res.send(views.notice(notice, comments, usersById(), currentUser(req)));
  });

  app.post('/notices/:id/comments', (req, res) => {
    const user = currentUser(req);
    if (!user) return res.redirect('/login');
    const noticeId = Number(req.params.id);
    const text = String(req.body.text || '').trim().slice(0, 500);
    if (text) db.comments.push({ id: db.comments.length + 1, noticeId, author: user.id, text, created: today() });
    res.redirect(`/notices/${noticeId}`);
  });

  app.post('/notices', requireLogin, (req, res) => {
    if (!['faculty', 'admin'].includes(req.user.role)) return res.status(403).json({ error: 'Only faculty can post notices.' });
    const title = String(req.body.title || '').trim().slice(0, 120);
    const body = String(req.body.body || '').trim().slice(0, 5000);
    if (!title || !body) return res.status(400).json({ error: 'Title and body are required.' });
    const notice = { id: db.notices.length + 1, title, body, author: req.user.id, created: today() };
    db.notices.push(notice);
    res.status(201).json(notice);
  });

  app.get('/search', (req, res) => {
    const q = String(req.query.q || '');
    const needle = q.toLowerCase();
    const results = db.notices.filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(needle));
    res.send(views.search(q, results, currentUser(req)));
  });

  app.get('/login', (req, res) => res.send(views.login('', currentUser(req))));

  const failedLogins = new Map();
  const MAX_FAILURES = 5;
  const FAILURE_WINDOW_MS = 15 * 60 * 1000;

  app.post('/login', (req, res) => {
    log('login_attempt', { email: String(req.body.email || '').slice(0, 120), ip: req.ip });
    const { email, password } = req.body;
    const wantsJson = req.is('application/json');
    const throttleKey = String(email || '').toLowerCase() + '|' + (req.ip || '');
    const record = failedLogins.get(throttleKey);
    if (record && record.count >= MAX_FAILURES && record.until > Date.now()) {
      return res.status(429).json({ error: 'Too many failed attempts. Try again in a few minutes.' });
    }
    const fail = (message) => {
      const current = failedLogins.get(throttleKey) || { count: 0, until: 0 };
      current.count += 1;
      current.until = Date.now() + FAILURE_WINDOW_MS;
      failedLogins.set(throttleKey, current);
      log('login_failed', { email: String(email || '').slice(0, 120), ip: req.ip });
      return wantsJson ? res.status(401).json({ error: message }) : res.status(401).send(views.login(message, null));
    };
    // One message for both cases, so the answer cannot be used to find accounts.
    const user = db.users.find((u) => u.email === email);
    const isDefault = user && config.defaultPasswords.includes(String(user.password));
    if (!user || isDefault || user.password !== password) return fail('Invalid email or password.');
    log('login_success', { userId: user.id, ip: req.ip });
    failedLogins.delete(throttleKey);
    const id = crypto.randomBytes(32).toString('hex');
    sessions.set(id, { userId: user.id, expires: Date.now() + SESSION_TTL_MS });
    res.cookie('session', id, { httpOnly: true, sameSite: 'lax', maxAge: SESSION_TTL_MS, secure: req.secure });
    return wantsJson ? res.json({ id: user.id, name: user.name, role: user.role }) : res.redirect('/');
  });

  app.get('/logout', (req, res) => {
    const id = sessionIdFrom(req);
    if (id) sessions.delete(id);
    res.clearCookie('session');
    res.redirect('/');
  });

  app.get('/api/me', requireLogin, (req, res) => {
    const { id, name, email, role } = req.user;
    res.json({ id, name, email, role });
  });

  app.get('/api/notices/:id', (req, res) => {
    const notice = db.notices.find((n) => n.id === Number(req.params.id));
    if (!notice) return res.status(404).json({ error: 'Notice not found.' });
    res.json({ ...notice, html: md.render(notice.body) });
  });

  app.get('/api/users/:id', requireLogin, (req, res) => {
    const id = Number(req.params.id);
    if (req.user.role !== 'admin' && req.user.id !== id) return res.status(403).json({ error: 'You can only read your own record.' });
    const user = db.users.find((u) => u.id === id);
    if (!user) return res.status(404).json({ error: 'No such user.' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone });
  });

  app.patch('/api/profile', requireLogin, (req, res) => {
    // Only the two fields an account owner may change; role, id and email are not copied from the body.
    const next = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) next.name = req.body.name.trim().slice(0, 80);
    if (typeof req.body.phone === 'string' && req.body.phone.trim()) next.phone = req.body.phone.trim().slice(0, 30);
    Object.assign(req.user, next);
    const { id, name, role, phone } = req.user;
    res.json({ id, name, role, phone });
  });

  app.get('/files', (req, res) => {
    const name = String(req.query.name || '');
    // Simple names only, and the resolved path must stay inside the uploads folder.
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name.includes('..')) {
      return res.status(400).type('text/plain').send('Invalid file name.');
    }
    const file = path.resolve(UPLOADS, name);
    if (!file.startsWith(path.resolve(UPLOADS) + path.sep)) {
      return res.status(400).type('text/plain').send('Invalid file name.');
    }
    fs.readFile(file, 'utf8', (err, text) => {
      if (err) return res.status(404).type('text/plain').send('File not found.');
      res.type('text/plain').send(text);
    });
  });

  app.get('/admin/export', requireLogin, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only an admin can export the user list.' });
    const rows = db.users.map((u) => [u.id, u.name, u.email, u.role, u.phone].join(','));
    res.type('text/csv').send(['id,name,email,role,phone', ...rows].join('\n') + '\n');
  });

  app.get('/go', (req, res) => {
    const to = String(req.query.to || '/');
    if (!to.startsWith('/') || to.startsWith('//')) return res.status(400).json({ error: 'Only links on this site are allowed.' });
    return res.redirect(to);
  });

  // The details go to the server log; the client gets a short message.
  app.use((err, req, res, next) => {
    log('unhandled_error', { message: err && err.message });
    res.status(500).type('text/plain').send('Something went wrong.');
  });

  return app;
}

module.exports = { createApp };
