// A file's facts for the asset browser's List view (AS-16c, Kiva's pick 2026-12-13: "put the details in the list"):
// its size, its pixels and its length. Read from the file's start only, never the whole picture or video decoded:
// a picture's size from its header (image-size), a video's or a sound's from its container (Mediabunny).
import { previewKind } from './preview';

export type Facts = { bytes: number; width?: number; height?: number; seconds?: number };

const HEAD = 256 * 1024; // a picture's header is nearly always in its first 256 KB
const WHOLE = 40 * 1024 * 1024; // past this a picture whose size isn't in its head is left without one
const known = new Map<string, Promise<Facts>>(); // kept while the app is open, by file and its version

/** What the List view says about `file` (named `name`). A part it can't read is left out, never an error. */
export function factsOf(file: File, name = file.name): Promise<Facts> {
  const key = `${name}:${file.size}:${file.lastModified}`;
  let got = known.get(key);
  if (!got) known.set(key, (got = read(file, name)));
  return got;
}

async function read(file: File, name: string): Promise<Facts> {
  const facts: Facts = { bytes: file.size };
  const kind = previewKind(name) ?? (/\.(heic|heif|psd|ico|tga)$/i.test(name) ? 'image' : null);
  try {
    if (kind === 'image' || kind === 'tif') Object.assign(facts, await pictureSize(file));
    else if (kind === 'video' || kind === 'audio') Object.assign(facts, await mediaFacts(file));
  } catch {
    // not readable as its name says: only the size
  }
  return facts;
}

async function pictureSize(file: File): Promise<{ width?: number; height?: number }> {
  const { imageSize } = await import('image-size');
  const size = async (blob: Blob) => imageSize(new Uint8Array(await blob.arrayBuffer()));
  let got;
  try {
    got = await size(file.slice(0, HEAD));
  } catch (e) {
    if (file.size <= HEAD || file.size > WHOLE) throw e;
    got = await size(file);
  }
  // A photo turned by its EXIF (orientation 5 to 8) shows on its side: say the size as it shows.
  const turned = (got.orientation ?? 1) >= 5;
  return turned ? { width: got.height, height: got.width } : { width: got.width, height: got.height };
}

async function mediaFacts(file: File): Promise<{ width?: number; height?: number; seconds?: number }> {
  const { Input, BlobSource, ALL_FORMATS } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    // The container's own length first: computeDuration reads an MP3 or a WebM without cues to its end.
    const seconds = (await input.getDurationFromMetadata()) ?? (await input.computeDuration());
    const video = await input.getPrimaryVideoTrack();
    return video ? { seconds, width: video.displayWidth, height: video.displayHeight } : { seconds };
  } finally {
    input.dispose();
  }
}

/** "2.4 MB", "830 KB", "12 bytes". */
export function bytesText(bytes: number): string {
  if (bytes < 1000) return `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}`;
  const [n, unit] = bytes < 1e6 ? [bytes / 1e3, 'KB'] : bytes < 1e9 ? [bytes / 1e6, 'MB'] : [bytes / 1e9, 'GB'];
  return `${n < 10 ? n.toFixed(1) : Math.round(n)} ${unit}`;
}
