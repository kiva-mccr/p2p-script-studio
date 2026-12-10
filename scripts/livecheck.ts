// The live check (SE-4): fetches the live site and fails if a security header is missing or different from
// src/lib/headers.ts, or if the page has a script that isn't the app's. Also the sealed file (SE-10): it must match the
// fingerprint the Download sealed page shows, and its policy must name no site. And the speech models (SE-5) and the files
// site (BX-9), and every file against sha256sums.txt (SE-7). Run daily and after each deploy by
// .github/workflows/live.yml; locally: node --experimental-strip-types scripts/livecheck.ts
import { createHash } from 'node:crypto';
import { HEADERS, headerProblems, SANDBOX_HEADERS, SANDBOX_PAGE, SITE, strangerScripts, unhashed } from '../src/lib/headers.ts';
import { policyOf, SEALED_FACTS, SEALED_FILE, unsealed, type SealedFacts } from '../src/lib/sealedfile.ts';
import { modelsTag, type ModelsLock, type ModelsZip } from '../src/lib/modelfiles.ts';
import { fetched, HASHES_FILE, modelProblems, readHashList } from '../src/lib/livehashes.ts';
import lockFile from '../src/lib/models.lock.json' with { type: 'json' };
import { FILES_SITE, FILES_STATE, wanted, type FilesState } from '../src/lib/filesite.ts';

// A browser's User-Agent: some proxies only add their scripts for browsers.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36';

const res = await fetch(SITE, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'manual' });
const problems = res.status === 200 ? headerProblems(res.headers) : [`${SITE} answered ${res.status}`];
if (res.status === 200) {
  const html = await res.text();
  problems.push(...strangerScripts(html).map((tag) => `a script that isn't the app's: ${tag}`));
  problems.push(...unhashed(html).map((tag) => `a file of the app with no integrity hash: ${tag}`));
}

// The wiki's locked box (AP-69) has headers of its own.
const sandbox = await fetch(SITE + SANDBOX_PAGE, { headers: { 'user-agent': UA } });
problems.push(...(sandbox.ok ? headerProblems(sandbox.headers, SANDBOX_HEADERS) : [`${SANDBOX_PAGE} answered ${sandbox.status}`]).map((p) => `${SANDBOX_PAGE}: ${p}`));

const factsRes = await fetch(SITE + SEALED_FACTS);
const fileRes = await fetch(SITE + SEALED_FILE);
if (!factsRes.ok || !fileRes.ok) problems.push(`the sealed file or its facts are missing (${fileRes.status}, ${factsRes.status})`);
else {
  const facts = (await factsRes.json()) as SealedFacts;
  const file = Buffer.from(await fileRes.arrayBuffer());
  const page = file.toString('utf8');
  if (createHash('sha256').update(file).digest('hex').toUpperCase() !== facts.sha256) problems.push("the sealed file doesn't match its fingerprint");
  if (policyOf(page) !== facts.policy) problems.push("the sealed file's policy isn't the one the download page shows");
  problems.push(...unsealed(policyOf(page)).map((p) => `the sealed file's policy: ${p}`));
}

// The speech models (SE-5): served from the files site (BX-9) at the pinned revision, and the zip's release is there.
const lock = lockFile as ModelsLock;
const modelsRes = await fetch(SITE + 'speech-models.json');
if (!modelsRes.ok) problems.push(`speech-models.json is missing (${modelsRes.status})`);
else {
  const zip = (await modelsRes.json()) as ModelsZip;
  if (zip.tag !== modelsTag(lock)) problems.push(`speech-models.json names ${zip.tag}, not the pinned ${modelsTag(lock)}`);
  const release = await fetch(zip.url, { method: 'HEAD' });
  if (!release.ok) problems.push(`the speech models' zip isn't at its release (${release.status})`);
}
for (const [model, { revision, files }] of Object.entries(lock)) {
  const [path, { sha256 }] = Object.entries(files).find(([p]) => p.endsWith('config.json')) ?? Object.entries(files)[0];
  const got = await fetch(`${FILES_SITE}models/${revision}/${model}/${path}`);
  const hash = got.ok ? createHash('sha256').update(new Uint8Array(await got.arrayBuffer())).digest('hex') : '';
  if (hash !== sha256) problems.push(`${model}/${path} isn't served as pinned (${got.status})`);
}

// The live files' fingerprints (SE-7): each file served must match sha256sums.txt (a proxy rewriting a file shows here);
// the models' entries must match their pins.
const listRes = await fetch(SITE + HASHES_FILE);
let listed = 0;
if (!listRes.ok) problems.push(`${HASHES_FILE} is missing (${listRes.status})`);
else {
  const files = readHashList(await listRes.text());
  listed = Object.keys(files).length;
  if (!files['index.html']) problems.push(`${HASHES_FILE} doesn't list index.html`);
  for (const path of fetched(files)) {
    const got = await fetch(SITE + path, { headers: { 'user-agent': UA } });
    const hash = got.ok ? createHash('sha256').update(new Uint8Array(await got.arrayBuffer())).digest('hex') : '';
    if (hash !== files[path]) problems.push(`${path} isn't served as listed in ${HASHES_FILE} (${got.status})`);
  }
}

// The files site (BX-9): its own list names every pinned model file at its pin, and it holds the pinned models and the
// newest big example (its schedule stops after 60 days with no commit in its repo: this is where that shows).
const filesList = await fetch(FILES_SITE + HASHES_FILE);
if (!filesList.ok) problems.push(`the files site's ${HASHES_FILE} is missing (${filesList.status})`);
else problems.push(...modelProblems(readHashList(await filesList.text()), lock).map((p) => `the files site's ${HASHES_FILE}: ${p}`));
const stateRes = await fetch(FILES_SITE + FILES_STATE);
const state = stateRes.ok ? ((await stateRes.json()) as FilesState) : null;
const releases = await fetch('https://api.github.com/repos/kiva-mccr/p2p-script-studio/releases?per_page=100', { headers: { accept: 'application/vnd.github+json' } });
const big = releases.ok ? ((await releases.json()) as { tag_name: string; created_at: string; assets: { name: string }[] }[])
  .filter((r) => r.tag_name.startsWith('big-example-') && r.assets.some((a) => a.name === 'big-example.zip'))
  .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.tag_name : undefined;
const want = wanted(lock, big ?? state?.bigExample ?? '');
if (state?.models !== want.models || state.bigExample !== want.bigExample)
  problems.push(`the files site holds ${JSON.stringify(state)}, not ${JSON.stringify(want)} (has its Publish schedule stopped?)`);

const http = await fetch(SITE.replace('https:', 'http:'), { redirect: 'manual' });
if (http.status !== 301 || http.headers.get('location') !== SITE) problems.push(`http:// answered ${http.status}, not a redirect to https`);

if (problems.length) {
  console.error(`The live site doesn't match src/lib/headers.ts:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`${SITE}: all ${Object.keys(HEADERS).length} security headers as expected, no stranger scripts; the sealed file matches its fingerprint and names no site; the speech models are served as pinned from the files site, which is up to date; all ${listed} files match ${HASHES_FILE}.`);
