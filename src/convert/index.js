import fs from 'node:fs';
import path from 'node:path';
import * as storage from '../lib/storage.js';
import { categoryOf, err, fileSize } from './helpers.js';
import { convertImage } from './image.js';
import { convertVideo, convertAudio } from './video.js';
import { convertData } from './data.js';
import { pdfConvert } from './pdf.js';
import { archiveConvert } from './archive.js';
import { convertDocument } from './document.js';
import { convertEbook } from './ebook.js';
import { convertPresentation } from './presentation.js';

/**
 * Execute a conversion job. `progress(percent, message)` reports progress.
 * Returns { outputFileId, category }.
 */
export async function runConversion(job, progress) {
  const inputFile = storage.get(job.inputFileId);
  if (!inputFile) throw err('INPUT_MISSING', 'The input file is no longer available.');

  const input = {
    path: inputFile.storedPath,
    ext: (inputFile.extension || path.extname(inputFile.storedPath).slice(1)).toLowerCase(),
    name: inputFile.originalName || path.basename(inputFile.storedPath),
  };

  // Resolve additional inputs for multi-file operations (e.g. PDF merge).
  if (job.options?.inputFileIds?.length) {
    job._inputs = job.options.inputFileIds
      .map((id) => storage.get(id))
      .filter(Boolean)
      .map((f) => ({ path: f.storedPath, ext: f.extension, name: f.originalName }));
  }

  // Determine category: explicit override, then operation hints, then extension.
  let category = job.category;
  if (!category) {
    if (['merge', 'split', 'compress', 'rotate', 'ocr', 'extract-text'].includes(job.operation)) category = 'pdf';
    else category = categoryOf(input.ext);
  }
  if (!category) throw err('UNSUPPORTED', `Unsupported file type: .${input.ext}`);

  // Output directory inside the (new) output file's storage dir.
  const alloc = storage.allocate({ originalName: input.name, sourceType: 'output' });
  const outDir = path.join(alloc.dir, 'out');
  fs.mkdirSync(outDir, { recursive: true });

  progress(15, `Processing ${category} file`);

  // Special cross-category routes.
  const to = (job.outputFormat || '').toLowerCase();
  let result;
  if (category === 'image' && to === 'pdf') {
    result = await convertImage(job, input, progress, outDir); // ImageMagick writes PDF
    result.category = 'pdf';
  } else {
    result = await dispatch(category, job, input, progress, outDir);
  }

  // Inline result (e.g. archive listing) — store as a .txt.
  if (result.inline !== undefined) {
    const target = path.join(outDir, 'result.txt');
    fs.writeFileSync(target, result.inline);
    result = { path: target, name: 'result.txt', ext: 'txt', mimeType: 'text/plain', category: result.category };
  }

  // Register the produced file.
  const finalPath = alloc.storedPath.replace(/[^/]+$/, result.name);
  fs.renameSync(result.path, finalPath);
  const outObj = storage.register({
    id: alloc.id,
    originalName: result.name,
    storedPath: finalPath,
    mimeType: result.mimeType,
    extension: result.ext,
    sizeBytes: fileSize(finalPath),
    sourceType: 'output',
  });

  return { outputFileId: outObj.id, category: result.category || category };
}

async function dispatch(category, job, input, progress, outDir) {
  switch (category) {
    case 'image': return convertImage(job, input, progress, outDir);
    case 'video': return convertVideo(job, input, progress, outDir);
    case 'audio': return convertAudio(job, input, progress, outDir);
    case 'pdf': return pdfConvert(job, input, progress, outDir);
    case 'data': return convertData(job, input, progress, outDir);
    case 'document': return convertDocument(job, input, progress, outDir);
    case 'presentation': return convertPresentation(job, input, progress, outDir);
    case 'ebook': return convertEbook(job, input, progress, outDir);
    case 'archive': return archiveConvert(job, input, progress, outDir);
    default: throw err('UNSUPPORTED', `Category ${category} is not supported.`);
  }
}
