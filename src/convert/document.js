import fs from 'node:fs';
import path from 'node:path';
import { run, hasTool } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';

// Formats Pandoc handles well (lightweight, fast).
const PANDOC_IN = new Set(['md', 'markdown', 'html', 'htm', 'txt', 'docx', 'rtf', 'epub']);
const PANDOC_OUT = new Set(['md', 'markdown', 'html', 'txt', 'docx', 'rtf', 'epub']);

export async function convertDocument(job, input, progress, outDir) {
  const from = (input.ext || '').toLowerCase();
  const to = (job.outputFormat || 'pdf').toLowerCase();
  progress(30, `Converting ${from.toUpperCase()} to ${to.toUpperCase()}`);

  // HTML/Markdown text-only fast paths handled by dev tools elsewhere, but full
  // document conversions go through Pandoc or LibreOffice.

  // PDF output: Pandoc needs a LaTeX engine; LibreOffice is more reliable.
  const preferLibre =
    to === 'pdf' || to === 'odt' || from === 'doc' || from === 'odt' ||
    (!PANDOC_IN.has(from) || !PANDOC_OUT.has(to));

  if (preferLibre && hasTool('soffice', 'libreoffice')) {
    return viaLibreOffice(input, to, outDir, progress);
  }
  if (PANDOC_IN.has(from) && PANDOC_OUT.has(to) && hasTool('pandoc')) {
    return viaPandoc(input, to, outDir, progress);
  }
  if (hasTool('soffice', 'libreoffice')) {
    return viaLibreOffice(input, to, outDir, progress);
  }
  throw err('UNSUPPORTED', `Converting ${from} to ${to} is not available on this server.`);
}

async function viaPandoc(input, to, outDir, progress) {
  const filter = to === 'markdown' ? 'md' : to;
  const target = path.join(outDir, `${baseName(input.name)}.${filter}`);
  progress(50, 'Running Pandoc');
  const args = [input.path, '-o', target];
  if (filter === 'html') args.push('-s');
  await run('pandoc', args, { timeout: 1000 * 60 * 3 });
  progress(90, 'Finalizing');
  return single(target, filter, 'document');
}

async function viaLibreOffice(input, to, outDir, progress) {
  const filter = to === 'markdown' ? 'md' : to;
  progress(50, 'Running LibreOffice');
  await run(['soffice', 'libreoffice'], ['--headless', '--convert-to', filter, '--outdir', outDir, input.path], {
    timeout: 1000 * 60 * 5, env: { ...process.env, HOME: outDir },
  });
  const produced = path.join(outDir, `${baseName(input.name)}.${filter}`);
  if (!fs.existsSync(produced)) throw err('CONVERSION_FAILED', 'The conversion failed. Please try again.');
  progress(90, 'Finalizing');
  return single(produced, filter, to === 'pdf' ? 'pdf' : 'document');
}

function single(p, ext, category) {
  return { path: p, name: path.basename(p), ext, mimeType: mimeFor(ext), category };
}
