import { describe, expect, it } from 'vitest';
import { blank, missAt } from '../../src/lib/spell';
import { addWord, readWords } from '../../src/lib/words';
import { memFolder } from '../../src/lib/memfolder';

describe('the spell check (SP-1)', () => {
  it('blanks what is not words, letter for letter, so every word keeps its place', () => {
    const text = 'Rate $\\mathrm{xq}$ [@how-leaves] see [here](https://e.com/a) <u>leaf</u> at https://x.org/q\nnext';
    const out = blank(text);
    expect(out).toHaveLength(text.length);
    expect(out.indexOf('Rate')).toBe(0);
    expect(out).not.toMatch(/mathrm|\$|how-leaves|e\.com|<u>|x\.org/);
    expect(out.indexOf('here')).toBe(text.indexOf('here')); // a link's words are still checked
    expect(out.indexOf('leaf')).toBe(text.indexOf('leaf'));
    expect(out.split('\n')).toHaveLength(2); // lines stay lines
  });

  it('finds the misspelled word the caret is in or touches', () => {
    const misses = [{ start: 4, end: 9, word: 'sunle', fixes: [] }];
    expect(missAt(misses, 4)?.word).toBe('sunle');
    expect(missAt(misses, 9)?.word).toBe('sunle');
    expect(missAt(misses, 10)).toBeNull();
  });

  it("keeps the script's own words in .studio/words/, once each", async () => {
    const root = await memFolder(`words-${Math.random()}`);
    const dir = await root.getDirectoryHandle('Episode 03', { create: true });
    expect(await readWords(dir)).toEqual([]);
    await addWord(dir, ' Zorbleton ', 'Sam', new Date('2026-12-14T10:00:00Z'));
    await addWord(dir, 'grana', 'Ana', new Date('2026-12-14T10:01:00Z'));
    await addWord(dir, 'Zorbleton', 'Ana', new Date('2026-12-14T10:02:00Z'));
    expect(await readWords(dir)).toEqual(['Zorbleton', 'grana']);
  });
});
