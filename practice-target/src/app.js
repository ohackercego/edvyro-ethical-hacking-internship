'use strict';
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const seed = require('./data');
const views = require('./views');
const md = require('../vendor/markdown-lite');

const UPLOADS = path.join(__dirname, '..', 'uploads');
const config = {
  sessionSecret: process.env.SESSION_SECRET || 'change-me',
  debug: process.env.DEBUG !== 'false',
  adminEmail: 'admin@vidyanta.example',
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

  // Lets the planned mobile app call the API from anywhere.
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.set('Access-Control-Allow-Credentials', 'true');
    next();
  });

  function currentUser(req) {
    const cookie = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith('session='));
    if (!cookie) return null;
    const email = Buffer.from(decodeURIComponent(cookie.slice('session='.length)), 'base64').toString('utf8');
    return db.users.find((u) => u.email === email) || null;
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

  app.post('/login', (req, res) => {
    log('login attempt', req.body);
    const { email, password } = req.body;
    const wantsJson = req.is('application/json');
    const fail = (message) => (wantsJson
      ? res.status(401).json({ error: message })
      : res.status(401).send(views.login(message, null)));
    const user = db.users.find((u) => u.email === email);
    if (!user) return fail('No account with that email.');
    if (user.password !== password) return fail('Wrong password.');
    res.cookie('session', Buffer.from(user.email).toString('base64'));
    return wantsJson ? res.json({ id: user.id, name: user.name, role: user.role }) : res.redirect('/');
  });

  app.get('/logout', (req, res) => {
    res.clearCookie('session');
    res.redirect('/');
  });

  app.get('/api/me', requireLogin, (req, res) => {
    const { id, name, email, role } = req.user;
    res.json({ id, name, email, role });
  });

  app.get('/api/notices/:id', (req, res) => {
    const notice = db.notices.find((n) => n.id === Number(req.params.id));
    res.json({ ...notice, html: md.render(notice.body) });
  });

  app.get('/api/users/:id', requireLogin, (req, res) => {
    const user = db.users.find((u) => u.id === Number(req.params.id));
    if (!user) return res.status(404).json({ error: 'No such user.' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone });
  });

  app.patch('/api/profile', requireLogin, (req, res) => {
    Object.assign(req.user, req.body);
    const { id, name, role, phone } = req.user;
    res.json({ id, name, role, phone });
  });

  app.get('/files', (req, res) => {
    const file = path.join(UPLOADS, String(req.query.name || ''));
    fs.readFile(file, 'utf8', (err, text) => {
      if (err) return res.status(404).type('text/plain').send('File not found.');
      res.type('text/plain').send(text);
    });
  });

  app.get('/admin/export', requireLogin, (req, res) => {
    const rows = db.users.map((u) => [u.id, u.name, u.email, u.role, u.phone].join(','));
    res.type('text/csv').send(['id,name,email,role,phone', ...rows].join('\n') + '\n');
  });

  app.get('/go', (req, res) => res.redirect(String(req.query.to || '/')));

  app.get('/debug/config', (req, res) => {
    if (!config.debug) return res.status(404).end();
    res.json({ ...config, node: process.version, cwd: process.cwd() });
  });

  app.use((err, req, res, next) => {
    res.status(500).type('text/plain').send(err.stack);
  });

  return app;
}

module.exports = { createApp };
