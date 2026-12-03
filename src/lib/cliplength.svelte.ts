// How long each video in a script runs (SB-20), so a clip longer than its row's voice-over can run on under the next
// row. Read from each file once (only its header, through a <video>), for the script's folder open; the timeline,
// Play, the exports and the subtitles all ask `clipSeconds`, so they agree.
import { assetFile } from './folder';
import { pictureFiles } from './timeline';
import { rows, type Script } from './script';

const known = $state<{ seconds: Record<string, number> }>({ seconds: {} });
let forDir: FileSystemDirectoryHandle | null = null;
const asked = new Map<string, number>(); // path → the file's lastModified when read (a replaced file is read again)

// A video's length in seconds, once read; undefined until then, or when it can't be read.
export const clipSeconds = (path: string): number | undefined => known.seconds[path];

// Reads the lengths of the script's videos not read yet, one at a time.
export async function readClipLengths(dir: FileSystemDirectoryHandle, script: Script): Promise<void> {
  if (dir !== forDir) {
    forDir = dir;
    asked.clear();
    known.seconds = {};
  }
  const paths = [...new Set(rows(script).flatMap((r) => pictureFiles(r).filter((p) => p.video).map((p) => p.path)))];
  for (const path of paths) {
    const file = await assetFile(dir, path).catch(() => null);
    if (dir !== forDir) return;
    if (!file || asked.get(path) === file.lastModified) continue;
    asked.set(path, file.lastModified);
    const seconds = await videoSeconds(file);
    if (dir !== forDir) return;
    if (seconds) known.seconds = { ...known.seconds, [path]: seconds };
    else if (path in known.seconds) known.seconds = Object.fromEntries(Object.entries(known.seconds).filter(([p]) => p !== path));
  }
}

// A video file's length, or null when the browser can't read it. A recording made in the browser (webm) says it has
// no end (Infinity) until asked for a time past it, so it is asked for one.
export async function videoSeconds(file: Blob): Promise<number | null> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'metadata';
  const wait = (event: string) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('too slow')), 10000);
      video.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
      video.addEventListener('error', () => (clearTimeout(timer), reject(new Error('no video'))), { once: true });
    });
  try {
    const loaded = wait('loadedmetadata');
    video.src = url;
    await loaded;
    if (video.duration === Infinity) {
      const found = wait('durationchange');
      video.currentTime = 1e7;
      await found;
    }
    return Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null;
  } catch {
    return null;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
