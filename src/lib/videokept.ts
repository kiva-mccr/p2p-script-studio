// What was typed on Export › Published video and couldn't be saved, the drive having just gone (KP-119): kept in this
// browser and sent when the drive is back. A field a teammate changed meanwhile stays theirs; yours is kept apart,
// for the page to show until it is put away. Beside it, what the page needs when the drive's going closes it.

import { mergeVideo, parseVideo, videoNow, videoText, writeVideo, type Video } from './published';

type Dir = FileSystemDirectoryHandle;
// `base`: the file as it was when the typing began. `sent`: what a save that never said how it ended was writing.
type Kept = { base: Video; mine: Video; sent?: Video };
const SHOWN = ['title', 'description', 'thumbnail', 'link'] as const; // the person's words, as the page names them
export type Lost = Partial<Record<(typeof SHOWN)[number], string>>;

/** The page being open: its script's folder name, and `again` once the drive's going or coming closed it, for the
 * script screen to open it again. `outages` counts the times the drive was found gone: a save begun before one is given up. */
export const videoPage = { open: '', again: '', outages: 0 };

const typedKey = (folder: string, script: string) => `unsaved-video:${folder}/${script}`;
const lostKey = (folder: string, script: string) => `lost-video:${folder}/${script}`;

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null; // blocked, or not JSON
  }
}
function write(key: string, value: object | null): void {
  try {
    if (value && Object.keys(value).length) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // Blocked or full: the page still holds it.
  }
}

export const typedOf = (folder: string, script: string): Kept | null => read(typedKey(folder, script));
export const keepTyped = (folder: string, script: string, kept: Kept | null): void => write(typedKey(folder, script), kept);
export const lostOf = (folder: string, script: string): Lost => read(lostKey(folder, script)) ?? {};
export const keepLost = (folder: string, script: string, lost: Lost): void => write(lostKey(folder, script), lost);

/** `mine` over the file as it is now, after a time away: a field someone else changed since `base` stays theirs (`won`).
 * One that reads as `sent` is your own, saved after all. */
export function settleVideo(base: Video, typed: Video, theirs: Video, sent = base): { out: Video; lost: Lost; won: (keyof Lost)[] } {
  const mine = parseVideo(videoText(typed)); // as the file would give it back
  const out = mergeVideo(base, mine, theirs);
  const lost: Lost = {};
  const won: (keyof Lost)[] = [];
  for (const k of SHOWN) {
    if (mine[k] === base[k] || theirs[k] === base[k] || theirs[k] === sent[k] || theirs[k] === mine[k]) continue;
    out[k] = theirs[k];
    won.push(k);
    if (mine[k]) lost[k] = mine[k];
  }
  // When and from which branch it was published go together, and aren't words to hand back.
  if (theirs.published !== base.published || theirs.branch !== base.branch) [out.published, out.branch] = [theirs.published, theirs.branch];
  return { out, lost, won };
}

/** Whether what is begun now may still write: not once the drive was found gone. */
export function sinceNow(): () => boolean {
  const { outages } = videoPage;
  return () => outages === videoPage.outages;
}

/** Saves `mine` by that rule, and keeps what lost. `folder` and `script` name the team's folder and the script's. */
export async function sendVideo(dir: Dir, folder: string, script: string, { base, mine, sent }: Kept, still = sinceNow()): Promise<Video> {
  const theirs = await videoNow(dir);
  if (!still()) throw new Error('The drive went meanwhile');
  const { out, lost } = settleVideo(base, mine, theirs, sent);
  const saved = await writeVideo(dir, out, theirs, still);
  if (Object.keys(lost).length) keepLost(folder, script, { ...lostOf(folder, script), ...lost });
  return saved;
}

/** Sends what waits for one script. The file as it then is; null when nothing waited. */
export async function sendTyped(dir: Dir, folder: string, script: string, still = sinceNow()): Promise<Video | null> {
  const kept = typedOf(folder, script);
  if (!kept) return null;
  const saved = await sendVideo(dir, folder, script, kept, still);
  if (JSON.stringify(typedOf(folder, script)) === JSON.stringify(kept)) keepTyped(folder, script, null);
  return saved;
}

/** The drive is there: what waits for any of `team`'s scripts. One that can't be sent waits for its page to open. */
export async function sendAllTyped(team: Dir): Promise<void> {
  const start = typedKey(team.name, '');
  for (const key of Object.keys(localStorage).filter((k) => k.startsWith(start))) {
    const script = key.slice(start.length);
    await team.getDirectoryHandle(script).then((dir) => sendTyped(dir, team.name, script)).catch(() => {});
  }
}
