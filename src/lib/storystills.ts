// The storyboard's pictures (BD-1): each frame's picture as a small blob URL, as the frame shows it. A picture or PDF
// through its preview (lib/preview.ts, kept in this browser by lib/thumbs.ts); a video's frame at the moment the
// frame starts, decoded by Mediabunny (lib/frames.ts), with its edit's cut, speed and direction (`sourceTime`) and its
// crop; a picture's turn and crop (AS-6) drawn with `picturePart`. Shared, never revoked by the caller.

import { editedLength, sourceTime } from './clipedit';
import { framesAt } from './frames';
import { isSplat } from './filekinds';
import { assetFile } from './folder';
import { madeOnce, stampOf } from './madepics';
import { makePreview } from './preview';
import type { Pic } from './storyboard';
import { thumbKey } from './thumbs';
import { picturePart } from './warp';

const WIDE = 480; // the largest a frame prints (three to a line on a landscape page), at twice its size
const MOST = { width: WIDE, height: WIDE };

// `onLength`: told a video's edited length when its frame is decoded (the printed sheet's play mark, EX-31).
// Each frame is made once and shared (lib/madepics.ts): opening the Storyboard again shows it at once. The callers
// never revoke the URL.
export async function storyStill(dir: FileSystemDirectoryHandle, pic: Pic, onLength?: (seconds: number) => void): Promise<string | null> {
  const file = await assetFile(dir, pic.path).catch(() => null);
  if (!file) return null;
  const key = `story:${thumbKey(dir.name, pic.path)}@${stampOf(file)}@${pic.video}@${pic.at}@${JSON.stringify(pic.edit ?? null)}`;
  // A frame with no picture is not kept (KP-97): thrown, so the store forgets it and the next ask tries again. Its
  // preview's own answer is kept by the preview store, so a file with none is cheap to ask again.
  const make = async () => {
    const m = await makeStill(dir, file, pic);
    if (!m.url) throw new Error('No picture for this frame');
    return m;
  };
  const made = await madeOnce(key, make, (m) => void (m.own && m.url && URL.revokeObjectURL(m.url))).catch(() => null);
  if (!made) return null;
  if (made.seconds !== undefined) onLength?.(made.seconds);
  // KP-96: a frame that is the file's preview itself is asked for again each time: the preview's own entry may have
  // been let go since (its URL freed), and asking again gives the kept one or a new one.
  return made.own ? made.url : previewUrl(dir, file, pic);
}

const previewUrl = async (dir: FileSystemDirectoryHandle, file: File, pic: Pic) => {
  const preview = await makePreview(file, pic.path, thumbKey(dir.name, pic.path)).catch(() => null);
  return !preview || !('url' in preview) ? null : preview.kind === 'video' ? preview.still : preview.url;
};

// `own`: the URL was made here (else it is the file's shared preview's, lib/preview.ts, freed by its own store entry).
type Still = { url: string | null; seconds?: number; own: boolean };

async function makeStill(dir: FileSystemDirectoryHandle, file: File, pic: Pic): Promise<Still> {
  let seconds: number | undefined;
  const own = (url: string | null): Still => ({ url, seconds, own: true });
  if (isSplat(pic.path)) return own(await splatFrame(file, pic)); // GS-1: its row's view
  if (pic.video) {
    const got = await framesAt(file, (length) => {
      seconds = editedLength(pic.edit, length);
      const t = pic.at === Infinity ? editedLength(pic.edit, length) : pic.at;
      return [Math.min(sourceTime(pic.edit, length, t), Math.max(0, length - 0.05))];
    }, WIDE);
    const frame = got?.frames[0];
    if (frame) return own(await blobUrl(picturePart(frame, frame.width, frame.height, pic.edit, MOST) ?? frame));
  }
  if (!pic.video && (pic.edit?.turn || pic.edit?.crop)) {
    // A picture turned or cropped (AS-6): cut from the file itself, so a tight crop stays sharp (KP-91: cut from the
    // 640 px preview, a crop of a fifth of a scan was 128 px blown up). A file the browser can't open (TIFF, PDF,
    // HEIC) is cut from its preview below.
    const whole = await createImageBitmap(file).catch(() => null);
    if (whole) {
      const part = picturePart(whole, whole.width, whole.height, pic.edit, MOST);
      whole.close();
      if (part) return own(await blobUrl(part));
    }
  }
  const preview = await makePreview(file, pic.path, thumbKey(dir.name, pic.path)).catch(() => null);
  if (!preview || !('url' in preview)) return own(null);
  const url = preview.kind === 'video' ? preview.still : preview.url;
  if (preview.kind === 'video' && Number.isFinite(preview.duration)) seconds = editedLength(pic.edit, preview.duration);
  // Not own: never handed out from here (storyStill asks the preview again, KP-96), only its length is kept.
  if (pic.video || (!pic.edit?.turn && !pic.edit?.crop)) return { url, seconds, own: false };
  // A picture turned or cropped that the browser can't open itself: drawn so, from its preview.
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const part = picturePart(img, img.naturalWidth, img.naturalHeight, pic.edit, MOST);
    return part ? own(await blobUrl(part)) : { url, seconds, own: false };
  } catch {
    return own(null);
  }
}

async function splatFrame(file: File, pic: Pic): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const { splatStill } = await import('./splat');
    return URL.createObjectURL(await splatStill(url, pic.path, pic.edit?.view ?? null, WIDE, Math.round((WIDE * 9) / 16)));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function blobUrl(canvas: HTMLCanvasElement): Promise<string | null> {
  return new Promise((done) => canvas.toBlob((blob) => done(blob ? URL.createObjectURL(blob) : null), 'image/webp', 0.85));
}
