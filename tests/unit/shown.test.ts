// The row as shown (CR-2, lib/shown.md): what comes out, that it is kept with the row, and that output code goes
// through it rather than cleaning row text or reading Files lines itself.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { editOf, filesNotIn, marked, plain, shown, shownFiles } from '../../src/lib/shown';

const row = (dialogue: string, onScreen = '', files: string[] = []) => ({ dialogue, onScreen, files });

describe('shown', () => {
  it('takes citations out of every text, and marks out of the plain one', () => {
    const s = shown(row('Light **makes** sugar [@smith2020].', 'A *leaf* [@wiki/Leaf]'));
    expect(s.said).toBe('Light makes sugar.');
    expect(s.saidMarked).toBe('Light **makes** sugar.');
    expect(s.seen).toBe('A leaf');
    expect(s.seenMarked).toBe('A *leaf*');
    expect(plain('[a link](https://x.org) <u>u</u> ~~s~~')).toBe('a link u s');
    expect(marked('x [@k] y')).toBe('x y');
  });

  it('reads each Files line once: what it points at, the edit, the credit, timeline only', () => {
    const s = shown(row('', '', ['assets/leaf.mp4 (edit: 0:01 to 0:03) (timeline)', 'a sketch to find']));
    expect(s.files[0].ref).toMatchObject({ kind: 'path', target: 'assets/leaf.mp4' });
    expect(s.files[0].edit).not.toBeNull();
    expect(s.files[0].timeline).toBe(true);
    expect(s.files[1].ref.kind).toBe('words');
    expect(s.files[1].edit).toBeNull();
    expect(editOf(row('', '', ['assets/leaf.mp4 (edit: 0:01 to 0:03)']), 'assets/leaf.mp4')?.from).toBe(1);
    expect(editOf(row('', '', []), 'assets/leaf.mp4')).toBeNull();
  });

  it('is kept with the row until one of its columns changes', () => {
    const r = row('One.', '', ['a.png']);
    const first = shown(r);
    expect(shown(r)).toBe(first);
    r.files.push('b.png'); // Files is changed in place too
    const second = shown(r);
    expect(second).not.toBe(first);
    expect(second.files).toHaveLength(2);
    r.dialogue = 'Two.';
    expect(shown(r).said).toBe('Two.');
  });
});

// Code that shows, reads aloud, counts, times or exports a row goes through lib/shown.ts. Cleaning row text or reading
// a Files line elsewhere is where "works in Write, wrong in the export" bugs came from.
describe('the one door', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? files(path) : /\.(ts|svelte)$/.test(name) ? [path.replaceAll('\\', '/')] : [];
    });
  const src = files('src');
  const uses = (pattern: RegExp) => src.filter((f) => pattern.test(readFileSync(f, 'utf8'))).sort();

  it('only lib/shown.ts cleans row text (TextField takes marks off a selection while typing)', () => {
    expect(uses(/\b(clearMarks|uncite)\(/)).toEqual(['src/lib/cite.ts', 'src/lib/format.ts', 'src/lib/shown.ts', 'src/screens/TextField.svelte']);
  });

  // Files lines are read in lib/fileline.ts, lib/clipedit.ts and lib/shown.ts. The others below change Files lines
  // (collage order, Assets' finders, FilesCell, edited copies, a rename, quick-add's fill, Replace) or search their raw text (Find); a new file here fails.
  it('reads Files lines only through lib/shown.ts, apart from the editors listed', () => {
    // A call, or the function handed on (`files.map(readFileRef)`).
    expect(uses(/(?<![.\w])(readFileRef|readFileLine|timelineOnly|editIn)(?=[()])/)).toEqual([
      'src/lib/clipedit.ts',
      'src/lib/collage.ts',
      'src/lib/copyedit.ts',
      'src/lib/fileline.ts',
      'src/lib/fill.ts',
      'src/lib/find.ts',
      'src/lib/finders.ts',
      'src/lib/naming.ts',
      'src/lib/replace.svelte.ts',
      'src/lib/shown.ts',
      'src/screens/AssetNeeds.svelte',
      'src/screens/FilesCell.svelte',
    ]);
  });
});

describe('filesNotIn (History previews only files put in or taken out)', () => {
  it('gives the files one list has and the other has not, by path, never links or words', () => {
    const before = shownFiles(['assets/leaf.jpg', 'assets/scan.tif', 'https://example.com/a.png', 'a real leaf']);
    const after = shownFiles(['assets/leaf.jpg [@okafor-leaf]', 'assets/zoom.svg (timeline)', 'https://example.com/b.png', 'another note']);
    expect(filesNotIn(after, before).map((f) => f.line)).toEqual(['assets/zoom.svg (timeline)']);
    expect(filesNotIn(before, after).map((f) => f.line)).toEqual(['assets/scan.tif']);
    expect(filesNotIn([], before)).toEqual([]);
  });
});
