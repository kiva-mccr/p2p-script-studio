// The big example beside the website (BX-2): the deploy takes the newest "big-example-…" release's zip, unpacks it, and
// puts its files in dist/big-example/<tag>/ as 0, 1, 2 … (GitHub Pages leaves out files and folders whose names start
// with a dot, like .studio/), with dist/big-example/files.json naming each one. Settings fetches them one by one.
//   node --experimental-strip-types scripts/bigexample/serve.ts dist
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { BIG_FILES, type BigFiles } from '../../src/lib/bigfiles.ts';

const REPO = 'kiva-mccr/p2p-script-studio';
const TOP = 'Water Cycle'; // the folder in the zip

async function newest(): Promise<{ tag: string; url: string }> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json' };
  if (process.env.GH_TOKEN) headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, { headers });
  if (!res.ok) throw new Error(`Releases: ${res.status}`);
  const releases = (await res.json()) as { tag_name: string; created_at: string; assets: { name: string; browser_download_url: string }[] }[];
  const made = releases.filter((r) => r.tag_name.startsWith('big-example-') && r.assets.some((a) => a.name === 'big-example.zip'))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!made) throw new Error('No big example release');
  return { tag: made.tag_name, url: made.assets.find((a) => a.name === 'big-example.zip')!.browser_download_url };
}

function walk(dir: string): string[] {
  return readdirSync(dir).sort().flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
}

async function main(dist: string) {
  const { tag, url } = await newest();
  const work = mkdtempSync(join(tmpdir(), 'bigexample-'));
  const zip = join(work, 'big-example.zip');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  writeFileSync(zip, new Uint8Array(await res.arrayBuffer()));
  execFileSync('unzip', ['-q', zip, '-d', work]);
  const top = join(work, TOP);
  const out = join(dist, 'big-example', tag);
  mkdirSync(out, { recursive: true });
  const files: BigFiles['files'] = [];
  for (const [n, path] of walk(top).entries()) {
    const data = readFileSync(path);
    writeFileSync(join(out, String(n)), data);
    files.push({ path: relative(top, path).split('\\').join('/'), bytes: data.length });
  }
  const list: BigFiles = { tag, files };
  writeFileSync(join(dist, BIG_FILES), JSON.stringify(list));
  console.log(`${tag}: ${files.length} files, ${Math.round(files.reduce((n, f) => n + f.bytes, 0) / 1e6)} MB`);
}

await main(process.argv[2] ?? 'dist');
