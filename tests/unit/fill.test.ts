import { describe, expect, it } from 'vitest';
import { assetKey } from '../../src/lib/assets';
import { fillNote, foundName, noteName, pathOf, unfill } from '../../src/lib/fill';
import { noteWords } from '../../src/lib/finders';
import { parseScript, readFileRef, type Row } from '../../src/lib/script';

// AS-18: quick-add from the Assets tab.
const rows = (s: ReturnType<typeof parseScript>) => s.blocks.filter((b): b is Row => b.type === 'row').map((r) => r.files);
const key = (line: string) => assetKey(readFileRef(line));

describe('noteName', () => {
  it("names the file after the note's words, with the file's extension", () => {
    expect(noteName('Drone shot of a river (to find: Ana, Sam)', 'DJI_0042.MP4')).toBe('Drone shot of a river.mp4');
    expect(noteName('Park b-roll (to film)', 'clip.mov')).toBe('Park b-roll.mov');
    expect(noteName('Map: coast/harbour?', 'x.png')).toBe('Map coast harbour.png');
  });
  it("keeps the file's own name when no words are left", () => {
    expect(noteName('(to find)', 'IMG_1.jpg')).toBe('IMG_1.jpg');
  });
  it('noteWords is the note alone', () => {
    expect(noteWords('Drone shot (to find: Ana) (timeline)')).toBe('Drone shot');
  });
});

describe('fillNote and unfill', () => {
  const text = '# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- assets/a.jpg\n- Drone shot (to find: Ana)\n- assets/b.jpg\n\n## 2 <!-- id: a2 -->\nFiles:\n- drone shot (to find: Sam) (timeline)\n\n## 3 <!-- id: a3 -->\nFiles:\n- Other shot (to find)\n';
  it('puts the lines where the note was, in every row that has it, passing on (timeline)', () => {
    const script = parseScript(text);
    const filled = fillNote(script, key('Drone shot (to find)'), ['assets/Drone shot.mp4', 'assets/b.jpg']);
    expect(rows(script)).toEqual([['assets/a.jpg', 'assets/Drone shot.mp4', 'assets/b.jpg'], ['assets/Drone shot.mp4 (timeline)', 'assets/b.jpg (timeline)'], ['Other shot (to find)']]);
    expect(filled.map((f) => f.id)).toEqual(['a1', 'a2']);
    unfill(script, filled);
    expect(rows(script)).toEqual(parseScript(text).blocks.filter((b): b is Row => b.type === 'row').map((r) => r.files));
  });
  it('Undo keeps what others changed since and leaves a deleted row', () => {
    const script = parseScript(text);
    const filled = fillNote(script, key('Drone shot (to find)'), ['https://example.org/river']);
    const one = script.blocks.find((b) => b.type === 'row' && b.id === 'a1') as Row;
    one.files = ['assets/new.jpg', ...one.files];
    script.blocks = script.blocks.filter((b) => !(b.type === 'row' && b.id === 'a2'));
    unfill(script, filled);
    expect(rows(script)).toEqual([['assets/new.jpg', 'assets/a.jpg', 'Drone shot (to find: Ana)', 'assets/b.jpg'], ['Other shot (to find)']]);
  });
  it('one file handed back twice (AS-4: a duplicate of a file already there) goes in once', () => {
    const script = parseScript('# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- Map (to find)\n');
    fillNote(script, key('Map (to find)'), ['assets/Map.png', 'assets/Map.png']);
    expect(rows(script)).toEqual([['assets/Map.png']]);
  });
  it('a second copy of the note in one row goes', () => {
    const script = parseScript('# A\n\n## 1 <!-- id: a1 -->\nFiles:\n- Map (to find)\n- assets/x.png\n- map (to find)\n');
    fillNote(script, key('Map (to find)'), ['assets/Map.png']);
    expect(rows(script)).toEqual([['assets/Map.png', 'assets/x.png']]);
  });
});

describe('foundName', () => {
  it('pathOf is the file a line names, without its options', () => {
    expect(pathOf('assets/a.mp4 (timeline) ')).toBe('assets/a.mp4');
  });
  it('keeps the missing name for the same kind of file, else its stem with the new extension', () => {
    expect(foundName('lighthouse.jpg', 'IMG_1.JPG')).toBe('lighthouse.jpg');
    expect(foundName('lighthouse.jpg', 'IMG_1.png')).toBe('lighthouse.png');
    expect(foundName('notes', 'a.txt')).toBe('notes.txt');
  });
});
