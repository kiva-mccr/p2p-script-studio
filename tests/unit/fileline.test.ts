import { describe, expect, it } from 'vitest';
import { FILE_OPTIONS, fileOption, linkSite, markTimelineOnly, namedLink, namedWords, readFileLine, readFileRef, setFileOption, shortLink, timelineOnly } from '../../src/lib/fileline';
import { readEdit, withEdit, editIn } from '../../src/lib/clipedit';

const FULL = 'assets/drone.mp4 (edit: 0:03 to 0:12, muted) [@okafor-leaf] (timeline)';

describe('a Files line', () => {
  it('reads the file and every option at once', () => {
    expect(readFileLine(FULL)).toEqual({ ref: { kind: 'path', label: 'drone.mp4', target: 'assets/drone.mp4' }, edit: '0:03 to 0:12, muted', credit: 'okafor-leaf', timeline: true });
    expect(readFileLine('assets/leaf.jpg')).toEqual({ ref: { kind: 'path', label: 'leaf.jpg', target: 'assets/leaf.jpg' }, edit: null, credit: null, timeline: false });
  });

  it('each option goes on in its place, whatever order they are set in, and comes off leaving the rest', () => {
    const values = { edit: '2×', credit: 'lima-2023', timeline: '' } as const;
    const keys = FILE_OPTIONS.map((o) => o.key);
    const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => o.map((i) => keys[i]));
    for (const order of orders) {
      const line = order.reduce((l, key) => setFileOption(l, key, values[key]), 'assets/a.mp4');
      expect(line, order.join(', ')).toBe('assets/a.mp4 (edit: 2×) [@lima-2023] (timeline)');
    }
    expect(setFileOption(FULL, 'credit', null)).toBe('assets/drone.mp4 (edit: 0:03 to 0:12, muted) (timeline)');
    expect(setFileOption(FULL, 'edit', null)).toBe('assets/drone.mp4 [@okafor-leaf] (timeline)');
    expect(setFileOption(FULL, 'timeline', null)).toBe('assets/drone.mp4 (edit: 0:03 to 0:12, muted) [@okafor-leaf]');
    expect(setFileOption(FULL, 'credit', 'new-key')).toBe('assets/drone.mp4 (edit: 0:03 to 0:12, muted) [@new-key] (timeline)');
  });

  it('the timeline mark counts only at the end, after any credit', () => {
    expect(timelineOnly('assets/a.png (timeline)')).toBe(true);
    expect(timelineOnly('assets/a.png (timeline) [@k]')).toBe(true);
    expect(timelineOnly('a note about the (timeline) of events')).toBe(false);
    expect(markTimelineOnly('assets/a.png [@k]')).toBe('assets/a.png [@k] (timeline)');
    expect(markTimelineOnly('assets/a.png (timeline)')).toBe('assets/a.png (timeline)');
  });

  it('an option from a newer copy is read past on a file or a link, kept by every write, and left alone in plain words', () => {
    const newer = 'assets/drone.mp4 (edit: 2×) (loop: 3 times) [@k] (timeline)';
    expect(readFileRef(newer)).toEqual({ kind: 'path', label: 'drone.mp4', target: 'assets/drone.mp4' });
    expect(readFileRef('photo.jpg (tint: warm) (fit: cover)').target).toBe('photo.jpg');
    expect(readFileRef('[The paper](https://example.com/p) (seen: 2026-12-01)')).toMatchObject({ kind: 'link', target: 'https://example.com/p' });
    expect(setFileOption(newer, 'credit', null)).toBe('assets/drone.mp4 (edit: 2×) (loop: 3 times) (timeline)');
    expect(withEdit(newer, null)).toBe('assets/drone.mp4 (loop: 3 times) [@k] (timeline)');
    expect(editIn([newer], 'assets/drone.mp4')).toMatchObject({ speed: 2 });
    expect(readFileRef('a photo of the lab (ask: Dana)')).toEqual({ kind: 'words', label: 'a photo of the lab (ask: Dana)', target: '' });
    expect(readFileRef('assets/leaf (1).png').target).toBe('assets/leaf (1).png'); // a file's own brackets are its name
  });

  it('the edit and the credit are read through the one list', () => {
    expect(fileOption(FULL, 'edit')).toBe('0:03 to 0:12, muted');
    expect(readEdit(FULL)).toMatchObject({ from: 3, to: 12, muted: true });
    expect(fileOption('assets/a.png[@tight]', 'credit')).toBe('tight');
    expect(readFileRef('assets/a.png[@tight]').target).toBe('assets/a.png');
  });
});

describe("a placeholder's words, edited", () => {
  it('change the words, keep the options, and an empty box changes nothing', () => {
    expect(namedWords('Drone shot of a forest (to find)', ' Drone  shot of a lake (to film) ')).toBe('Drone shot of a lake (to film)');
    expect(namedWords('Sketch of a leaf [@k] (timeline)', 'Sketch of a cell')).toBe('Sketch of a cell [@k] (timeline)');
    expect(namedWords('Drone shot (to find)', '   ')).toBe('Drone shot (to find)');
    expect(namedWords('assets/leaf.jpg', 'Leaf')).toBe('assets/leaf.jpg'); // only words
  });
});

describe('a named link (AP-23)', () => {
  it('is written [name](link), keeps its options, and goes back to the bare link with no name', () => {
    expect(namedLink('https://vimeo.com/812', 'Chloroplast animation')).toBe('[Chloroplast animation](https://vimeo.com/812)');
    expect(namedLink('[Old](https://vimeo.com/812) [@k] (timeline)', 'New')).toBe('[New](https://vimeo.com/812) [@k] (timeline)');
    expect(namedLink('[Old](https://vimeo.com/812) (timeline)', '  ')).toBe('https://vimeo.com/812 (timeline)');
    expect(namedLink('[Old](https://vimeo.com/812)', 'Old', 'https://vimeo.com/999')).toBe('[Old](https://vimeo.com/999)');
    expect(namedLink('[Old](https://vimeo.com/812)', 'Old', 'javascript:alert(1)')).toBe('[Old](https://vimeo.com/812)');
    expect(namedLink('assets/leaf.jpg', 'Leaf')).toBe('assets/leaf.jpg'); // only a link is named
  });

  it('a name with brackets still reads back as the same link and name', () => {
    const line = namedLink('https://example.com/a', 'Cells [part 2]');
    expect(readFileRef(line)).toEqual({ kind: 'link', label: 'Cells (part 2)', target: 'https://example.com/a' });
  });

  it('shows the site, and a link with no name site first', () => {
    expect(linkSite('https://www.vimeo.com/channels/1?t=4')).toBe('vimeo.com');
    expect(linkSite('https://nasa.gov/earth')).toBe('nasa.gov');
    expect(shortLink('https://www.nasa.gov/earth/leaf-data/')).toBe('nasa.gov/earth/leaf-data');
    expect(shortLink('http://example.com')).toBe('example.com');
  });
});
