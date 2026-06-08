import fs from 'node:fs';
import path from 'node:path';

// Minimal `which` that also probes common Homebrew / system locations, since a
// process launched outside an interactive shell may have a thin PATH.
const EXTRA_DIRS = [
  '/opt/homebrew/bin',
  '/usr/local/bin',
  '/usr/bin',
  '/bin',
  '/opt/homebrew/opt/ghostscript/bin',
  '/Applications/LibreOffice.app/Contents/MacOS',
  '/Applications/calibre.app/Contents/MacOS',
];

export default function which(name) {
  const dirs = [
    ...(process.env.PATH || '').split(path.delimiter),
    ...EXTRA_DIRS,
  ].filter(Boolean);
  for (const dir of dirs) {
    const p = path.join(dir, name);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      return p;
    } catch {
      /* not here */
    }
  }
  return null;
}
