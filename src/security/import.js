import fs from 'node:fs';
import { assertSafeUrl } from './ssrf.js';
import config from '../config.js';

const UA = 'AllConverterApp/1.0 (+https://www.all-converter.app)';

/**
 * Inspect a URL without downloading the full body: validates SSRF safety,
 * follows safe redirects manually, and reads headers / a small probe.
 */
export async function inspectUrl(rawUrl) {
  const hops = await followSafe(rawUrl, 'HEAD');
  const final = hops[hops.length - 1];
  let { res, url } = final;

  // Some servers reject HEAD; retry with a ranged GET for metadata.
  if (!res.ok && res.status !== 405 && res.status !== 501) {
    // fall through; still report what we have
  }
  let contentType = res.headers.get('content-type') || '';
  let contentLength = Number(res.headers.get('content-length')) || null;

  if (!contentType || res.status === 405 || res.status === 501) {
    const probe = await followSafe(url.href, 'GET', { Range: 'bytes=0-0' });
    const pf = probe[probe.length - 1];
    contentType = pf.res.headers.get('content-type') || contentType;
    const cr = pf.res.headers.get('content-range');
    if (cr) {
      const m = cr.match(/\/(\d+)$/);
      if (m) contentLength = Number(m[1]);
    } else if (pf.res.headers.get('content-length')) {
      contentLength = Number(pf.res.headers.get('content-length'));
    }
    try { await pf.res.body?.cancel?.(); } catch {}
  }

  const fileName = fileNameFromUrl(url, res, contentType);
  const ext = extFromName(fileName) || extFromMime(contentType);

  if (contentLength && contentLength > config.maxUrlImportBytes) {
    throw clean('TOO_LARGE', 'The file is too large.');
  }

  return {
    resolvedUrl: url.href,
    fileName,
    extension: ext,
    mimeType: (contentType.split(';')[0] || '').trim() || 'application/octet-stream',
    contentLength,
    redirects: hops.length - 1,
  };
}

/**
 * Download a URL to a destination path with SSRF, size, and time limits.
 */
export async function downloadUrl(rawUrl, destPath) {
  const hops = await followSafe(rawUrl, 'GET');
  const final = hops[hops.length - 1];
  const { res, url } = final;
  if (!res.ok) throw clean('FETCH_FAIL', 'The URL could not be reached.');

  const contentType = res.headers.get('content-type') || '';
  const declared = Number(res.headers.get('content-length')) || null;
  if (declared && declared > config.maxUrlImportBytes) {
    throw clean('TOO_LARGE', 'The file is too large.');
  }

  const out = fs.createWriteStream(destPath);
  let received = 0;
  const reader = res.body.getReader();
  const deadline = Date.now() + config.urlImportTimeoutMs;
  try {
    while (true) {
      if (Date.now() > deadline) throw clean('SLOW', 'The download took too long.');
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      if (received > config.maxUrlImportBytes) throw clean('TOO_LARGE', 'The file is too large.');
      if (!out.write(Buffer.from(value))) {
        await new Promise((r) => out.once('drain', r));
      }
    }
  } finally {
    out.end();
    try { await reader.cancel(); } catch {}
  }
  await new Promise((r) => out.on('close', r));

  const fileName = fileNameFromUrl(url, res, contentType);
  return {
    resolvedUrl: url.href,
    fileName,
    extension: extFromName(fileName) || extFromMime(contentType),
    mimeType: (contentType.split(';')[0] || '').trim() || 'application/octet-stream',
    size: received,
  };
}

// --- helpers ---------------------------------------------------------------

async function followSafe(rawUrl, method, extraHeaders = {}) {
  const hops = [];
  let current = rawUrl;
  for (let i = 0; i <= config.urlImportMaxRedirects; i++) {
    const { url } = await assertSafeUrl(current); // re-validate every hop (DNS rebinding / redirect SSRF)
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), config.urlImportTimeoutMs);
    let res;
    try {
      res = await fetch(url.href, {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': UA, Accept: '*/*', ...extraHeaders },
      });
    } catch (e) {
      clearTimeout(t);
      if (e.userMessage) throw e;
      throw clean('FETCH_FAIL', 'The URL could not be reached.');
    }
    clearTimeout(t);
    hops.push({ res, url });

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) break;
      try { await res.body?.cancel?.(); } catch {}
      current = new URL(loc, url).href;
      continue;
    }
    return hops;
  }
  throw clean('TOO_MANY_REDIRECTS', 'The URL has too many redirects.');
}

function fileNameFromUrl(url, res, contentType) {
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  if (m) return sanitize(decodeURIComponent(m[1]));
  let base = decodeURIComponent(url.pathname.split('/').pop() || '');
  if (base && base.includes('.')) return sanitize(base);
  const ext = extFromMime(contentType) || 'bin';
  return sanitize((base || 'download') + '.' + ext);
}

function sanitize(name) {
  return (name || 'download').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 180) || 'download';
}

function extFromName(name) {
  const m = (name || '').match(/\.([A-Za-z0-9]+)$/);
  return m ? m[1].toLowerCase() : null;
}

const MIME_EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/svg+xml': 'svg', 'image/tiff': 'tiff', 'image/bmp': 'bmp', 'image/avif': 'avif',
  'image/heic': 'heic', 'image/x-icon': 'ico', 'application/pdf': 'pdf',
  'text/plain': 'txt', 'text/html': 'html', 'text/markdown': 'md', 'text/csv': 'csv',
  'application/json': 'json', 'application/xml': 'xml', 'text/xml': 'xml',
  'application/zip': 'zip', 'application/x-7z-compressed': '7z',
  'application/gzip': 'gz', 'application/x-tar': 'tar',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
  'video/x-matroska': 'mkv', 'audio/mpeg': 'mp3', 'audio/wav': 'wav',
  'audio/flac': 'flac', 'audio/ogg': 'ogg', 'audio/aac': 'aac',
  'application/epub+zip': 'epub',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
};
function extFromMime(ct) {
  const base = (ct || '').split(';')[0].trim().toLowerCase();
  return MIME_EXT[base] || null;
}

function clean(code, userMessage) {
  const e = new Error(userMessage);
  e.code = code;
  e.userMessage = userMessage;
  e.status = 400;
  return e;
}
