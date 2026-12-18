import { describe, expect, it } from 'vitest';
import sent from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { kivasSaves, samsSaves, samsVersion } from '../../src/lib/example';
import { touched } from '../../src/lib/history';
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

// BX-15a (the user, 2026-12-18: "a lot of these dots don't actually differ"): the example's History is written as a real
// week of work, each save changing rows, the ones on the same rows as the save before folding into its dot.
describe("the example's History", () => {
  // As fillScripts sends it: the park shot given to two people (#213).
  const draft = sent.replace('status: in review', 'status: draft').replace('(to film)\n', '(to film: Jordan, Leo)\n');
  it('has Kiva write it over several saves, each changing rows, ending on the text as sent', () => {
    const saves = kivasSaves(draft);
    expect(saves.at(-1)!.text).toBe(draft);
    expect(saves.map((s) => s.when)).toEqual([...saves.map((s) => s.when)].sort());
    for (const s of saves) expect(writeScript(parseScript(s.text))).toBe(s.text);
    const rows = saves.slice(1).map((s, i) => touched(saves[i].text, s.text).numbers);
    expect(rows).toEqual([[3], [3], [4], [4], [4], [5], [2], [1, 3], [5]]);
  });

  it('has Sam answer the review in saves of their own, the last only changing how the video looks', () => {
    const saves = samsSaves(draft);
    expect(saves.at(-1)!.text).toBe(samsVersion(draft));
    const changes = saves.map((s, i) => touched(i ? saves[i - 1].text : draft, s.text));
    expect(changes.map((c) => c.numbers)).toEqual([[3], [4], [1], [2, 3, 4]]);
    expect(changes.map((c) => c.style)).toEqual([false, false, false, true]);
  });
});
