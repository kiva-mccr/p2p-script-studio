import { describe, expect, it } from 'vitest';
import { replaceIn, replacedText, rowsText, usedElsewhere } from '../../src/lib/replace.svelte';
import { blankRow, type Row } from '../../src/lib/script';

const row = (id: string, files: string[], timeline = ''): Row => ({ ...blankRow(id), files, timeline });

describe('replace (AS-33)', () => {
  it('finds the other rows naming the file, numbered from 1', () => {
    const rows = [row('a', ['assets/x.png']), row('b', ['assets/y.png']), row('c', ['assets/x.png (edit: turned left)'])];
    expect(usedElsewhere(rows, rows[0], 'assets/x.png').map((o) => o.n)).toEqual([3]);
  });
  it('swaps only the path, keeping the edit and credit, and gives back what was there', () => {
    const r = row('a', ['assets/x.png (edit: crop 0% 0% 50% 50%)'], 'collage, without assets/x.png');
    const before = replaceIn([r], 'assets/x.png', 'assets/x 2.png');
    expect(r.files).toEqual(['assets/x 2.png (edit: crop 0% 0% 50% 50%)']);
    expect(r.timeline).toContain('assets/x 2.png');
    expect(before[0].files).toEqual(['assets/x.png (edit: crop 0% 0% 50% 50%)']);
  });
  it('words the note', () => {
    expect(replacedText('assets/a.jpg', 'assets/a 2.jpg', ['Turn', 'Crop'])).toBe('Replaced a.jpg with a 2.jpg. Turn and crop kept.');
    expect(replacedText('assets/a.jpg', 'assets/b.jpg', [])).toBe('Replaced a.jpg with b.jpg.');
    expect(rowsText([4])).toBe('row 4');
    expect(rowsText([2, 5, 8])).toBe('rows 2, 5 and 8');
  });
});
