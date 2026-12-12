// A photo's file as something to draw, decoded off the page at the size it is shown (PB-11). Its own file, not in
// lib/shotstage.ts with Pixi, so the preview can start decoding a shot's photos while Pixi is still starting
// (AR-10l): a photo waited for the stage first, and its file read then queued behind the timeline's other reads.

const STEP = 128; // px: a photo is decoded for its box rounded up to this, so a resize doesn't decode at every pixel
export const stepped = (n: number) => Math.max(STEP, Math.ceil(n / STEP) * STEP);

export type Raster = { image: ImageBitmap | HTMLCanvasElement; whole: boolean };
/** A photo started early for a box: `made`, the size asked for (its longer side, px); `image`, the decoding. */
export type Early = { made: number; image: Promise<Raster | null> };

import { croppedSize, sourceCrop, type ClipEdit } from './clipedit';
import { picturePart } from './warp';

// A picture's file fitted inside `w` × `h` px. A photo is decoded off the page and scaled down with the best filter
// (never up: `whole` says it is all there); an SVG is drawn at that size, sharp at any. Null if it can't be read.
// `edit`: a picture's turn and crop (AS-6), drawn from the whole photo so the part kept is as sharp as it can be.
export async function raster(url: string, path: string, w: number, h: number, edit?: ClipEdit | null): Promise<Raster | null> {
  try {
    if (/\.svg$/i.test(path)) {
      const img = new Image();
      img.src = url;
      await img.decode();
      // Cropped, the drawing is made as much larger as the part kept is smaller, so the part stays sharp.
      const part = croppedSize(sourceCrop(edit), 1, 1), more = Math.min(4, 1 / Math.min(part.width, part.height));
      const k = Math.min(w / (img.naturalWidth || 300), h / (img.naturalHeight || 150)) * (edit ? more : 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 300) * k));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 150) * k));
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      return { image: (edit && picturePart(canvas, canvas.width, canvas.height, edit, { width: w, height: h })) || canvas, whole: false };
    }
    const all = await createImageBitmap(await (await fetch(url)).blob());
    const part = edit && picturePart(all, all.width, all.height, edit, { width: w, height: h });
    if (part) {
      const full = croppedSize(sourceCrop(edit), all.width, all.height);
      all.close();
      return { image: part, whole: part.width >= Math.round(full.width) && part.height >= Math.round(full.height) };
    }
    const k = Math.min(1, w / all.width, h / all.height);
    if (k === 1) return { image: all, whole: true };
    const small = await createImageBitmap(all, { resizeWidth: Math.max(1, Math.round(all.width * k)), resizeHeight: Math.max(1, Math.round(all.height * k)), resizeQuality: 'high' });
    all.close();
    return { image: small, whole: false };
  } catch {
    return null;
  }
}

/** The photo at `url` decoded for `el`'s box in screen pixels (rounded up to STEP). */
export function rasterFor(el: HTMLElement, url: string, path: string, edit?: ClipEdit | null): Early {
  const dpr = devicePixelRatio || 1;
  const w = stepped(el.clientWidth * dpr), h = stepped(el.clientHeight * dpr);
  return { made: Math.max(w, h), image: raster(url, path, w, h, edit) };
}
