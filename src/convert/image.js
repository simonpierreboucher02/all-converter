import path from 'node:path';
import { run, resolveTool } from '../lib/tools.js';
import { baseName, mimeFor, err } from './helpers.js';

// ImageMagick v7 uses `magick`; v6 uses `convert`.
function magickArgs(extra) {
  const v7 = resolveTool('magick');
  return v7 ? extra : extra; // both invoked via run(['magick','convert'])
}

export async function convertImage(job, input, progress, outDir) {
  const out = (job.outputFormat || 'png').toLowerCase();
  const opts = job.options || {};
  const target = path.join(outDir, `${baseName(input.name)}.${out}`);
  progress(30, `Converting image to ${out.toUpperCase()}`);

  const pre = [];
  const post = [];

  if (opts.resize) {
    // e.g. "800x600", "50%"
    pre.push('-resize', String(opts.resize));
  }
  if (opts.rotate) pre.push('-rotate', String(Number(opts.rotate) || 0));
  if (opts.removeMetadata) post.push('-strip');
  if (opts.quality) post.push('-quality', String(Math.min(100, Math.max(1, Number(opts.quality)))));
  else if (['jpg', 'jpeg', 'webp', 'avif'].includes(out)) post.push('-quality', '85');

  let source = input.path;
  // ICO favicons: constrain to standard sizes if requested.
  if (out === 'ico' && !opts.resize) post.push('-define', 'icon:auto-resize=16,32,48,64');

  const args = [source, ...pre, ...post, target];
  await run(['magick', 'convert'], magickArgs(args));
  progress(90, 'Finalizing');

  return { path: target, name: path.basename(target), ext: out, mimeType: mimeFor(out), category: 'image' };
}

export async function imageInfo(input) {
  try {
    const { stdout } = await run(['magick', 'convert'], ['identify', '-format', '%wx%h %m', input.path]);
    return stdout.trim();
  } catch {
    return null;
  }
}
