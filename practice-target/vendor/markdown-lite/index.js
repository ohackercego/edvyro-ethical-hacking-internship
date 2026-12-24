'use strict';
// markdown-lite 0.9.1: a tiny Markdown subset (bold, italics, links, paragraphs).
// Fictional library made for this EdVyro lab.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function render(text) {
  const html = escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
  return html.split(/\n{2,}/).map((p) => `<p>${p}</p>`).join('\n');
}

module.exports = { render, version: '0.9.1' };
