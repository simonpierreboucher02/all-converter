import crypto from 'node:crypto';
import { runConversion } from '../convert/index.js';

const jobs = new Map();
const queue = [];
let active = 0;
const MAX_CONCURRENT = Math.max(2, (await import('node:os')).cpus().length - 2);

export function createJob(spec) {
  const id = crypto.randomBytes(12).toString('hex');
  const job = {
    id,
    status: 'queued',
    progress: 0,
    inputFileId: spec.inputFileId,
    outputFileId: null,
    inputFormat: spec.inputFormat,
    outputFormat: spec.outputFormat,
    operation: spec.operation || 'convert',
    category: spec.category || null,
    options: spec.options || {},
    errorCode: null,
    errorMessage: null,
    log: [],
    createdAt: Date.now(),
    startedAt: null,
    completedAt: null,
  };
  jobs.set(id, job);
  queue.push(id);
  pump();
  return job;
}

export function getJob(id) {
  return jobs.get(id) || null;
}

export function publicJob(j) {
  if (!j) return null;
  const { log, ...rest } = j;
  return { ...rest, log: log.slice(-20) };
}

function setProgress(job, p, msg) {
  job.progress = Math.max(job.progress, Math.min(100, Math.round(p)));
  if (msg) job.log.push({ t: Date.now(), msg });
}

async function pump() {
  while (active < MAX_CONCURRENT && queue.length) {
    const id = queue.shift();
    const job = jobs.get(id);
    if (!job || job.status !== 'queued') continue;
    active++;
    run(job).finally(() => { active--; pump(); });
  }
}

async function run(job) {
  job.status = 'processing';
  job.startedAt = Date.now();
  setProgress(job, 5, 'Started');
  try {
    const result = await runConversion(job, (p, msg) => setProgress(job, p, msg));
    job.outputFileId = result.outputFileId;
    job.category = result.category || job.category;
    job.status = 'completed';
    job.progress = 100;
    job.completedAt = Date.now();
    setProgress(job, 100, 'Completed');
  } catch (e) {
    job.status = 'failed';
    job.completedAt = Date.now();
    job.errorCode = e.code || 'CONVERSION_FAILED';
    job.errorMessage = e.userMessage || 'The conversion failed. Please try again.';
    job.log.push({ t: Date.now(), msg: 'Error: ' + (e.message || e.errorCode) });
  }
}

export function queueStats() {
  return { active, queued: queue.length, total: jobs.size, maxConcurrent: MAX_CONCURRENT };
}
