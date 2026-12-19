// The big example's takes heard at build time (PB-16): each take's words and when they're said, as the app's worker
// hears them (lib/whisper.ts), written into its JSON, so the big example opens with nothing to hear (every take was
// heard on first opening, one after another, while it played). The model is the app's pinned Whisper, read from the
// files site (src/lib/filesite.md) and checked against models.lock.json.
// A second folder of takes (the π lesson's, BX-21) can be named after it; the model is kept in the first.
//   node --experimental-strip-types --no-warnings scripts/bigexample/words.ts <folder> [takes folder]    (needs ffmpeg)
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { env, pipeline } from '@huggingface/transformers';
import { FILES_SITE } from '../../src/lib/filesite.ts';
import type { ModelsLock } from '../../src/lib/modelfiles.ts';
import { WHISPER, WHISPER_DTYPE, WHISPER_OPTIONS, wordsOf, type WhisperOut } from '../../src/lib/whisper.ts';

const folder = process.argv[2];
const lock = JSON.parse(readFileSync(new URL('../../src/lib/models.lock.json', import.meta.url), 'utf8')) as ModelsLock;
const { revision, files } = lock[WHISPER];
const models = join(folder, 'whisper');
const sha256 = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
for (const [path, { sha256: want }] of Object.entries(files)) {
  const kept = join(models, WHISPER, path);
  if (existsSync(kept) && sha256(readFileSync(kept)) === want) continue;
  const res = await fetch(`${FILES_SITE}models/${revision}/${WHISPER}/${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const data = new Uint8Array(await res.arrayBuffer());
  if (sha256(data) !== want) throw new Error(`${path} isn't the pinned file`);
  mkdirSync(dirname(kept), { recursive: true });
  writeFileSync(kept, data);
}
env.allowRemoteModels = false;
env.localModelPath = models + '/';
const hear = (await (pipeline as (...a: unknown[]) => Promise<unknown>)('automatic-speech-recognition', WHISPER, { dtype: WHISPER_DTYPE, device: 'cpu' })) as
  (audio: Float32Array, options: object) => Promise<WhisperOut | WhisperOut[]>;

const voice = process.argv[3] ?? join(folder, 'voice');
for (const name of readdirSync(voice).filter((n) => /^row-\w+\.webm$/.test(n)).sort()) {
  // At 16 kHz, one channel, as the app decodes a take for hearing (lib/hear.ts).
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', join(voice, name), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const audio = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const words = wordsOf(await hear(audio, WHISPER_OPTIONS));
  if (!words.length) throw new Error(`${name}: nothing heard`);
  const json = join(voice, name.replace(/\.webm$/, '.json'));
  writeFileSync(json, JSON.stringify({ ...JSON.parse(readFileSync(json, 'utf8')), words }));
  console.log(name, words.length, 'words');
}
