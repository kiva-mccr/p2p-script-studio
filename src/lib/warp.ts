import { apply, croppedSize, sourceCrop, squareToQuad, turnedSize, type ClipEdit, type Crop, type Point } from './clipedit';

// A video frame's crop drawn on a canvas (AS-5), for the exports: a rectangle is a part of the frame scaled; a
// flattened crop is straightened pixel by pixel (each output pixel looks up its place in the frame, blended from
// the four pixels around it). `most` caps the output's size (the export's frame), to keep the work small.
export function cropped(src: CanvasImageSource, width: number, height: number, crop: Crop, most: { width: number; height: number }, into?: HTMLCanvasElement): HTMLCanvasElement {
  const full = croppedSize(crop, width, height);
  const k = Math.min(1, most.width / full.width, most.height / full.height);
  const out = into ?? document.createElement('canvas');
  const w = Math.max(1, Math.round(full.width * k)), h = Math.max(1, Math.round(full.height * k));
  if (out.width !== w || out.height !== h) [out.width, out.height] = [w, h];
  const g = out.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  if (crop.kind === 'rect') {
    g.clearRect(0, 0, w, h); // DR-3b: a see-through frame leaves nothing of the one before
    g.drawImage(src, crop.x * width, crop.y * height, crop.w * width, crop.h * height, 0, 0, w, h);
    return out;
  }
  // The frame read back at most at twice the output's size: enough to blend from, without reading a 4K frame whole.
  const s = Math.min(1, (2 * Math.max(w, h)) / Math.max(width, height));
  const sw = Math.max(1, Math.round(width * s)), sh = Math.max(1, Math.round(height * s));
  const read = document.createElement('canvas');
  [read.width, read.height] = [sw, sh];
  const rg = read.getContext('2d', { willReadFrequently: true })!;
  rg.drawImage(src, 0, 0, sw, sh);
  const from = rg.getImageData(0, 0, sw, sh).data;
  const to = g.createImageData(w, h);
  flatten(from, sw, sh, crop.corners.map(([x, y]) => [x * sw, y * sh]) as [Point, Point, Point, Point], to.data, w, h);
  g.putImageData(to, 0, 0);
  return out;
}

// The straightening itself, on raw RGBA pixels (unit-tested): output (u, v) comes from the quad's matching place.
export function flatten(from: Uint8ClampedArray, sw: number, sh: number, quad: [Point, Point, Point, Point], to: Uint8ClampedArray, w: number, h: number) {
  const m = squareToQuad(quad);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [fx, fy] = apply(m, (x + 0.5) / w, (y + 0.5) / h);
      const px = Math.min(sw - 1, Math.max(0, fx - 0.5)), py = Math.min(sh - 1, Math.max(0, fy - 0.5));
      const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1);
      const ax = px - x0, ay = py - y0;
      const o = (y * w + x) * 4;
      for (let c = 0; c < 4; c++) {
        const top = from[(y0 * sw + x0) * 4 + c] * (1 - ax) + from[(y0 * sw + x1) * 4 + c] * ax;
        const bottom = from[(y1 * sw + x0) * 4 + c] * (1 - ax) + from[(y1 * sw + x1) * 4 + c] * ax;
        to[o + c] = top * (1 - ay) + bottom * ay;
      }
    }
  }
}

// A picture's edit (AS-6: a turn and a crop) drawn on a canvas, at most `most` (fitted inside, never larger than the
// file). Null when the edit changes nothing: draw the picture as it is. A turn with a rectangle (or no crop) is drawn
// turned on the canvas; a flattened crop goes through `cropped` with its corners on the file's own picture.
export function picturePart(src: CanvasImageSource, width: number, height: number, edit: Pick<ClipEdit, 'crop' | 'turn'> | null | undefined, most: { width: number; height: number }): HTMLCanvasElement | null {
  if (!edit?.turn && !edit?.crop) return null;
  if (!edit.turn || edit.crop?.kind === 'flat') return cropped(src, width, height, sourceCrop(edit)!, most);
  const t = turnedSize(edit.turn, width, height);
  const r = edit.crop ?? { kind: 'rect', x: 0, y: 0, w: 1, h: 1 };
  const full = { width: r.w * t.width, height: r.h * t.height };
  const k = Math.min(1, most.width / full.width, most.height / full.height);
  const out = document.createElement('canvas');
  [out.width, out.height] = [Math.max(1, Math.round(full.width * k)), Math.max(1, Math.round(full.height * k))];
  const g = out.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.setTransform(k, 0, 0, k, -r.x * t.width * k, -r.y * t.height * k);
  // The file's pixels onto the turned picture's: right (x, y) → (H − y, x); upside down → (W − x, H − y); left → (y, W − x).
  const m: [number, number, number, number, number, number] =
    edit.turn === 1 ? [0, 1, -1, 0, height, 0] : edit.turn === 2 ? [-1, 0, 0, -1, width, height] : [0, -1, 1, 0, 0, width];
  g.transform(...m);
  g.drawImage(src, 0, 0, width, height);
  return out;
}
