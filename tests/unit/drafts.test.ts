import { describe, expect, it } from 'vitest';
import { leave, newDraft, opening, wrote } from '../../src/lib/drafts';

const words = { row: 'r1', field: 'dialogue' as const, quote: 'tiny factory' };
const other = { row: 'r2', field: 'on_screen' as const, quote: 'sunlit leaf' };

describe('drafts (RV-32)', () => {
  it('counts anything written, and a suggestion only once the words change', () => {
    const d = newDraft(words);
    expect(wrote(d)).toBe(false);
    expect(wrote({ ...d, text: '  ' })).toBe(false);
    expect(wrote({ ...d, text: 'Nice' })).toBe(true);
    expect(wrote({ ...d, suggesting: true, text: 'tiny factory' })).toBe(false);
    expect(wrote({ ...d, suggesting: true, text: 'small factory' })).toBe(true);
    expect(wrote({ ...d, suggesting: true, text: 'tiny factory', said: 'Hm' })).toBe(true);
    expect(wrote({ ...d, changed: 'tiny factory' })).toBe(false);
    expect(wrote({ ...d, why: 'Clearer' })).toBe(true);
    expect(wrote({ ...d, files: [new File(['x'], 'a.txt')] })).toBe(true);
  });

  it('moves a blank open box to the new words, and opens a fresh one beside a started one', () => {
    let { list, open } = opening([], '', words);
    expect(list).toHaveLength(1);
    ({ list, open } = opening(list, open, other));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ ...other, id: open });
    list[0].text = 'Started';
    const first = open;
    ({ list, open } = opening(list, open, words));
    expect(list).toHaveLength(2);
    expect(open).not.toBe(first);
    expect(list.find((d) => d.id === first)?.text).toBe('Started');
  });

  it('leaving drops only a blank open box', () => {
    const a = { ...newDraft(words), text: 'Kept' }, b = newDraft(other);
    expect(leave([a, b], b.id)).toEqual([a]);
    expect(leave([a, b], a.id)).toEqual([a, b]);
  });
});
