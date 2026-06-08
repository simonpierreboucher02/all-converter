import fs from 'node:fs';
import path from 'node:path';
import { run } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';
import { zipDir } from './archive.js';

export async function convertPresentation(job, input, progress, outDir) {
  const to = (job.outputFormat || 'pdf').toLowerCase();
  progress(40, `Converting presentation to ${to.toUpperCase()}`);

  if (to === 'png' || to === 'jpg' || to === 'jpeg') {
    // PPTX -> PDF -> images
    await run(['soffice', 'libreoffice'], ['--headless', '--convert-to', 'pdf', '--outdir', outDir, input.path], {
      timeout: 1000 * 60 * 5, env: { ...process.env, HOME: outDir },
    });
    const pdf = path.join(outDir, `${baseName(input.name)}.pdf`);
    if (!fs.existsSync(pdf)) throw err('CONVERSION_FAILED', 'The conversion failed. Please try again.');
    const dir = path.join(outDir, 'slides');
    fs.mkdirSync(dir, { recursive: true });
    const fmt = to === 'jpg' || to === 'jpeg' ? 'jpeg' : 'png';
    await run('pdftoppm', [`-${fmt}`, '-r', '150', pdf, path.join(dir, 'slide')]);
    const zip = path.join(outDir, `${baseName(input.name)}_slides.zip`);
    await zipDir(dir, zip);
    progress(90, 'Finalizing');
    return single(zip, 'zip', 'archive');
  }

  const filter = to === 'markdown' ? 'md' : to;
  await run(['soffice', 'libreoffice'], ['--headless', '--convert-to', filter, '--outdir', outDir, input.path], {
    timeout: 1000 * 60 * 5, env: { ...process.env, HOME: outDir },
  });
  const produced = path.join(outDir, `${baseName(input.name)}.${filter}`);
  if (!fs.existsSync(produced)) throw err('CONVERSION_FAILED', 'The conversion failed. Please try again.');
  progress(90, 'Finalizing');
  return single(produced, filter, to === 'pdf' ? 'pdf' : 'presentation');
}

function single(p, ext, category) {
  return { path: p, name: path.basename(p), ext, mimeType: mimeFor(ext), category };
}
