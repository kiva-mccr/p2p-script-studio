// SW-2: ready-made stitches write today's words, so an old script reads as the same choice and plays the same.
import { describe, expect, it } from 'vitest';
import { parseScript, rows } from '../../src/lib/script';
import { insetEdit, insetsOf, layout, writeInset, type InsetClip } from '../../src/lib/timeline';
import { editText } from '../../src/lib/clipedit';
import { isVideo } from '../../src/lib/filekinds';
import { endWay, readyEnd } from '../../src/lib/readymade';

// Row 1 is 4 s, sun.mp4 is 6 s: from 1 s it reaches 3 s past its row's end.
const script = (part: string, edit = '') => `## 1 <!-- id: aaaaa -->
Dialogue:
Water rises as vapour, rises again.

Files:
- assets/leaf.jpg
- assets/sun.mp4${edit} (timeline)

Timeline: ${part}

## 2 <!-- id: bbbbb -->
Dialogue:
Clouds gather and rain falls.

Files:
- assets/sky.jpg
- assets/arrow.png (timeline)

Timeline: inset assets/arrow.png from 2 s
`;
const clip = (path: string) => (isVideo(path) ? 6 : undefined);
function at(text: string) {
  const s = parseScript(text), laid = layout(s, () => ({ seconds: 4, take: true }), clip), byId = new Map(rows(s).map((r) => [r.id, r]));
  const insets = insetsOf(laid.blocks, byId, clip, laid.total);
  return { row: rows(s)[0], sun: insets.find((c) => c.path === 'assets/sun.mp4')!, insets };
}
const times = (insets: InsetClip[]) => insets.map((c) => [c.path, c.start, c.seconds, c.cut]);

describe('ready-made ends (SW-2)', () => {
  // Today's words for each switch, and the ready-made each reads as.
  const OLD: [string, string, string][] = [
    ['inset assets/sun.mp4 from 1 s', '', 'own'],
    ['inset assets/sun.mp4 from 1 s', ' (edit: 2×)', 'own'],
    ['inset assets/sun.mp4 from 1 s stops', '', 'stops'],
    ['inset assets/sun.mp4 from 1 s stops', ' (edit: 0.5×)', 'stops'],
    ['inset assets/sun.mp4 from 1 s', ' (edit: fit turn)', 'fit'],
    ['inset assets/sun.mp4 from 1 s stops', ' (edit: fit turn)', 'fit'],
    ['inset assets/sun.mp4 from 1 s for 2 s', ' (edit: fit row)', 'exact'],
    ['inset assets/sun.mp4 from 1 s for 2 s', '', 'exact'],
    ['inset assets/sun.mp4 from 1 s for 5 s stops', ' (edit: fit row)', 'stops'],
    ['inset assets/sun.mp4 from 1 s for 2 s to "again"', '', 'stitch'],
  ];
  it('reads each of today’s switches as its ready-made', () => {
    for (const [part, edit, way] of OLD) expect(endWay(at(script(part, edit)).sun), part + edit).toBe(way);
  });
  it('picking the way an old script already has writes the same words, so it plays the same', () => {
    for (const [part, edit, way] of OLD) {
      if (way === 'stitch' || (way === 'exact' && !edit)) continue; // a stitch isn't a ready-made; a trim keeps its speed below
      const { row, sun, insets } = at(script(part, edit));
      const made = readyEnd(sun, insetEdit(row, sun.path), way as never);
      expect(writeInset(made.inset), part + edit).toBe(part);
      const again = at(script(writeInset(made.inset), editText(made.edit) ? ` (edit: ${editText(made.edit)})` : ''));
      expect(times(again.insets), part + edit).toEqual(times(insets));
    }
  });
  it('writes today’s words for each choice, its speed kept where it plays at its speed', () => {
    const { row, sun } = at(script('inset assets/sun.mp4 from 1 s', ' (edit: 2×)'));
    const words = (way: Parameters<typeof readyEnd>[2], seconds?: number) => {
      const m = readyEnd(sun, insetEdit(row, sun.path), way, seconds);
      return [writeInset(m.inset), editText(m.edit)];
    };
    expect(words('own')).toEqual(['inset assets/sun.mp4 from 1 s', '2×']);
    expect(words('stops')).toEqual(['inset assets/sun.mp4 from 1 s stops', '2×']);
    expect(words('fit')).toEqual(['inset assets/sun.mp4 from 1 s', 'fit turn']);
    expect(words('exact', 2.04)).toEqual(['inset assets/sun.mp4 from 1 s for 2 s', 'fit row']);
  });
  it('Stop caps a length typed, keeping it', () => {
    const { row, sun } = at(script('inset assets/sun.mp4 from 1 s for 5 s', ' (edit: fit row)'));
    const m = readyEnd(sun, insetEdit(row, sun.path), 'stops');
    expect([writeInset(m.inset), editText(m.edit)]).toEqual(['inset assets/sun.mp4 from 1 s for 5 s stops', 'fit row']);
    // A new length typed under Stop keeps the cap (fresh-eyes review).
    const capped = at(script('inset assets/sun.mp4 from 1 s for 5 s stops', ' (edit: fit row)'));
    expect(writeInset(readyEnd(capped.sun, insetEdit(capped.row, capped.sun.path), 'stops', 4).inset)).toBe('inset assets/sun.mp4 from 1 s for 4 s stops');
  });
  it('lets go of an end stitch, keeping a start stitch and its fit', () => {
    const { row, sun } = at(script('inset assets/sun.mp4 from 1 s for 2 s from "rises" to "again" fits'));
    expect(endWay(sun)).toBe('stitch');
    expect(writeInset(readyEnd(sun, insetEdit(row, sun.path), 'stops').inset)).toBe('inset assets/sun.mp4 from 1 s from "rises" fits stops');
    const ended = at(script('inset assets/sun.mp4 from 1 s for 2 s to "again" fits')).sun;
    expect(writeInset(readyEnd(ended, null, 'own').inset)).toBe('inset assets/sun.mp4 from 1 s');
  });
});
