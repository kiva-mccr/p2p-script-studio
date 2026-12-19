import { describe, expect, it } from 'vitest';
import { parseScript, type Row } from '../../src/lib/script';
import { layout } from '../../src/lib/timeline';
import { EDIT, editFps, editFrame, howToOpen, plan, stretches, toSrt, toXml, type EditHow } from '../../src/lib/editxml';

const source = `# Intro

## 1 <!-- id: aaaaa -->
Dialogue:
Every leaf is a **tiny factory**.

On screen:
Push in on a leaf.

Files:
- assets/leaf.jpg
- assets/push-in.mp4

Timeline: then hold 2 s

## 2 <!-- id: bbbbb -->
Dialogue:
Sun, water and air.

On screen:
Icons slide in.

Files:
- assets/icons.svg
- assets/sketch.png (timeline)
- [Zoom animation](https://example.com/zoom.mp4)

Timeline: collage, then placeholder 3 s "Drone shot"

# Wrap-up

## 3 <!-- id: ccccc -->
Dialogue:
And the leftover?

On screen:
A deep breath in the park.
`;

const script = parseScript(source);
// Rows 1 and 3 have takes (4 s and 2 s); row 2 reads for 5 s.
const lengths: Record<string, { seconds: number; take: boolean }> = { aaaaa: { seconds: 4, take: true }, bbbbb: { seconds: 5, take: false }, ccccc: { seconds: 2, take: true } };
const laid = layout(script, (row: Row) => lengths[row.id]);
const made = (how: Partial<EditHow> = {}) => plan(script, laid, { ...EDIT, ...how });

describe('plan', () => {
  it('lays a sequence, a hold on a video, a collage as one picture, a placeholder card and a card for a row with no pictures on V1', () => {
    const p = made();
    expect(p.total).toBe(4 + 2 + 5 + 3 + 2);
    expect(p.video).toHaveLength(1);
    expect(p.video[0]).toEqual([
      { name: 'leaf.jpg', start: 0, seconds: 2 },
      { name: 'push-in.mp4', start: 2, seconds: 2 },
      { name: 'push-in-last-frame.png', start: 4, seconds: 2 }, // a video holds on its last frame
      { name: 'row-2-collage.png', start: 6, seconds: 5 },
      { name: 'card-placeholder-2.png', start: 11, seconds: 3 },
      { name: 'card-row-3.png', start: 14, seconds: 2 },
    ]);
    expect(p.media.get('row-2-collage.png')).toEqual({ kind: 'collage', paths: ['assets/icons.svg', 'assets/sketch.png'] });
    expect(p.media.get('card-placeholder-2.png')).toEqual({ kind: 'card', text: 'Drone shot' });
    expect(p.media.get('card-row-3.png')).toEqual({ kind: 'card', text: 'A deep breath in the park.' });
  });

  it("lists what a placeholder's row and a row with no pictures still have to find, when asked (#227)", () => {
    const toFind = (row: Row) => (row.id === 'bbbbb' ? ['river-drone.mp4', 'a map of the river'] : row.id === 'ccccc' ? ['Park b-roll'] : []);
    const p = plan(script, laid, EDIT, toFind);
    expect(p.media.get('card-placeholder-2.png')).toEqual({ kind: 'card', text: 'Drone shot', find: ['river-drone.mp4', 'a map of the river'] });
    expect(p.media.get('card-row-3.png')).toEqual({ kind: 'card', text: 'A deep breath in the park.', find: ['Park b-roll'] });
    // Nothing to find: the card is as before.
    expect(plan(script, laid, EDIT, () => []).media.get('card-row-3.png')).toEqual({ kind: 'card', text: 'A deep breath in the park.' });
  });

  it('puts only the takes on A1, and a row with no take leaves a gap there', () => {
    expect(made().audio).toEqual([{ name: 'take-1.wav', start: 0, seconds: 4 }, { name: 'take-3.wav', start: 14, seconds: 2 }]);
  });

  it('stacks a collage on its own tracks when asked, with .svg turned into .png', () => {
    const p = made({ stacked: true });
    expect(p.video).toHaveLength(2);
    expect(p.video[0][3]).toEqual({ name: 'icons.png', start: 6, seconds: 5, box: { x: 0, y: 0, w: 0.5, h: 1 } });
    expect(p.video[1]).toEqual([{ name: 'sketch.png', start: 6, seconds: 5, box: { x: 0.5, y: 0, w: 0.5, h: 1 } }]);
    expect(p.media.get('icons.png')).toEqual({ kind: 'png', path: 'assets/icons.svg' });
  });

  it('puts each of four collage pictures in its corner of the frame on its own track', () => {
    const s = parseScript(source.replace('- assets/sketch.png (timeline)', '- assets/sketch.png (timeline)\n- assets/a.png\n- assets/b.png'));
    const p = plan(s, layout(s, (row: Row) => lengths[row.id]), { ...EDIT, stacked: true });
    expect(p.video.slice(0, 4).map((t) => t.find((i) => i.start === 6)?.box)).toEqual([
      { x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ]);
    const xml = toXml(p, 'x', { ...EDIT, stacked: true }, { 'a.png': { width: 1920, height: 1080 } });
    expect(xml).toContain('<value>50</value></parameter><parameter><parameterid>center</parameterid><name>Center</name><value><horiz>-0.25</horiz><vert>0.25</vert></value>');
  });

  // AS-12: pictures linked into one place take turns there while the other places stay.
  const turning = (timeline: string) => {
    const s = parseScript(source.replace('- assets/sketch.png (timeline)', '- assets/sketch.png (timeline)\n- assets/clip.mp4').replace('Timeline: collage, then placeholder 3 s "Drone shot"', timeline));
    return (how: Partial<EditHow> = {}) => plan(s, layout(s, (row: Row) => lengths[row.id]), { ...EDIT, ...how });
  };
  it('cuts a collage whose place takes turns into one picture per stretch, its videos going on from where they were (AS-12)', () => {
    const p = turning('Timeline: collage, same place assets/clip.mp4')();
    expect(p.video[0].slice(3)).toEqual([
      { name: 'row-2-collage-1.png', start: 6, seconds: 2.5 },
      { name: 'row-2-collage-2.png', start: 8.5, seconds: 2.5 }, // the clip starts with its turn: no `into`,
      { name: 'card-row-3.png', start: 11, seconds: 2 },
    ]);
    expect(p.media.get('row-2-collage-1.png')).toEqual({ kind: 'collage', paths: ['assets/icons.svg', 'assets/sketch.png'] });
    expect(p.media.get('row-2-collage-2.png')).toEqual({ kind: 'collage', paths: ['assets/icons.svg', 'assets/clip.mp4'] });
  });
  it("stacks such a collage a track per place, the place's pictures one after another in its box (AS-12)", () => {
    const p = turning('Timeline: collage, same place assets/clip.mp4')({ stacked: true });
    expect(p.video).toHaveLength(2);
    expect(p.video[0][3]).toEqual({ name: 'icons.png', start: 6, seconds: 5, box: { x: 0, y: 0, w: 0.5, h: 1 } });
    expect(p.video[1]).toEqual([
      { name: 'sketch.png', start: 6, seconds: 2.5, box: { x: 0.5, y: 0, w: 0.5, h: 1 } },
      { name: 'clip.mp4', start: 8.5, seconds: 2.5, box: { x: 0.5, y: 0, w: 0.5, h: 1 } },
    ]);
  });
  it('holds the last stretch of such a collage, or the last picture of each place (AS-12)', () => {
    const one = turning('Timeline: collage, same place assets/clip.mp4, then hold 2 s')();
    expect(one.video[0][4]).toEqual({ name: 'row-2-collage-2.png', start: 8.5, seconds: 4.5 });
    const stacked = turning('Timeline: collage, same place assets/clip.mp4, then hold 2 s')({ stacked: true });
    expect(stacked.video[0][3]).toEqual({ name: 'icons.png', start: 6, seconds: 7, box: { x: 0, y: 0, w: 0.5, h: 1 } });
    expect(stacked.video[1][2]).toEqual({ name: 'clip-last-frame.png', start: 11, seconds: 2, box: { x: 0.5, y: 0, w: 0.5, h: 1 } });
  });

  it('holds a still longer instead of adding a clip', () => {
    const s = parseScript(source.replace('- assets/push-in.mp4\n', ''));
    const p = plan(s, layout(s, (row: Row) => lengths[row.id]), EDIT);
    expect(p.video[0][0]).toEqual({ name: 'leaf.jpg', start: 0, seconds: 6 });
  });

  it('marks each row with its number, its section and its dialogue, and names links that are not in the zip', () => {
    const p = made();
    expect(p.markers.map((m) => m.name)).toEqual(['Row 1 · Intro', 'Row 2', 'Row 3 · Wrap-up']);
    expect(p.markers[0].comment).toBe('Every leaf is a tiny factory.');
    expect(p.markers[1].comment).toBe('Sun, water and air.\nNot in the zip: Zoom animation (https://example.com/zoom.mp4)');
    expect(p.links).toEqual([{ row: 2, label: 'Zoom animation', target: 'https://example.com/zoom.mp4' }]);
    expect(made({ markers: false }).markers).toEqual([]);
  });

  it('gives the preview each named section, running to the next one, only when rows are marked (#254)', () => {
    expect(made().sections).toEqual([{ start: 0, seconds: 14, title: 'Intro', row: 1 }, { start: 14, seconds: 2, title: 'Wrap-up', row: 3 }]);
    expect(made({ markers: false }).sections).toEqual([]);
  });

  it('gives two different files with the same name different names', () => {
    const s = parseScript(source.replace('- assets/push-in.mp4', '- other/leaf.jpg'));
    const p = plan(s, layout(s, (row: Row) => lengths[row.id]), EDIT);
    expect([...p.media.keys()].slice(0, 2)).toEqual(['leaf.jpg', 'leaf-2.jpg']);
  });
});

describe('toXml', () => {
  it('writes Final Cut Pro 7 XML with the frame size, the rate and frames for every clip', () => {
    const xml = toXml(made(), 'Leaves & light', EDIT, { 'leaf.jpg': { width: 3840, height: 2160 }, 'push-in.mp4': { width: 1920, height: 1080, seconds: 10 } });
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<!DOCTYPE xmeml>\n<xmeml version="5">/);
    expect(xml).toContain('<name>Leaves &amp; light</name>');
    expect(xml).toContain('<duration>480</duration>'); // 16 s at 30 fps
    expect(xml).toContain('<width>1920</width><height>1080</height><pixelaspectratio>square</pixelaspectratio>');
    expect(xml).toContain('<rate><timebase>30</timebase><ntsc>FALSE</ntsc></rate>');
    expect(xml).toMatch(/<name>push-in\.mp4<\/name><enabled>TRUE<\/enabled><duration>300<\/duration>.*?<start>60<\/start><end>120<\/end><in>0<\/in><out>60<\/out>/);
    expect(xml).toContain('<pathurl>media/leaf.jpg</pathurl>');
    expect(xml).not.toContain('Basic Motion'); // a 4K picture fills HD as Resolve fits it: no scale of its own
    expect(xml.match(/<file id="file-1"/g)).toHaveLength(1); // a file is described once, then referred to
    expect(xml).toContain('<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>');
    expect(xml).toContain('<marker><name>Row 2</name><comment>Sun, water and air.\nNot in the zip: Zoom animation (https://example.com/zoom.mp4)</comment><in>180</in><out>-1</out></marker>');
    expect(new DOMParserLike(xml).ok).toBe(true);
  });

  it('writes 29.97 as NTSC with frames counted at 30000/1001', () => {
    const xml = toXml(made(), 'x', { ...EDIT, fps: '29.97' });
    expect(xml).toContain('<rate><timebase>30</timebase><ntsc>TRUE</ntsc></rate>');
    expect(xml).toContain(`<duration>${Math.round(16 * 30000 / 1001)}</duration>`);
  });

  it('ends a take early when the WAV is shorter than its turn', () => {
    const xml = toXml(made(), 'x', { ...EDIT, fps: '25' }, { 'take-3.wav': { seconds: 1 } });
    expect(xml).toMatch(/<name>take-3\.wav<\/name>.*?<start>350<\/start><end>375<\/end>/);
  });

  it('escapes paths with spaces', () => {
    const s = parseScript(source.replace('assets/leaf.jpg', 'assets/Leaf%20shot.jpg'));
    expect(toXml(plan(s, layout(s, (row: Row) => lengths[row.id]), EDIT), 'x', EDIT)).toContain('<pathurl>media/Leaf%2520shot.jpg</pathurl>');
  });
});

describe('your own frame rate and size (#217)', () => {
  it('writes the size and rate you typed', () => {
    const how: EditHow = { ...EDIT, size: 'custom', ownWidth: '1080', ownHeight: '1350', fps: 'custom', ownFps: '23.976' };
    expect(editFrame(how)).toEqual({ width: 1080, height: 1350 });
    const xml = toXml(made(how), 'x', how);
    expect(xml).toContain('<width>1080</width><height>1350</height>');
    expect(xml).toContain('<rate><timebase>24</timebase><ntsc>TRUE</ntsc></rate>');
  });

  it('rounds a rate the XML cannot say to whole frames', () => {
    const xml = toXml(made(), 'x', { ...EDIT, fps: 'custom', ownFps: '12.5' });
    expect(xml).toContain('<rate><timebase>13</timebase><ntsc>FALSE</ntsc></rate>');
  });

  it('has no size or rate while a box holds something else', () => {
    expect(editFrame({ ...EDIT, size: 'custom', ownWidth: 'wide', ownHeight: '1080' })).toBeNull();
    expect(editFps({ ...EDIT, fps: 'custom', ownFps: '121' })).toBeNull();
    expect(editFps(EDIT)).toBe(30);
  });
});

describe('toSrt', () => {
  it('times each row\'s dialogue like the timeline', () => {
    expect(toSrt(made({ captions: true }).captions)).toBe(
      '1\n00:00:00,000 --> 00:00:04,000\nEvery leaf is a tiny factory.\n\n2\n00:00:06,000 --> 00:00:11,000\nSun, water and air.\n\n3\n00:00:14,000 --> 00:00:16,000\nAnd the leftover?\n');
    expect(made({ captions: false }).captions).toEqual([]);
    expect(EDIT.captions).toBe(true); // EX-35: the subtitles go in the zip unless unticked
  });
});

// Checks the XML's tags open and close in order (no DOMParser in Node).
class DOMParserLike {
  ok = true;
  constructor(xml: string) {
    const stack: string[] = [];
    for (const m of xml.replace(/<\?[^>]*\?>|<!DOCTYPE[^>]*>/g, '').matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) {
      if (m[3]) continue;
      if (!m[1]) stack.push(m[2]);
      else if (stack.pop() !== m[2]) this.ok = false;
    }
    if (stack.length) this.ok = false;
  }
}

describe('a clip longer than its row (SB-20)', () => {
  const clip = (path: string) => (path === 'assets/push-in.mp4' ? 5 : undefined);
  it('runs on under what follows, when asked: one longer clip, the hold under it, the collage after it', () => {
    const runs = parseScript(source.replace('Timeline: then hold 2 s', 'Timeline: clip runs, then hold 2 s'));
    const p = plan(runs, layout(runs, (row: Row) => lengths[row.id], clip), EDIT);
    expect(p.total).toBe(16);
    expect(p.video[0]).toEqual([
      { name: 'leaf.jpg', start: 0, seconds: 2 },
      { name: 'push-in.mp4', start: 2, seconds: 5 }, // 2 s in its row, then under the hold and 1 s of row 2
      { name: 'row-2-collage.png', start: 7, seconds: 4 },
      { name: 'card-placeholder-2.png', start: 11, seconds: 3 },
      { name: 'card-row-3.png', start: 14, seconds: 2 },
    ]);
    expect(p.audio.map((a) => [a.start, a.seconds])).toEqual([[0, 4], [14, 2]]); // the voice-over doesn't move
  });
  it('or the row waits for it, and the hold after holds its last frame', () => {
    const waits = parseScript(source.replace('Timeline: then hold 2 s', 'Timeline: clip waits, then hold 2 s'));
    const p = plan(waits, layout(waits, (row: Row) => lengths[row.id], clip), EDIT);
    expect(p.total).toBe(19);
    expect(p.video[0].slice(0, 4)).toEqual([
      { name: 'leaf.jpg', start: 0, seconds: 2 },
      { name: 'push-in.mp4', start: 2, seconds: 5 },
      { name: 'push-in-last-frame.png', start: 7, seconds: 2 },
      { name: 'row-2-collage.png', start: 9, seconds: 5 },
    ]);
    expect(p.audio[0]).toMatchObject({ start: 0, seconds: 4 });
  });
});

describe('stretches (AS-12)', () => {
  const at = (path: string, start: number, seconds: number) => ({ path, start, seconds });
  it('cuts wherever any place changes, each place on the picture of that moment', () => {
    // Two places with turns share the row equally each: 3 s and 2 s turns in a 6 s row.
    const places = [[at('a', 0, 3), at('b', 3, 3)], [at('c', 0, 2), at('d', 2, 2), at('e', 4, 2)], [at('f', 0, 6)]];
    expect(stretches(places, 0, 6)).toEqual([
      { start: 0, seconds: 2, paths: ['a', 'c', 'f'], into: [0, 0, 0] },
      { start: 2, seconds: 1, paths: ['a', 'd', 'f'], into: [2, 0, 2] },
      { start: 3, seconds: 1, paths: ['b', 'd', 'f'], into: [0, 1, 3] },
      { start: 4, seconds: 2, paths: ['b', 'e', 'f'], into: [1, 0, 4] },
    ]);
  });
  it('starts where a video running on from the row before stops covering it, its pictures as far in as the preview shows them (SB-20)', () => {
    const places = [[at('a', 0, 4)], [at('b', 0, 2), at('c', 2, 2)]];
    expect(stretches(places, 2.5, 4)).toEqual([{ start: 2.5, seconds: 1.5, paths: ['a', 'c'], into: [2.5, 0.5] }]);
  });
  it('takes cuts closer than a frame as one: never a stretch too short to show', () => {
    // Equal shares of 1.35 s: 0.675 and 0.6750000000000002; and a word's cut 10 ms after another place's.
    const places = [[at('a', 0, 0.675), at('b', 0.675, 0.675)], [at('c', 0, 0.6750000000000002), at('d', 0.6750000000000002, 0.675)], [at('e', 0, 0.685), at('f', 0.685, 0.665)]];
    expect(stretches(places, 0, 1.35)).toEqual([
      { start: 0, seconds: 0.675, paths: ['a', 'c', 'e'], into: [0, 0, 0] },
      { start: 0.675, seconds: 0.675, paths: ['b', 'd', 'f'], into: [0, 0, 0] },
    ]);
  });
});

// KP-37: a clip whose start an earlier row's clip covers starts in the zip where the timeline shows it, partway in.
describe('a covered clip in Resolve / Premiere (KP-37)', () => {
  const covered = (files: string) => parseScript(`## 1 <!-- id: aaaaa -->\nDialogue:\nA drone rises.\n\nFiles:\n- assets/drone.mp4\n\nTimeline: clip runs\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nThe river.\n\nFiles:\n${files}\n`);
  const lengths = (row: Row) => ({ seconds: row.id === 'aaaaa' ? 2 : 6, take: false });
  const clips = (path: string) => (path.endsWith('drone.mp4') ? 5 : 20);
  const clipItem = (xml: string, name: string) => {
    const m = xml.match(new RegExp(`<clipitem[^>]*><name>${name}</name>.*?<start>(\\d+)</start><end>(\\d+)</end><in>(\\d+)</in><out>(\\d+)</out>`));
    return m ? m.slice(1).map(Number) : null;
  };
  const info = { 'drone.mp4': { width: 1920, height: 1080, seconds: 5 }, 'river.mp4': { width: 1920, height: 1080, seconds: 20 } };
  it('with no edit, its in point is how far it has played (3 s under the drone), its out as far on as it is long', () => {
    const s = covered('- assets/river.mp4');
    const p = plan(s, layout(s, lengths, clips), EDIT);
    expect(p.video[0].find((i) => i.name === 'river.mp4')).toMatchObject({ start: 5, seconds: 3, into: [3] });
    expect(clipItem(toXml(p, 'x', EDIT, info), 'river.mp4')).toEqual([150, 240, 90, 180]);
  });
  it('backwards, from the cut\'s end less what has played', () => {
    const s = covered('- assets/river.mp4 (edit: 0:00 to 0:10, reversed)');
    const p = plan(s, layout(s, lengths, clips), EDIT);
    expect(clipItem(toXml(p, 'x', EDIT, info), 'river.mp4')).toEqual([150, 240, 120, 210]); // plays 7 s down to 4 s
  });
  it('left out when it ended under the clip before, never an empty clip', () => {
    const s = covered('- assets/river.mp4 (edit: 0:00 to 0:02)');
    const p = plan(s, layout(s, lengths, clips), EDIT);
    expect(clipItem(toXml(p, 'x', EDIT, info), 'river.mp4')).toBeNull();
  });
});

// Seen in real Resolve (2026-12-17, Kiva's test zip): it fits each picture to the frame first and reads Scale and
// Center against that fitted picture, so a medium inset in the top left fills its box whatever the picture's size.
describe('a picture in a box, as Resolve sizes it', () => {
  const box = { x: 0.04, y: 0.04, w: 0.34, h: 0.34 }; // insetBox('top-left', 'medium')
  const sizes: [string, number, number, string, string][] = [
    ['4k.png', 3840, 2160, '34', '<horiz>-0.29</horiz><vert>-0.29</vert>'],
    ['hd.png', 1920, 1080, '34', '<horiz>-0.29</horiz><vert>-0.29</vert>'],
    ['720.png', 1280, 720, '34', '<horiz>-0.29</horiz><vert>-0.29</vert>'],
    ['portrait.png', 1080, 1920, '34', '<horiz>-0.9165</horiz><vert>-0.29</vert>'], // fitted 607.5 wide: 556.8 px from the middle
  ];
  const p = {
    total: 12, audio: [], markers: [], sections: [], captions: [], links: [], insets: [],
    video: [sizes.map(([name], i) => ({ name, start: i * 3, seconds: 3, box }))],
    media: new Map(sizes.map(([name]) => [name, { kind: 'copy' as const, path: `assets/${name}`, video: false }])),
  } as unknown as Parameters<typeof toXml>[0];
  const xml = toXml(p, 'x', EDIT, Object.fromEntries(sizes.map(([name, width, height]) => [name, { width, height }])));
  it.each(sizes)('%s (%i × %i) is scaled to %s% of its fitted size and centred in the box', (name, _w, _h, scale, center) => {
    const item = xml.split('<clipitem ').find((c) => c.includes(`<name>${name}</name>`))!;
    expect(item).toContain(`<parameterid>scale</parameterid><name>Scale</name><valuemin>0</valuemin><valuemax>1000</valuemax><value>${scale}</value>`);
    expect(item).toContain(center);
  });
});

describe('howToOpen', () => {
  it('gives the Resolve and Premiere steps for the zip, the captions only when there are some', () => {
    const text = howToOpen('Leaves', true);
    expect(text).toContain('File > Import > Timeline..., pick "Leaves.xml"');
    expect(text).toContain('File > Import > Subtitle..., pick "Leaves.srt", then drag it from the Media Pool onto the timeline.');
    expect(text).toContain('3. Subtitles: drag "Leaves.srt" into the Project panel'); // Premiere's step (EX-35)
    expect(text).toContain('\r\n');
    expect(howToOpen('Leaves', false)).not.toContain('.srt');
  });
});

// GS-3: a splat's camera move glides over its turn in the video, as in the preview: a hold after it holds the end
// view (the item is longer, its `slot` is not), and a held copy picks up where the move was.
describe('a splat with a camera move', () => {
  const s = parseScript('# S\n\n## 1 <!-- id: aaaaa -->\nDialogue:\nWords.\n\nFiles:\n- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0, moving to turn 90° tilt 0° away 4 at 0 0 0)\n\nTimeline: then hold 2 s\n\n'
    + '## 2 <!-- id: bbbbb -->\nDialogue:\nMore.\n\nFiles:\n- assets/balls.ply (edit: view turn 0° tilt 0° away 4 at 0 0 0)\n');
  const p = plan(s, layout(s, (row: Row) => lengths[row.id]), EDIT);
  it('keeps its turn as the move\'s time, and the hold after it holds the end view', () => {
    const [one, two] = p.video[0];
    expect(one.seconds).toBe(6); // 4 s read, 2 s held
    expect(one.edit?.slot).toBe(4);
    expect(one.edit?.end?.turn).toBe(90);
    expect(two.edit).toBeUndefined(); // a kept view alone has nothing to glide over
  });
});
