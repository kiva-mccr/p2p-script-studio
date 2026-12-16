import { frontValue, setFrontValue } from './script';
import { freeBox, placeKey, type Corner, type Inset, type InsetSize } from './timeline';

// A place from its key ("top left small", "at 12% 8% size 30%"), or null for words that are none.
const PCT = '(\\d+(?:\\.\\d+)?)%';
const PLACE = new RegExp(`^(?:(top left|top right|bottom left|bottom right) (small|medium|large)|at ${PCT} ${PCT} size ${PCT})$`, 'i');
export function placeFrom(key: string): Pick<Inset, 'corner' | 'size' | 'box'> | null {
  const m = key.trim().match(PLACE);
  if (!m) return null;
  if (m[1]) return { corner: m[1].toLowerCase() as Corner, size: m[2].toLowerCase() as InsetSize };
  return { corner: 'bottom right', size: 'medium', box: freeBox(Number(m[3]), Number(m[4]), Number(m[5])) };
}
// AS-29b (Kiva, 2026-12-16: "reorder the positions and custom position lines from top to bottom so that you can have
// things stacked on top of each other but still usable"): the places as layers, front first, in the front matter:
// `layers: [at 40% 50% size 30%, top left small]`. The first is drawn in front in the preview, the MP4 and the XML.
// A place not listed goes in front of the listed ones, in the order it is first used; without the line, every place
// is in the order it is first used, the first at the back (AS-25). A listed place with no clips is an empty line.
const LAYERS = 'layers';
export function readLayers(front: string | null): string[] {
  const keys = frontValue(front, LAYERS).replace(/^\[|\]$/g, '').split(',').map(placeFrom).filter((p) => p !== null).map(placeKey);
  return [...new Set(keys)];
}
export function withLayers(front: string | null, keys: string[]): string | null {
  if (keys.length) return setFrontValue(front, LAYERS, `[${keys.join(', ')}]`);
  return (front ?? '').split('\n').filter((l) => !l.startsWith(LAYERS + ':')).join('\n') || null;
}
