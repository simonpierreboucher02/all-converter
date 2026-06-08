import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));

export const config = {
  appUrl: process.env.APP_URL || 'https://www.all-converter.app',
  port: num(process.env.PORT, 80),
  host: process.env.HOST || '0.0.0.0',
  maxUploadBytes: num(process.env.MAX_UPLOAD_SIZE_MB, 200) * 1024 * 1024,
  maxUrlImportBytes: num(process.env.MAX_URL_IMPORT_SIZE_MB, 200) * 1024 * 1024,
  retentionMs: num(process.env.FILE_RETENTION_HOURS, 24) * 60 * 60 * 1000,
  urlImportTimeoutMs: num(process.env.URL_IMPORT_TIMEOUT_MS, 30000),
  urlImportMaxRedirects: num(process.env.URL_IMPORT_MAX_REDIRECTS, 4),
  tmpDir: process.env.TMP_DIR || path.join(os.tmpdir(), 'all-converter'),
};

// Resolve a data dir for stored uploads/outputs.
export const dataDir = path.join(config.tmpDir, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export default config;
