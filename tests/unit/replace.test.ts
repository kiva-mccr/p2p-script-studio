import { describe, expect, it } from 'vitest';
import { replacedText, rowsText, swapInRow, usedElsewhere } from '../../src/lib/replace.svelte';
import { blankRow, type Row } from '../../src/lib/script';

const row = (id: string, files: string[], timeline = ''): Row => ({ ...blankRow(id), files, timeline });

describe('replace (AS-33)', () => {
  it('finds the other rows naming the file, numbered from 1', () => {
    const rows = [row('a', ['assets/x.png']), row('b', ['assets/y.png']), row('c', ['assets/x.png (edit: turned left)'])];
    expect(usedElsewhere(rows, rows[0], 'assets/x.png').map((o) => o.n)).toEqual([3]);
  });
  it('swaps only line i, keeping its edit and credit, and the Timeline parts naming the file', () => {
    const r = row('a', ['assets/x.png (edit: crop 0% 0% 50% 50%)', 'assets/y.png'], 'collage, without assets/x.png');
    const out = swapInRow(r, 0, 'assets/x.png', 'assets/x 2.png')!;
    expect(out.files).toEqual(['assets/x 2.png (edit: crop 0% 0% 50% 50%)', 'assets/y.png']);
    expect(out.timeline).toContain('assets/x 2.png');
    expect(r.files[0]).toBe('assets/x.png (edit: crop 0% 0% 50% 50%)'); // the row itself is left to the caller
  });
  it('leaves the other line and the Timeline alone when the row has the file twice', () => {
    const r = row('a', ['assets/x.png', 'assets/x.png (edit: turned left)'], 'collage, without assets/x.png');
    const out = swapInRow(r, 1, 'assets/x.png', 'assets/z.png')!;
    expect(out.files).toEqual(['assets/x.png', 'assets/z.png (edit: turned left)']);
    expect(out.timeline).toBe(r.timeline);
  });
  it('refuses a file the row has already, and a line that no longer names the old one', () => {
    const r = row('a', ['assets/x.png', 'assets/y.png']);
    expect(swapInRow(r, 0, 'assets/x.png', 'assets/y.png')).toBeNull();
    expect(swapInRow(r, 1, 'assets/x.png', 'assets/z.png')).toBeNull();
  });
  it('words the note', () => {
    expect(replacedText('assets/a.jpg', 'assets/a 2.jpg', ['Turn', 'Crop'])).toBe('Replaced a.jpg with a 2.jpg. Turn and crop kept.');
    expect(replacedText('assets/a.jpg', 'assets/b.jpg', [])).toBe('Replaced a.jpg with b.jpg.');
    expect(rowsText([4])).toBe('row 4');
    expect(rowsText([2, 5, 8])).toBe('rows 2, 5 and 8');
  });
});
