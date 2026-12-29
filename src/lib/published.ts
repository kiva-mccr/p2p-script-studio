// The published video (YT-1): video.md beside script.md (docs/script-format.md) holds the video's title, description,
// link and thumbnail, typed on Export › Published video. Nothing is sent to a video site or read from one.

import { writeFile } from './files';
import { creditLine } from './fountain';
import { announce } from './news';
import { shownCredits } from './people';
import { listing, readText } from './read';
import { frontValue, setFrontValue } from './script';
import { clock } from './time';
import type { Lane } from './timeline';

const FILE = 'video.md';

// `published`: when Publish was pressed (2026-12-10T22:40:00Z), '' while it isn't. `branch`: the branch it was
// pressed in, '' for script.md. `more`: front matter lines this copy of the app doesn't know, kept as they are.
export type Video = { title: string; description: string; link: string; thumbnail: string; published: string; branch: string; more: string[] };
const KEYS = ['title', 'link', 'thumbnail', 'published', 'branch'] as const;
export const NO_VIDEO: Video = { title: '', description: '', link: '', thumbnail: '', published: '', branch: '', more: [] };

export function parseVideo(text: string): Video {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  const front = end > 0 ? lines.slice(1, end) : [];
  const body = (end > 0 ? lines.slice(end + 1) : lines).join('\n');
  const known = front.join('\n');
  const video: Video = { ...NO_VIDEO, description: body.replace(/^\n/, '').replace(/\n$/, ''),
    more: front.filter((l) => !KEYS.some((k) => l.startsWith(k + ':'))) };
  for (const k of KEYS) video[k] = frontValue(known, k);
  return video;
}

// A value that starts and ends with the same quote would lose them when read back: it is written inside another pair.
const value = (text: string) => (/^(["']).*\1$/.test(text) ? `"${text}"` : text);

export function videoText(video: Video): string {
  let front = '';
  for (const k of KEYS) if (video[k].trim()) front = setFrontValue(front, k, value(video[k].trim().replace(/\s*\n\s*/g, ' ')));
  const lines = [...(front ? front.split('\n') : []), ...video.more];
  if (!lines.length && !video.description) return '';
  return `---\n${lines.join('\n')}${lines.length ? '\n' : ''}---\n${video.description ? `\n${video.description}\n` : ''}`;
}

// The script's video.md, blank when it has none yet. Only a file that isn't there reads as blank: any other error is
// thrown, so a busy shared folder isn't taken for an empty page and written over.
export async function readVideo(dir: FileSystemDirectoryHandle): Promise<Video> {
  try {
    return parseVideo(await readText(dir, FILE));
  } catch (e) {
    if ((e as DOMException).name === 'NotFoundError') return { ...NO_VIDEO };
    throw e;
  }
}

// The same before typing or writing over it. A drive that is gone says NotFoundError as well (KP-119): its folder can't
// be listed either, which throws, so an outage is never taken for a blank page.
export async function videoNow(dir: FileSystemDirectoryHandle): Promise<Video> {
  const video = await readVideo(dir);
  if (!videoText(video) && (await listing(dir)).some((entry) => entry.name === FILE)) return parseVideo(await readText(dir, FILE));
  return video;
}

// Two people on the page at once: each field you changed since `base` is yours, the rest are theirs.
export function mergeVideo(base: Video, mine: Video, theirs: Video): Video {
  const out = { ...theirs };
  for (const k of [...KEYS, 'description'] as const) if (mine[k] !== base[k]) out[k] = mine[k];
  return out;
}

// Saves what was typed: the file is read first, so someone else's change to another field since `base` is kept.
// Returns the file as it now is.
export async function saveVideo(dir: FileSystemDirectoryHandle, base: Video, mine: Video): Promise<Video> {
  const theirs = await videoNow(dir);
  return writeVideo(dir, mergeVideo(base, mine, theirs), theirs);
}

// Writes `out` over `theirs`, the file as just read, unless they are the same. Returns the file as it now is.
// `still`: whether it may still be written (lib/files.ts).
export async function writeVideo(dir: FileSystemDirectoryHandle, out: Video, theirs: Video, still?: () => boolean): Promise<Video> {
  if (videoText(out) !== videoText(theirs)) {
    await writeFile(dir, FILE, videoText(out), still);
    await announce(dir, 'video');
  }
  return parseVideo(videoText(out));
}

// A link the app will open: http(s) only (SE-3), '' for anything else.
export const webLink = (text: string): string => (/^https?:\/\/\S+$/i.test(text.trim()) ? text.trim() : '');

// "Dec 10", with the year once it isn't this one; '' when there is no date.
export function publishedOn(when: string, now = Date.now()): string {
  const time = Date.parse(when);
  if (!Number.isFinite(time)) return '';
  const date = new Date(time);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric' });
}

// "0:00 Intro", one line per section, from the script laid out in time.
export const chapterLines = (lanes: Lane[]): string => lanes.map((l) => `${clock(l.start)} ${l.title}`).join('\n');
// "Sam, Narrator", one line per credit.
export const creditLines = (front: string | null): string => shownCredits(front).map(creditLine).join('\n');
// The description with `lines` added after a blank line.
export const withLines = (description: string, lines: string): string =>
  lines ? `${description.trimEnd()}${description.trim() ? '\n\n' : ''}${lines}` : description;
