'use strict';
const md = require('../vendor/markdown-lite');

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function page(title, body, user) {
  const who = user
    ? `<span>${esc(user.name)} &middot; ${esc(user.role)}</span> <a href="/logout">Log out</a>`
    : '<a href="/login">Log in</a>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Vidyanta Notice Board</title><link rel="stylesheet" href="/style.css"></head>
<body><header><a class="brand" href="/">Vidyanta Notice Board</a>
<form class="search" action="/search" role="search"><input name="q" placeholder="Search notices" aria-label="Search notices"><button>Search</button></form>
<nav>${who}</nav></header>
<main>${body}</main>
<footer>Practice target made by EdVyro. Every person and notice is fictional. Run it only on your own computer.</footer>
</body></html>`;
}

function list(notices) {
  if (!notices.length) return '<p>No notices found.</p>';
  return `<ul class="notices">${notices.map((n) => `<li><a href="/notices/${n.id}">${esc(n.title)}</a> <time>${esc(n.created)}</time></li>`).join('')}</ul>`;
}

exports.home = (notices, user) => page('Notices', `<h1>Notices</h1>${list(notices)}`, user);

exports.notice = (notice, comments, users, user) => {
  const items = comments.map((c) => {
    const author = users[c.author] ? users[c.author].name : 'Unknown';
    return `<li><strong>${esc(author)}</strong> <time>${esc(c.created)}</time><p>${esc(c.text)}</p></li>`;
  }).join('');
  const form = user
    ? `<form method="post" action="/notices/${notice.id}/comments"><label for="text">Add a comment</label>
<textarea id="text" name="text" rows="3" maxlength="500"></textarea><button>Post comment</button></form>`
    : '<p><a href="/login">Log in</a> to comment.</p>';
  return page(notice.title, `<article><h1>${esc(notice.title)}</h1><time>${esc(notice.created)}</time>${md.render(notice.body)}</article>
<section><h2>Comments</h2><ul class="comments">${items || '<li>No comments yet.</li>'}</ul>${form}</section>`, user);
};

exports.search = (q, results, user) => page('Search', `<h1>Search</h1><p>${results.length} result(s) for <b>${esc(q)}</b></p>${list(results)}`, user);

exports.login = (message, user) => page('Log in', `<h1>Log in</h1>${message ? `<p class="error">${esc(message)}</p>` : ''}
<form method="post" action="/login"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username">
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password">
<button>Log in</button></form>`, user);

exports.notFound = (user) => page('Not found', '<h1>Not found</h1><p>That notice does not exist.</p>', user);
