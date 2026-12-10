// The live files' fingerprints (SE-7): the deploy's last step before the attestation writes dist/sha256sums.txt, the
// SHA-256 of every file it publishes (the website and the sealed file); the files site's build does the same for its
// own (the speech models and the big example, BX-9).
//   node --experimental-strip-types scripts/hashes.ts [dir]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HASHES_FILE, hashList } from '../src/lib/livehashes.ts';

/** Path (from `dir`, with /) → SHA-256 of every file under `dir`, except an old list. */
export function hashDir(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const full = join(entry.parentPath, entry.name);
    const path = relative(dir, full).split(sep).join('/');
    if (path !== HASHES_FILE) files[path] = createHash('sha256').update(readFileSync(full)).digest('hex');
  }
  return files;
}

// Run as a script (the deploy), not when a test imports hashDir.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? 'dist'; // dist, or the files site's folder (BX-9)
  const files = hashDir(dir);
  writeFileSync(join(dir, HASHES_FILE), hashList(files));
  console.log(`${dir}/${HASHES_FILE}: ${Object.keys(files).length} files`);
}
