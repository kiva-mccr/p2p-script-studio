// The files site (BX-9, src/lib/filesite.md): the speech models and the big example, published from the repo
// kiva-mccr/p2p-script-studio-files only when they change. Its workflow checks out this repo and runs:
//   node --experimental-strip-types scripts/filesite.ts changed        prints changed=true|false for $GITHUB_OUTPUT
//   node --experimental-strip-types scripts/filesite.ts state <dir>    writes <dir>/state.json after the build
// and this repo's deploy, before it publishes the app:
//   node --experimental-strip-types scripts/filesite.ts ready          fails unless the files site has the pinned models (waits FILES_WAIT minutes)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILES_SITE, FILES_STATE, wanted, type FilesState } from '../src/lib/filesite.ts';
import { BIG_FILES, type BigFiles } from '../src/lib/bigfiles.ts';
import type { ModelsLock } from '../src/lib/modelfiles.ts';

const lock = JSON.parse(readFileSync('src/lib/models.lock.json', 'utf8')) as ModelsLock;

// The newest big example's tag, as scripts/bigexample/serve.ts picks it (not imported: a change in scripts/bigexample/
// builds a new release).
async function newest(): Promise<string> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json' };
  if (process.env.GH_TOKEN) headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  const res = await fetch('https://api.github.com/repos/kiva-mccr/p2p-script-studio/releases?per_page=100', { headers });
  if (!res.ok) throw new Error(`Releases: ${res.status}`);
  const releases = (await res.json()) as { tag_name: string; created_at: string; assets: { name: string }[] }[];
  const made = releases.filter((r) => r.tag_name.startsWith('big-example-') && r.assets.some((a) => a.name === 'big-example.zip'))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!made) throw new Error('No big example release');
  return made.tag_name;
}

async function live(): Promise<FilesState | null> {
  const res = await fetch(FILES_SITE + FILES_STATE, { cache: 'no-store' }).catch((e: Error) => (console.error(`${FILES_SITE}: ${e.cause ?? e}`), null));
  if (res && !res.ok) console.error(`${FILES_SITE}${FILES_STATE}: ${res.status}`);
  return res?.ok ? ((await res.json()) as FilesState) : null;
}

const [what, dir] = process.argv.slice(2);
if (what === 'changed') {
  const want = wanted(lock, await newest()), now = await live();
  const changed = !now || now.models !== want.models || now.bigExample !== want.bigExample;
  console.log(`changed=${changed}`);
  console.error(`Wanted ${JSON.stringify(want)}; the files site has ${JSON.stringify(now)}.`);
} else if (what === 'state') {
  const big = JSON.parse(readFileSync(join(dir, BIG_FILES), 'utf8')) as BigFiles;
  writeFileSync(join(dir, FILES_STATE), JSON.stringify(wanted(lock, big.tag)));
} else if (what === 'ready') {
  // KP-8: the deploy starts the files site's Publish beside its build, so a new pin is waited for (FILES_WAIT minutes).
  const models = wanted(lock, '').models, until = Date.now() + Number(process.env.FILES_WAIT ?? 0) * 60_000;
  let now = await live();
  while (now?.models !== models && Date.now() < until) {
    console.log(`The files site has ${now?.models ?? 'nothing'}, not the pinned ${models}: waiting for its Publish.`);
    await new Promise((r) => setTimeout(r, 30_000));
    now = await live();
  }
  if (now?.models !== models) {
    console.error(`The files site (${FILES_SITE}) has ${now?.models ?? 'nothing'}, not the pinned ${models}. Run Publish in ` +
      'kiva-mccr/p2p-script-studio-files (Actions › Publish › Run workflow), then Deploy again.');
    process.exit(1);
  }
  console.log(`The files site has the pinned models (${models}).`);
} else {
  console.error('Usage: filesite.ts changed | state <dir> | ready');
  process.exit(2);
}
