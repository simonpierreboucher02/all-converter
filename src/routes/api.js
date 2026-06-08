import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import config from '../config.js';
import * as storage from '../lib/storage.js';
import { createJob, getJob, publicJob, queueStats } from '../lib/jobs.js';
import { inspectUrl, downloadUrl } from '../security/import.js';
import { suggestionsFor } from '../lib/capabilities.js';
import { engineStatus } from '../lib/tools.js';
import { runDev } from '../convert/dev.js';

const router = express.Router();

// --- uploads: stream to a temp dir, then register --------------------------
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(config.tmpDir, 'incoming');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + '_' + safe(file.originalname)),
  }),
  limits: { fileSize: config.maxUploadBytes, files: 20 },
});

function safe(n) { return (n || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 180) || 'file'; }
function extOf(n) { const m = (n || '').match(/\.([A-Za-z0-9]+)$/); return m ? m[1].toLowerCase() : ''; }

function asyncH(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// --- health ----------------------------------------------------------------
router.get('/health', (req, res) => {
  res.json({ ok: true, engines: engineStatus(), queue: queueStats(), storage: storage.stats() });
});

router.get('/suggestions', (req, res) => {
  res.json(suggestionsFor(String(req.query.ext || '').toLowerCase()));
});

// --- files -----------------------------------------------------------------
router.post('/files/upload', upload.array('files', 20), asyncH(async (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ error: 'No files uploaded.' });
  const out = [];
  for (const f of files) {
    const alloc = storage.allocate({ originalName: f.originalname });
    fs.renameSync(f.path, alloc.storedPath);
    const obj = storage.register({
      id: alloc.id,
      originalName: f.originalname,
      storedPath: alloc.storedPath,
      mimeType: f.mimetype,
      extension: extOf(f.originalname),
      sizeBytes: f.size,
      sourceType: 'upload',
    });
    out.push({ ...storage.publicView(obj), suggestions: suggestionsFor(obj.extension) });
  }
  res.json({ files: out });
}));

router.get('/files/:id', (req, res) => {
  const f = storage.get(req.params.id);
  if (!f) return res.status(404).json({ error: 'File not found.' });
  res.json({ ...storage.publicView(f), suggestions: suggestionsFor(f.extension) });
});

router.delete('/files/:id', (req, res) => {
  const ok = storage.remove(req.params.id);
  res.json({ deleted: ok });
});

const PREVIEWABLE = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'pdf', 'txt', 'md', 'json', 'csv', 'html']);
router.get('/files/:id/preview', (req, res) => {
  const f = storage.get(req.params.id);
  if (!f) return res.status(404).end();
  if (!PREVIEWABLE.has(f.extension)) return res.status(415).json({ error: 'No preview available.' });
  res.setHeader('Content-Type', f.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${f.originalName}"`);
  res.setHeader('X-Robots-Tag', 'noindex');
  fs.createReadStream(f.storedPath).pipe(res);
});

// --- URL import ------------------------------------------------------------
router.post('/url/inspect', asyncH(async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ error: 'A URL is required.' });
  const info = await inspectUrl(String(url));
  res.json({ ...info, suggestions: suggestionsFor(info.extension) });
}));

router.post('/url/import', asyncH(async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ error: 'A URL is required.' });
  const info = await inspectUrl(String(url));
  const alloc = storage.allocate({ originalName: info.fileName, sourceType: 'url', sourceUrl: String(url) });
  const dl = await downloadUrl(String(url), alloc.storedPath);
  const obj = storage.register({
    id: alloc.id,
    originalName: dl.fileName || info.fileName,
    storedPath: alloc.storedPath,
    mimeType: dl.mimeType || info.mimeType,
    extension: dl.extension || info.extension,
    sizeBytes: dl.size,
    sourceType: 'url',
    sourceUrl: String(url),
  });
  res.json({ ...storage.publicView(obj), suggestions: suggestionsFor(obj.extension) });
}));

// --- conversion ------------------------------------------------------------
router.post('/convert', asyncH(async (req, res) => {
  const { fileId, outputFormat, operation, options, category } = req.body || {};
  if (!fileId && !options?.inputFileIds?.length) return res.status(400).json({ error: 'A file is required.' });
  const f = fileId ? storage.get(fileId) : storage.get(options.inputFileIds[0]);
  if (!f) return res.status(404).json({ error: 'File not found or expired.' });
  const job = createJob({
    inputFileId: f.id,
    inputFormat: f.extension,
    outputFormat: (outputFormat || '').toLowerCase(),
    operation: operation || 'convert',
    category: category || null,
    options: options || {},
  });
  res.json(publicJob(job));
}));

router.get('/jobs/:id', (req, res) => {
  const j = getJob(req.params.id);
  if (!j) return res.status(404).json({ error: 'Job not found.' });
  const view = publicJob(j);
  if (j.status === 'completed' && j.outputFileId) {
    const out = storage.get(j.outputFileId);
    view.output = out ? storage.publicView(out) : null;
    if (out) view.downloadToken = storage.createToken(out.id);
  }
  res.json(view);
});

// --- PDF convenience endpoints (create a job each) -------------------------
function pdfOp(op) {
  return asyncH(async (req, res) => {
    const { fileId, options } = req.body || {};
    const fileIds = options?.inputFileIds || (fileId ? [fileId] : []);
    if (!fileIds.length) return res.status(400).json({ error: 'A PDF file is required.' });
    const first = storage.get(fileIds[0]);
    if (!first) return res.status(404).json({ error: 'File not found.' });
    const job = createJob({
      inputFileId: first.id, inputFormat: 'pdf', outputFormat: '', operation: op,
      category: 'pdf', options: { ...(options || {}), inputFileIds: fileIds },
    });
    res.json(publicJob(job));
  });
}
router.post('/pdf/merge', pdfOp('merge'));
router.post('/pdf/split', pdfOp('split'));
router.post('/pdf/compress', pdfOp('compress'));
router.post('/pdf/ocr', pdfOp('ocr'));
router.post('/pdf/extract-text', pdfOp('extract-text'));

// --- batch -----------------------------------------------------------------
const batches = new Map();
router.post('/batch', asyncH(async (req, res) => {
  const items = (req.body?.items || []);
  if (!items.length) return res.status(400).json({ error: 'No items.' });
  const jobs = [];
  for (const it of items) {
    const f = storage.get(it.fileId);
    if (!f) continue;
    const job = createJob({
      inputFileId: f.id, inputFormat: f.extension,
      outputFormat: (it.outputFormat || '').toLowerCase(),
      operation: it.operation || 'convert', options: it.options || {},
    });
    jobs.push(job.id);
  }
  const id = crypto.randomBytes(8).toString('hex');
  batches.set(id, jobs);
  res.json({ batchId: id, jobIds: jobs });
}));

router.get('/batch/:id', (req, res) => {
  const jobIds = batches.get(req.params.id);
  if (!jobIds) return res.status(404).json({ error: 'Batch not found.' });
  res.json({ batchId: req.params.id, jobs: jobIds.map((j) => publicJob(getJob(j))).filter(Boolean) });
});

// --- download --------------------------------------------------------------
router.post('/download/:fileId/token', (req, res) => {
  const token = storage.createToken(req.params.fileId);
  if (!token) return res.status(404).json({ error: 'File not found.' });
  res.json({ token, url: `/api/download/${token}` });
});

router.get('/download/:token', (req, res) => {
  const f = storage.resolveToken(req.params.token);
  if (!f) return res.status(404).json({ error: 'The download link has expired.' });
  res.setHeader('Content-Type', f.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${f.originalName}"`);
  res.setHeader('X-Robots-Tag', 'noindex');
  fs.createReadStream(f.storedPath).pipe(res);
});

// --- developer tools -------------------------------------------------------
router.post('/dev/:tool', asyncH(async (req, res) => {
  const { input, options } = req.body || {};
  const result = runDev(req.params.tool, input, options);
  res.json({ result });
}));

// --- error handler ---------------------------------------------------------
router.use((err, req, res, next) => {
  const status = err.status || 500;
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'The file is too large for your plan.' });
  }
  res.status(status).json({
    error: err.userMessage || 'Something went wrong. Please try again.',
    code: err.code || undefined,
  });
});

export default router;
