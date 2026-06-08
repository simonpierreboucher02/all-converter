import path from 'node:path';
import { run } from '../lib/tools.js';
import { baseName, mimeFor, categoryOf } from './helpers.js';

const AUDIO_EXT = new Set(['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'opus', 'aiff']);

export async function convertVideo(job, input, progress, outDir) {
  const out = (job.outputFormat || 'mp4').toLowerCase();
  const opts = job.options || {};
  const target = path.join(outDir, `${baseName(input.name)}.${out}`);
  const args = ['-y', '-i', input.path];

  // Trim
  if (opts.start) args.push('-ss', String(opts.start));
  if (opts.duration) args.push('-t', String(opts.duration));

  if (AUDIO_EXT.has(out)) {
    // Extract / convert to audio
    args.push('-vn');
    args.push(...audioCodec(out, opts));
    progress(30, `Extracting audio to ${out.toUpperCase()}`);
  } else if (out === 'gif') {
    const fps = Number(opts.fps) || 12;
    const width = Number(opts.width) || 480;
    args.push('-vf', `fps=${fps},scale=${width}:-1:flags=lanczos`);
    progress(30, 'Creating GIF');
  } else {
    // Video transcode
    if (opts.resolution) args.push('-vf', `scale=-2:${parseResolution(opts.resolution)}`);
    if (opts.crf) args.push('-crf', String(opts.crf));
    args.push(...videoCodec(out, opts));
    progress(30, `Converting video to ${out.toUpperCase()}`);
  }

  args.push(target);
  await run('ffmpeg', args, { timeout: 1000 * 60 * 30 });
  progress(90, 'Finalizing');
  const ext = out;
  return {
    path: target,
    name: path.basename(target),
    ext,
    mimeType: mimeFor(ext),
    category: AUDIO_EXT.has(out) ? 'audio' : 'video',
  };
}

export async function convertAudio(job, input, progress, outDir) {
  const out = (job.outputFormat || 'mp3').toLowerCase();
  const opts = job.options || {};
  const target = path.join(outDir, `${baseName(input.name)}.${out}`);
  const args = ['-y', '-i', input.path];
  if (opts.start) args.push('-ss', String(opts.start));
  if (opts.duration) args.push('-t', String(opts.duration));
  if (opts.normalize) args.push('-af', 'loudnorm');
  args.push('-vn', ...audioCodec(out, opts), target);
  progress(40, `Converting audio to ${out.toUpperCase()}`);
  await run('ffmpeg', args, { timeout: 1000 * 60 * 20 });
  progress(90, 'Finalizing');
  return { path: target, name: path.basename(target), ext: out, mimeType: mimeFor(out), category: 'audio' };
}

function audioCodec(out, opts) {
  const br = opts.bitrate ? ['-b:a', String(opts.bitrate)] : [];
  switch (out) {
    case 'mp3': return ['-c:a', 'libmp3lame', ...(opts.bitrate ? br : ['-q:a', '2'])];
    case 'wav': return ['-c:a', 'pcm_s16le'];
    case 'flac': return ['-c:a', 'flac'];
    case 'aac':
    case 'm4a': return ['-c:a', 'aac', ...(opts.bitrate ? br : ['-b:a', '192k'])];
    case 'ogg': return ['-c:a', 'libvorbis', ...(opts.bitrate ? br : ['-q:a', '5'])];
    case 'opus': return ['-c:a', 'libopus', ...(opts.bitrate ? br : ['-b:a', '128k'])];
    case 'aiff': return ['-c:a', 'pcm_s16be'];
    default: return br;
  }
}

function videoCodec(out, opts) {
  switch (out) {
    case 'mp4':
    case 'm4v': return ['-c:v', 'libx264', '-preset', 'medium', '-crf', String(opts.crf || 23), '-c:a', 'aac', '-movflags', '+faststart'];
    case 'webm': return ['-c:v', 'libvpx-vp9', '-crf', String(opts.crf || 32), '-b:v', '0', '-c:a', 'libopus'];
    case 'mkv': return ['-c:v', 'libx264', '-crf', String(opts.crf || 23), '-c:a', 'aac'];
    case 'mov': return ['-c:v', 'libx264', '-crf', String(opts.crf || 23), '-c:a', 'aac'];
    default: return [];
  }
}

function parseResolution(r) {
  const map = { '360p': 360, '480p': 480, '720p': 720, '1080p': 1080, '1440p': 1440, '2160p': 2160 };
  if (map[r]) return map[r];
  const n = parseInt(r, 10);
  return Number.isFinite(n) ? n : 720;
}
