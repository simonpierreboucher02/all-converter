import fs from 'node:fs';
import path from 'node:path';
import { run, hasTool } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';

export async function convertEbook(job, input, progress, outDir) {
  const from = (input.ext || '').toLowerCase();
  const to = (job.outputFormat || 'epub').toLowerCase();
  progress(30, `Converting ebook ${from.toUpperCase()} to ${to.toUpperCase()}`);

  // Calibre handles all ebook formats best.
  if (hasTool('ebook-convert')) {
    const target = path.join(outDir, `${baseName(input.name)}.${to}`);
    progress(50, 'Running Calibre');
    await run('ebook-convert', [input.path, target], { timeout: 1000 * 60 * 8 });
    progress(90, 'Finalizing');
    return single(target, to, 'ebook');
  }

  // Fallbacks via Pandoc for epub<->html/md/txt/docx, or LibreOffice/Pandoc for PDF.
  const pandocOk = ['epub', 'html', 'md', 'markdown', 'txt', 'docx'].includes(from) &&
                   ['epub', 'html', 'md', 'markdown', 'txt', 'docx', 'pdf'].includes(to);
  if (pandocOk && hasTool('pandoc') && to !== 'pdf') {
    const filter = to === 'markdown' ? 'md' : to;
    const target = path.join(outDir, `${baseName(input.name)}.${filter}`);
    await run('pandoc', [input.path, '-o', target], { timeout: 1000 * 60 * 5 });
    return single(target, filter, 'ebook');
  }
  throw err('UNSUPPORTED', `Converting ${from} to ${to} requires Calibre, which is not installed.`);
}

function single(p, ext, category) {
  return { path: p, name: path.basename(p), ext, mimeType: mimeFor(ext), category };
}
