import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dataDir, config } from '../config.js';

// In-memory metadata index. Files live on disk under dataDir/<id>/.
const files = new Map();      // fileId -> FileObject
const tokens = new Map();     // token  -> { fileId, expiresAt }

export function newId() {
  return crypto.randomBytes(16).toString('hex');
}

function dirFor(id) {
  return path.join(dataDir, id);
}

/**
 * Register a file already written to disk, or allocate a path to write into.
 */
export function allocate({ originalName, sourceType = 'upload', sourceUrl = null }) {
  const id = newId();
  const dir = dirFor(id);
  fs.mkdirSync(dir, { recursive: true });
  const safe = (originalName || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 180) || 'file';
  const storedPath = path.join(dir, safe);
  return { id, dir, storedPath, safeName: safe };
}

export function register(meta) {
  const now = Date.now();
  const obj = {
    id: meta.id,
    originalName: meta.originalName,
    storedPath: meta.storedPath,
    mimeType: meta.mimeType || 'application/octet-stream',
    extension: (meta.extension || '').toLowerCase(),
    sizeBytes: meta.sizeBytes ?? safeSize(meta.storedPath),
    sourceType: meta.sourceType || 'upload',
    sourceUrl: meta.sourceUrl || null,
    status: 'ready',
    createdAt: now,
    expiresAt: now + config.retentionMs,
  };
  files.set(obj.id, obj);
  return obj;
}

export function get(id) {
  return files.get(id) || null;
}

export function remove(id) {
  const f = files.get(id);
  if (!f) return false;
  files.delete(id);
  try { fs.rmSync(dirFor(id), { recursive: true, force: true }); } catch {}
  for (const [t, v] of tokens) if (v.fileId === id) tokens.delete(t);
  return true;
}

export function publicView(f) {
  if (!f) return null;
  return {
    id: f.id,
    originalName: f.originalName,
    mimeType: f.mimeType,
    extension: f.extension,
    sizeBytes: f.sizeBytes,
    sourceType: f.sourceType,
    status: f.status,
    createdAt: f.createdAt,
    expiresAt: f.expiresAt,
  };
}

export function createToken(fileId, ttlMs = 60 * 60 * 1000) {
  const f = files.get(fileId);
  if (!f) return null;
  const token = crypto.randomBytes(24).toString('base64url');
  tokens.set(token, { fileId, expiresAt: Date.now() + ttlMs });
  return token;
}

export function resolveToken(token) {
  const t = tokens.get(token);
  if (!t) return null;
  if (Date.now() > t.expiresAt) { tokens.delete(token); return null; }
  return files.get(t.fileId) || null;
}

function safeSize(p) {
  try { return fs.statSync(p).size; } catch { return 0; }
}

// Periodic cleanup of expired files and tokens.
export function startCleanup() {
  const tick = () => {
    const now = Date.now();
    for (const [id, f] of files) if (now > f.expiresAt) remove(id);
    for (const [t, v] of tokens) if (now > v.expiresAt) tokens.delete(t);
  };
  setInterval(tick, 5 * 60 * 1000).unref();
}

export function stats() {
  return { files: files.size, tokens: tokens.size };
}
