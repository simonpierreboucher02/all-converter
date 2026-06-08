import fs from 'node:fs';
import path from 'node:path';
import { run, resolveTool } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';
import { zipDir } from './archive.js';

export async function pdfConvert(job, input, progress, outDir) {
  const op = job.operation || 'convert';
  const to = (job.outputFormat || '').toLowerCase();

  if (op === 'merge') return mergePdf(job, progress, outDir);
  if (op === 'split') return splitPdf(job, input, progress, outDir);
  if (op === 'compress') return compressPdf(job, input, progress, outDir);
  if (op === 'rotate') return rotatePdf(job, input, progress, outDir);
  if (op === 'ocr') return ocrPdf(job, input, progress, outDir);
  if (op === 'extract-text' || to === 'txt') return pdfToText(job, input, progress, outDir);

  if (to === 'png' || to === 'jpg' || to === 'jpeg') return pdfToImages(job, input, to, progress, outDir);
  if (['docx', 'odt', 'rtf', 'html', 'md', 'markdown', 'epub'].includes(to)) return pdfToDoc(job, input, to, progress, outDir);

  throw err('UNSUPPORTED', `PDF to ${to || op} is not supported yet.`);
}

async function pdfToText(job, input, progress, outDir) {
  progress(40, 'Extracting text');
  const target = path.join(outDir, `${baseName(input.name)}.txt`);
  await run('pdftotext', ['-layout', input.path, target]);
  progress(90, 'Finalizing');
  return single(target, 'txt', 'document');
}

async function pdfToImages(job, input, to, progress, outDir) {
  progress(30, 'Rendering pages');
  const dpi = Number(job.options?.dpi) || 150;
  const fmt = to === 'jpg' || to === 'jpeg' ? 'jpeg' : 'png';
  const prefix = path.join(outDir, 'pages', baseName(input.name));
  fs.mkdirSync(path.dirname(prefix), { recursive: true });
  await run('pdftoppm', [`-${fmt === 'jpeg' ? 'jpeg' : 'png'}`, '-r', String(dpi), input.path, prefix]);
  progress(70, 'Packaging images');
  const imgs = fs.readdirSync(path.dirname(prefix)).filter((f) => f.endsWith(fmt === 'jpeg' ? '.jpg' : '.png'));
  if (imgs.length === 1) {
    const only = path.join(path.dirname(prefix), imgs[0]);
    return single(only, fmt === 'jpeg' ? 'jpg' : 'png', 'image');
  }
  const zip = path.join(outDir, `${baseName(input.name)}_pages.zip`);
  await zipDir(path.dirname(prefix), zip);
  return single(zip, 'zip', 'archive');
}

async function pdfToDoc(job, input, to, progress, outDir) {
  progress(40, 'Converting via LibreOffice');
  const filter = to === 'markdown' ? 'md' : to;
  await run(['soffice', 'libreoffice'], ['--headless', '--infilter=writer_pdf_import', '--convert-to', filter, '--outdir', outDir, input.path], {
    timeout: 1000 * 60 * 5, env: { ...process.env, HOME: outDir },
  });
  const produced = path.join(outDir, `${baseName(input.name)}.${filter}`);
  if (!fs.existsSync(produced)) throw err('CONVERSION_FAILED', 'The conversion failed. Please try again.');
  progress(90, 'Finalizing');
  return single(produced, filter, 'document');
}

async function mergePdf(job, progress, outDir) {
  const inputs = job._inputs || [];
  if (inputs.length < 2) throw err('NEED_FILES', 'Select at least two PDF files to merge.');
  progress(40, `Merging ${inputs.length} PDFs`);
  const target = path.join(outDir, 'merged.pdf');
  const pdfunite = resolveTool('pdfunite');
  if (pdfunite) {
    await run('pdfunite', [...inputs.map((i) => i.path), target]);
  } else {
    await run('qpdf', ['--empty', '--pages', ...inputs.map((i) => i.path), '--', target]);
  }
  progress(90, 'Finalizing');
  return single(target, 'pdf', 'pdf');
}

async function splitPdf(job, input, progress, outDir) {
  progress(40, 'Splitting pages');
  const dir = path.join(outDir, 'split');
  fs.mkdirSync(dir, { recursive: true });
  await run('qpdf', ['--split-pages=1', input.path, path.join(dir, `${baseName(input.name)}-%d.pdf`)]);
  const zip = path.join(outDir, `${baseName(input.name)}_pages.zip`);
  await zipDir(dir, zip);
  progress(90, 'Finalizing');
  return single(zip, 'zip', 'archive');
}

async function compressPdf(job, input, progress, outDir) {
  progress(40, 'Compressing with Ghostscript');
  const level = job.options?.level || 'ebook'; // screen | ebook | printer | prepress
  const target = path.join(outDir, `${baseName(input.name)}_compressed.pdf`);
  await run('gs', [
    '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', `-dPDFSETTINGS=/${level}`,
    '-dNOPAUSE', '-dQUIET', '-dBATCH', `-sOutputFile=${target}`, input.path,
  ], { timeout: 1000 * 60 * 10 });
  progress(90, 'Finalizing');
  return single(target, 'pdf', 'pdf');
}

async function rotatePdf(job, input, progress, outDir) {
  const angle = Number(job.options?.angle) || 90;
  progress(40, `Rotating ${angle}°`);
  const target = path.join(outDir, `${baseName(input.name)}_rotated.pdf`);
  await run('qpdf', ['--rotate', `+${angle}`, input.path, target]);
  progress(90, 'Finalizing');
  return single(target, 'pdf', 'pdf');
}

async function ocrPdf(job, input, progress, outDir) {
  progress(20, 'Rendering pages for OCR');
  const dir = path.join(outDir, 'ocr');
  fs.mkdirSync(dir, { recursive: true });
  const prefix = path.join(dir, 'p');
  await run('pdftoppm', ['-png', '-r', '200', input.path, prefix]);
  const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  progress(40, `Running OCR on ${pages.length} page(s)`);
  let text = '';
  let i = 0;
  for (const p of pages) {
    // Some Leptonica builds (Homebrew) fail to open absolute image paths; run
    // from the image directory and pass the bare filename instead.
    const { stdout } = await run('tesseract', [p, 'stdout', '-l', job.options?.lang || 'eng'], { cwd: dir });
    text += stdout + '\n\n';
    i++;
    progress(40 + Math.round((i / pages.length) * 45), `OCR page ${i}/${pages.length}`);
  }
  const target = path.join(outDir, `${baseName(input.name)}_ocr.txt`);
  fs.writeFileSync(target, text);
  return single(target, 'txt', 'document');
}

function single(p, ext, category) {
  return { path: p, name: path.basename(p), ext, mimeType: mimeFor(ext), category };
}
