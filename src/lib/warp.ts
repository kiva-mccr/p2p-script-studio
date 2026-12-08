import { apply, croppedSize, squareToQuad, type Crop, type Point } from './clipedit';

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
  if (crop.kind === 'rect') {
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
