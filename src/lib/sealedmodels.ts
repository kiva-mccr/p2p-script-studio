// The sealed app's speech models (SE-5, SE-10): speech-models.zip, added once in Settings and kept by the browser
// (IndexedDB: Chrome gives a file opened from the computer no other storage), checked file by file against the
// SHA-256 pinned in models.lock.json. The zip stores its files as they are, so each one is a slice of it: nothing is
// unpacked or copied, and the speech workers read their slices (lib/sealedruntime.ts, lib/models.ts).
import { del, get, set } from 'idb-keyval';
import { dbName } from '../appname';
import { idbStore } from './versioncache';
import lock from './models.lock.json';
import { MODELS_ZIP, type ModelsLock } from './modelfiles';
import { hex } from './time';
import { zipDataAt, zipList } from './zip';

type ModelsZipIndex = Record<string, [number, number]>; // "<model>/<path>": where its data starts, and its size
type KeptModels = { blob: Blob; index: ModelsZipIndex };

const store = idbStore(dbName('models'), 'models');
const KEY = 'zip';

/** Where each stored file's data is in the zip, read from its central directory (the last bytes of the file). */
export async function zipIndex(zip: Blob): Promise<ModelsZipIndex> {
  const index: ModelsZipIndex = {};
  for (const entry of await zipList(zip)) {
    if (entry.method !== 0) throw new Error(`${entry.name} is compressed: use the zip as downloaded, not one made again`);
    index[entry.name] = [await zipDataAt(zip, entry), entry.packed];
  }
  return index;
}

async function sha256(blob: Blob): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
}

/** What's wrong with a zip for this version of the app: a pinned file missing or not the pinned one. None: it's right. */
export async function checkModels(zip: Blob, index: ModelsZipIndex, pinned: ModelsLock = lock as ModelsLock,
  onFile: (done: number, of: number) => void = () => {}): Promise<string[]> {
  const wanted = Object.entries(pinned).flatMap(([model, m]) => Object.entries(m.files).map(([path, f]) => ({ name: `${model}/${path}`, ...f })));
  const problems: string[] = [];
  for (const [i, f] of wanted.entries()) {
    const at = index[f.name];
    if (!at) problems.push(`${f.name} is missing`);
    else if (at[1] !== f.bytes || (await sha256(zip.slice(at[0], at[0] + at[1]))) !== f.sha256) problems.push(`${f.name} isn't the right file`);
    onFile(i + 1, wanted.length);
  }
  return problems;
}

/** The zip added in Settings, if it is still the right one for this version (a new version pins new models). */
export async function keptModels(): Promise<KeptModels | null> {
  const kept = await get<KeptModels & { lock?: string }>(KEY, store).catch(() => undefined);
  return kept && kept.lock === JSON.stringify(lock) ? { blob: kept.blob, index: kept.index } : null;
}

/** Whether a zip was added that a newer version no longer takes. */
export async function outdatedModels(): Promise<boolean> {
  const kept = await get<{ lock?: string }>(KEY, store).catch(() => undefined);
  return !!kept && kept.lock !== JSON.stringify(lock);
}

const keepModels = (m: KeptModels) => set(KEY, { ...m, lock: JSON.stringify(lock) }, store);
export const forgetModels = () => del(KEY, store);

/** Checks a picked zip file by file and keeps it. What's wrong with it, for the page; '' when it was kept. */
export async function addModels(file: Blob, onFile: (done: number, of: number) => void = () => {}): Promise<string> {
  try {
    const index = await zipIndex(file);
    const wrong = await checkModels(file, index, undefined, onFile);
    if (wrong.length) throw new Error(`it isn't the zip for this version (${wrong[0]}${wrong.length > 1 ? `, and ${wrong.length - 1} more` : ''})`);
    await keepModels({ blob: file, index });
    return '';
  } catch (err) {
    return `That file can't be used: ${(err as Error).message}. Download ${MODELS_ZIP} again from the Download sealed page.`;
  }
}

// The offer on the first open (#327, board 92): shown once on this computer, kept beside the models.
const OFFERED = 'offered';

/** Whether to offer the models: never offered on this computer, and none kept (an older version's count as offered). */
export async function shouldOfferModels(): Promise<boolean> {
  const offered = await get(OFFERED, store).catch(() => true);
  return !offered && !(await get(KEY, store).catch(() => true));
}

export const markModelsOffered = () => set(OFFERED, true, store).catch(() => {});
