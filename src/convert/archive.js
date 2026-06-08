import fs from 'node:fs';
import path from 'node:path';
import { run, resolveTool } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';

export async function archiveConvert(job, input, progress, outDir) {
  const op = job.operation || (job.outputFormat === 'extract' ? 'extract' : 'convert');
  const from = (input.ext || '').toLowerCase();
  const to = (job.outputFormat || '').toLowerCase();

  if (op === 'extract' || to === 'extract' || to === 'files') {
    return extractArchive(job, input, progress, outDir);
  }
  if (op === 'list') {
    return listArchive(input);
  }
  // Convert archive to zip (rar/7z/tar -> zip): extract then re-zip.
  if (to === 'zip') {
    progress(30, 'Extracting source archive');
    const work = path.join(outDir, 'work');
    fs.mkdirSync(work, { recursive: true });
    await extractTo(input, work);
    progress(60, 'Repackaging as ZIP');
    const target = path.join(outDir, `${baseName(input.name)}.zip`);
    await zipDir(work, target);
    progress(90, 'Finalizing');
    return single(target, 'zip', 'archive');
  }
  throw err('UNSUPPORTED', `Archive operation ${op}/${to} not supported.`);
}

async function extractArchive(job, input, progress, outDir) {
  progress(40, 'Extracting archive');
  const work = path.join(outDir, 'extracted');
  fs.mkdirSync(work, { recursive: true });
  await extractTo(input, work);
  progress(70, 'Packaging extracted files');
  const target = path.join(outDir, `${baseName(input.name)}_extracted.zip`);
  await zipDir(work, target);
  progress(90, 'Finalizing');
  return single(target, 'zip', 'archive');
}

async function extractTo(input, dest) {
  const ext = (input.ext || '').toLowerCase();
  if (ext === 'zip') {
    await run('unzip', ['-o', '-qq', input.path, '-d', dest]);
  } else if (ext === 'tar') {
    await run('tar', ['-xf', input.path, '-C', dest]);
  } else if (ext === 'gz' || ext === 'tgz') {
    await run('tar', ['-xzf', input.path, '-C', dest]).catch(async () => {
      // Plain .gz of a single file
      await run('gzip', ['-dc', input.path], {}).then(({ stdout }) =>
        fs.writeFileSync(path.join(dest, baseName(input.name)), stdout));
    });
  } else if (ext === 'bz2') {
    await run('tar', ['-xjf', input.path, '-C', dest]);
  } else if (ext === '7z' || ext === 'rar') {
    const sevenzip = resolveTool('7zz', '7z');
    if (!sevenzip) throw err('TOOL_MISSING', 'This archive type is not supported on the server.');
    await run(['7zz', '7z'], ['x', '-y', `-o${dest}`, input.path]);
  } else {
    throw err('UNSUPPORTED', `Cannot extract ${ext} archives.`);
  }
}

async function listArchive(input) {
  const ext = (input.ext || '').toLowerCase();
  let listing = '';
  if (ext === 'zip') listing = (await run('unzip', ['-l', input.path])).stdout;
  else if (ext === 'tar' || ext === 'gz' || ext === 'tgz' || ext === 'bz2') listing = (await run('tar', ['-tf', input.path])).stdout;
  else listing = (await run(['7zz', '7z'], ['l', input.path])).stdout;
  return { inline: listing, ext: 'txt', category: 'archive' };
}

/** Zip the *contents* of a directory into destZip. */
export async function zipDir(dir, destZip) {
  // `zip -r -j`? We want to preserve structure relative to dir.
  await run('zip', ['-r', '-q', destZip, '.'], { cwd: dir });
}

function single(p, ext, category) {
  return { path: p, name: path.basename(p), ext, mimeType: mimeFor(ext), category };
}
