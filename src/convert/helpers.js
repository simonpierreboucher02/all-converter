import path from 'node:path';
import fs from 'node:fs';

export const CATEGORIES = {
  image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'tiff', 'tif', 'bmp', 'heic', 'avif', 'ico'],
  video: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'flv', 'wmv', 'm4v', 'mpeg', 'mpg'],
  audio: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma', 'aiff', 'opus'],
  pdf: ['pdf'],
  document: ['docx', 'doc', 'odt', 'rtf', 'txt', 'html', 'htm', 'md', 'markdown'],
  data: ['xlsx', 'xls', 'csv', 'tsv', 'json', 'xml', 'yaml', 'yml', 'sql'],
  presentation: ['ppt', 'pptx'],
  ebook: ['epub', 'mobi', 'azw3'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2'],
};

export function categoryOf(ext) {
  ext = (ext || '').toLowerCase().replace(/^\./, '');
  for (const [cat, list] of Object.entries(CATEGORIES)) {
    if (list.includes(ext)) return cat;
  }
  return null;
}

export const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  gif: 'image/gif', svg: 'image/svg+xml', tiff: 'image/tiff', tif: 'image/tiff',
  bmp: 'image/bmp', heic: 'image/heic', avif: 'image/avif', ico: 'image/x-icon',
  pdf: 'application/pdf', txt: 'text/plain', html: 'text/html', htm: 'text/html',
  md: 'text/markdown', markdown: 'text/markdown', csv: 'text/csv', tsv: 'text/tab-separated-values',
  json: 'application/json', xml: 'application/xml', yaml: 'application/x-yaml', yml: 'application/x-yaml',
  sql: 'application/sql', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  mkv: 'video/x-matroska', avi: 'video/x-msvideo', mp3: 'audio/mpeg', wav: 'audio/wav',
  flac: 'audio/flac', ogg: 'audio/ogg', aac: 'audio/aac', m4a: 'audio/mp4',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword', odt: 'application/vnd.oasis.opendocument.text',
  rtf: 'application/rtf', epub: 'application/epub+zip', zip: 'application/zip',
  '7z': 'application/x-7z-compressed', tar: 'application/x-tar', gz: 'application/gzip',
};

export function mimeFor(ext) {
  return MIME[(ext || '').toLowerCase()] || 'application/octet-stream';
}

export function baseName(name) {
  return path.basename(name || 'file', path.extname(name || 'file'));
}

export function err(code, userMessage, detail) {
  const e = new Error(detail || userMessage);
  e.code = code;
  e.userMessage = userMessage;
  return e;
}

export function fileSize(p) {
  try { return fs.statSync(p).size; } catch { return 0; }
}
