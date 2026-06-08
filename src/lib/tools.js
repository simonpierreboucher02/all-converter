import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import which from './which.js';

const pexec = promisify(execFile);

// Cache of resolved binary paths.
const cache = new Map();

const OVERRIDES = {
  ffmpeg: process.env.FFMPEG_PATH,
  magick: process.env.MAGICK_PATH,
  soffice: process.env.SOFFICE_PATH,
  pandoc: process.env.PANDOC_PATH,
};

/**
 * Resolve a binary, checking a list of candidate names. Returns the absolute
 * path or null when none is found.
 */
export function resolveTool(...candidates) {
  const key = candidates.join('|');
  if (cache.has(key)) return cache.get(key);
  let found = null;
  for (const c of candidates) {
    if (OVERRIDES[c]) { found = OVERRIDES[c]; break; }
    const p = which(c);
    if (p) { found = p; break; }
  }
  cache.set(key, found);
  return found;
}

export function hasTool(...candidates) {
  return !!resolveTool(...candidates);
}

/**
 * Run a CLI tool. Throws a clean Error if the tool is missing.
 */
export async function run(candidates, args, opts = {}) {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const bin = resolveTool(...list);
  if (!bin) {
    const err = new Error(`Required tool not installed on server: ${list.join(' / ')}`);
    err.code = 'TOOL_MISSING';
    err.userMessage = 'This conversion is temporarily unavailable on the server.';
    throw err;
  }
  return pexec(bin, args, {
    maxBuffer: 1024 * 1024 * 64,
    timeout: opts.timeout || 1000 * 60 * 10,
    ...opts,
  });
}

// Snapshot of available engines (for /api/health and capability gating).
export function engineStatus() {
  return {
    ffmpeg: hasTool('ffmpeg'),
    imagemagick: hasTool('magick', 'convert'),
    libreoffice: hasTool('soffice', 'libreoffice'),
    pandoc: hasTool('pandoc'),
    qpdf: hasTool('qpdf'),
    ghostscript: hasTool('gs'),
    tesseract: hasTool('tesseract'),
    poppler: hasTool('pdftotext'),
    sevenzip: hasTool('7zz', '7z'),
    calibre: hasTool('ebook-convert'),
  };
}
