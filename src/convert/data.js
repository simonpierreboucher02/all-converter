import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';
import { run } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';

const TEXT = new Set(['csv', 'tsv', 'json', 'xml', 'yaml', 'yml', 'sql']);
const SHEET = new Set(['xlsx', 'xls']);

export async function convertData(job, input, progress, outDir) {
  const from = (input.ext || '').toLowerCase();
  const to = (job.outputFormat || 'json').toLowerCase();
  const opts = job.options || {};
  progress(30, `Converting ${from.toUpperCase()} to ${to.toUpperCase()}`);

  // Spreadsheet (binary) sources/targets go through LibreOffice.
  if (SHEET.has(from) || SHEET.has(to) || to === 'pdf') {
    return viaLibreOffice(job, input, to, outDir, progress);
  }

  const raw = fs.readFileSync(input.path, 'utf8');
  let rows = null; // array of objects (tabular) when applicable
  let value = null; // arbitrary parsed value

  // Parse source into a JS value.
  if (from === 'csv' || from === 'tsv') {
    rows = parseDelimited(raw, from === 'tsv' ? '\t' : detectDelimiter(raw, opts.delimiter));
    value = rows;
  } else if (from === 'json') {
    value = JSON.parse(raw);
    rows = Array.isArray(value) ? value : null;
  } else if (from === 'yaml' || from === 'yml') {
    value = yaml.load(raw);
    rows = Array.isArray(value) ? value : null;
  } else if (from === 'xml') {
    value = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' }).parse(raw);
    const firstArr = findFirstArray(value);
    rows = firstArr;
  } else {
    throw err('UNSUPPORTED', `Cannot read ${from} files.`);
  }

  // Serialize to target.
  let outText;
  if (to === 'json') {
    outText = JSON.stringify(value, null, 2);
  } else if (to === 'yaml' || to === 'yml') {
    outText = yaml.dump(value, { lineWidth: 120 });
  } else if (to === 'xml') {
    const wrapped = Array.isArray(value) ? { root: { item: value } } : { root: value };
    outText = new XMLBuilder({ format: true, ignoreAttributes: false, attributeNamePrefix: '@_' }).build(wrapped);
  } else if (to === 'csv' || to === 'tsv') {
    if (!rows) rows = toRows(value);
    outText = toDelimited(rows, to === 'tsv' ? '\t' : ',');
  } else if (to === 'sql') {
    if (!rows) rows = toRows(value);
    outText = toSql(rows, opts.table || 'data');
  } else {
    throw err('UNSUPPORTED', `Cannot convert to ${to}.`);
  }

  const target = path.join(outDir, `${baseName(input.name)}.${to}`);
  fs.writeFileSync(target, outText);
  progress(90, 'Finalizing');
  return { path: target, name: path.basename(target), ext: to, mimeType: mimeFor(to), category: 'data' };
}

async function viaLibreOffice(job, input, to, outDir, progress) {
  // LibreOffice converts xlsx<->csv, xlsx->pdf, csv->xlsx, etc.
  const filterTarget = to === 'pdf' ? 'pdf' : to;
  progress(40, 'Running LibreOffice');
  await run(['soffice', 'libreoffice'], [
    '--headless', '--convert-to', filterTarget, '--outdir', outDir, input.path,
  ], { timeout: 1000 * 60 * 5, env: { ...process.env, HOME: outDir } });
  const produced = path.join(outDir, `${baseName(input.name)}.${filterTarget}`);
  if (!fs.existsSync(produced)) throw err('CONVERSION_FAILED', 'The conversion failed. Please try again.');
  progress(90, 'Finalizing');
  return { path: produced, name: path.basename(produced), ext: filterTarget, mimeType: mimeFor(filterTarget), category: 'data' };
}

// --- delimited parsing/serialization --------------------------------------

export function detectDelimiter(text, override) {
  if (override) return override;
  const line = text.split(/\r?\n/).find((l) => l.trim()) || '';
  const counts = { ',': 0, ';': 0, '\t': 0, '|': 0 };
  for (const ch of line) if (ch in counts) counts[ch]++;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] || ',';
}

export function parseDelimited(text, delim) {
  const rows = csvParse(text, delim);
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).filter((r) => r.length && !(r.length === 1 && r[0] === '')).map((r) => {
    const obj = {};
    header.forEach((h, i) => { obj[h || `col${i + 1}`] = r[i] ?? ''; });
    return obj;
  });
}

// RFC-4180-ish CSV parser supporting quotes and embedded delimiters/newlines.
function csvParse(text, delim) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delim) {
      row.push(field); field = '';
    } else if (c === '\n') {
      row.push(field); rows.push(row); row = []; field = '';
    } else if (c === '\r') {
      // handled by \n
    } else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

export function toDelimited(rows, delim) {
  if (!rows.length) return '';
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /["\n\r]|[,;\t|]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [keys.map(esc).join(delim)];
  for (const r of rows) lines.push(keys.map((k) => esc(r[k])).join(delim));
  return lines.join('\n');
}

function toSql(rows, table) {
  if (!rows.length) return `-- no rows\n`;
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const ident = (s) => '`' + String(s).replace(/`/g, '') + '`';
  const lit = (v) => {
    if (v === null || v === undefined || v === '') return 'NULL';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'boolean') return v ? '1' : '0';
    return "'" + String(v).replace(/'/g, "''") + "'";
  };
  const out = [`CREATE TABLE ${ident(table)} (\n  ` + keys.map((k) => `${ident(k)} TEXT`).join(',\n  ') + '\n);', ''];
  for (const r of rows) {
    out.push(`INSERT INTO ${ident(table)} (${keys.map(ident).join(', ')}) VALUES (${keys.map((k) => lit(r[k])).join(', ')});`);
  }
  return out.join('\n') + '\n';
}

function toRows(value) {
  if (Array.isArray(value)) return value.map((v) => (typeof v === 'object' && v ? v : { value: v }));
  if (value && typeof value === 'object') return [value];
  return [{ value }];
}

function findFirstArray(obj) {
  if (Array.isArray(obj)) return obj;
  if (obj && typeof obj === 'object') {
    for (const v of Object.values(obj)) {
      const f = findFirstArray(v);
      if (f) return f;
    }
  }
  return null;
}
