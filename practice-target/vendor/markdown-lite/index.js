'use strict';
// markdown-lite 0.9.2: a tiny Markdown subset (bold, italics, links, paragraphs).
// Fictional library made for this EdVyro lab.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const u = String(url).trim();
  if (/^(https?:|mailto:|\/|\#|\.)/i.test(u)) return u;
  return null;
}

function render(text) {
  const html = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
      const href = safeUrl(url);
      return href ? `<a href="${href}">${label}</a>` : label;
    });
  return html.split(/\n{2,}/).map((p) => `<p>${p}</p>`).join('\n');
}

module.exports = { render, version: '0.9.2' };
