import { describe, expect, it } from 'vitest';
import sent from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { samsVersion } from '../../src/lib/example';
import { parseScript, writeScript, type Row } from '../../src/lib/script';
import { changeChoices, readChoices } from '../../src/lib/timeline';
import { readLayers } from '../../src/lib/layers';

// The example opens on Sam's version (AP-47): docs/example's text with the timeline's lines and a slower zoom.
describe('samsVersion', () => {
  it('adds the timeline lines in the script format, leaving the dialogue as recorded', () => {
    const text = samsVersion(sent);
    expect(writeScript(parseScript(text))).toBe(text);
    expect(text).toContain('Timeline: cuts at "running", clip runs');
    expect(text).toContain('Timeline: then hold 2 s');
    expect(text).toContain('- assets/zoom-sketch.svg (timeline)');
    expect(text).toContain(', then placeholder 3 s "Time-lapse of a seedling growing"\n');
    expect(text).toContain('- A real leaf in sunlight (to film: Jordan)\n'); // one person on it (#213)
    const dialogue = (t: string) => parseScript(t).blocks.flatMap((b) => (b.type === 'row' ? [b.dialogue] : []));
    expect(dialogue(text)).toEqual(dialogue(sent));
  });

  // The example update (2026-12-17): a collage in a named layout with two pictures taking turns in one place (row 3),
  // a cropped picture and two clips on top in two places, layered, one stitched to words (row 4), in the words the app itself writes.
  it('shows a named collage, turns in one place, a crop and clips on top as layers', () => {
    const script = parseScript(samsVersion(sent));
    const rows = script.blocks.filter((b): b is Row & { type: 'row' } => b.type === 'row');
    const [three, four] = [rows[2], rows[3]];
    const c3 = readChoices(three.timeline);
    expect(c3.collage).toBe(true);
    expect(c3.layout).toBe('big and small');
    expect(c3.same).toEqual(['assets/chloroplast.svg']);
    expect(c3.cuts).toEqual(['chlorophyll']);
    const c4 = readChoices(four.timeline);
    expect(c4.insets.map((i) => i.path)).toEqual(['assets/leaf-push-in.mp4', 'assets/icons-ingredients.svg']);
    // A stitch (SW-1): the icons show from "sugar" to "grow", following Ana's take.
    expect(c4.insets[1].stitch).toEqual({ from: { kind: 'word', word: 'sugar' }, to: { kind: 'word', word: 'grow' } });
    expect(four.files).toContain('assets/glucose-model.png (edit: crop 10% 8% 80% 84%)');
    expect(readLayers(script.front)).toEqual(['top right small', 'at 50% 8% size 40%']);
    // Written as the app writes them: saving either row unchanged leaves its Timeline line as it is.
    for (const row of [three, four]) expect(changeChoices(row, () => {})).toBe(row.timeline);
  });
});
