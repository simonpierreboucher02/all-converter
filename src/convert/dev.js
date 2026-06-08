import crypto from 'node:crypto';
import yaml from 'js-yaml';
import { XMLParser } from 'fast-xml-parser';

// Each function takes a string (and optional opts) and returns a string, or
// throws an Error with .userMessage for clean client errors.

export const dev = {
  'json-format': (s, o = {}) => JSON.stringify(JSON.parse(s), null, o.indent || 2),
  'json-minify': (s) => JSON.stringify(JSON.parse(s)),
  'json-validate': (s) => { JSON.parse(s); return 'Valid JSON'; },
  'yaml-to-json': (s) => JSON.stringify(yaml.load(s), null, 2),
  'json-to-yaml': (s) => yaml.dump(JSON.parse(s), { lineWidth: 120 }),
  'xml-to-json': (s) => JSON.stringify(new XMLParser({ ignoreAttributes: false }).parse(s), null, 2),
  'base64-encode': (s) => Buffer.from(s, 'utf8').toString('base64'),
  'base64-decode': (s) => Buffer.from(s, 'base64').toString('utf8'),
  'url-encode': (s) => encodeURIComponent(s),
  'url-decode': (s) => decodeURIComponent(s),
  'md-to-html': (s) => markdownToHtml(s),
  'html-to-md': (s) => htmlToMarkdown(s),
  'hash': (s, o = {}) => crypto.createHash(o.algorithm || 'sha256').update(s, 'utf8').digest('hex'),
  'uuid': () => crypto.randomUUID(),
  'sql-format': (s) => formatSql(s),
  'csv-validate': (s) => validateCsv(s),
};

export function runDev(name, input, opts) {
  const fn = dev[name];
  if (!fn) {
    const e = new Error('Unknown developer tool.');
    e.userMessage = 'Unknown tool.';
    e.status = 404;
    throw e;
  }
  try {
    return fn(input ?? '', opts || {});
  } catch (e) {
    const err = new Error(e.message);
    err.userMessage = 'Invalid input for this tool: ' + e.message;
    err.status = 400;
    throw err;
  }
}

// --- minimal markdown <-> html (no deps) -----------------------------------

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inCode = false, inList = false;
  const inline = (t) =>
    escapeHtml(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  for (let line of lines) {
    if (/^```/.test(line)) {
      if (inCode) { out.push('</code></pre>'); inCode = false; }
      else { out.push('<pre><code>'); inCode = true; }
      continue;
    }
    if (inCode) { out.push(escapeHtml(line)); continue; }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { if (inList) { out.push('</ul>'); inList = false; } out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    const li = line.match(/^[-*+]\s+(.*)$/);
    if (li) { if (!inList) { out.push('<ul>'); inList = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
    if (inList) { out.push('</ul>'); inList = false; }
    if (line.trim() === '') out.push('');
    else out.push(`<p>${inline(line)}</p>`);
  }
  if (inList) out.push('</ul>');
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}

function htmlToMarkdown(html) {
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<h([1-6])[^>]*>/gi, (_, n) => '\n' + '#'.repeat(Number(n)) + ' ')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<strong[^>]*>|<b[^>]*>/gi, '**').replace(/<\/strong>|<\/b>/gi, '**')
    .replace(/<em[^>]*>|<i[^>]*>/gi, '*').replace(/<\/em>|<\/i>/gi, '*')
    .replace(/<code[^>]*>/gi, '`').replace(/<\/code>/gi, '`')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatSql(sql) {
  const kw = /\b(SELECT|FROM|WHERE|AND|OR|INSERT INTO|VALUES|UPDATE|SET|DELETE|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|ON|GROUP BY|ORDER BY|HAVING|LIMIT|CREATE TABLE|ALTER TABLE|DROP TABLE)\b/gi;
  return sql.replace(/\s+/g, ' ').trim()
    .replace(kw, (m) => '\n' + m.toUpperCase())
    .replace(/^\n/, '')
    .replace(/,\s*/g, ',\n  ');
}

function validateCsv(s) {
  const lines = s.replace(/\r\n/g, '\n').split('\n').filter((l) => l.length);
  if (!lines.length) throw new Error('empty input');
  const cols = lines[0].split(',').length;
  const bad = [];
  lines.forEach((l, i) => { const c = l.split(',').length; if (c !== cols) bad.push(`line ${i + 1}: ${c} columns (expected ${cols})`); });
  return bad.length ? 'Issues found:\n' + bad.join('\n') : `Valid CSV — ${lines.length} rows, ${cols} columns`;
}
