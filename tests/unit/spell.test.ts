import { describe, expect, it } from 'vitest';
import { blank, blankMarkdown, inBoth } from '../../src/lib/spell';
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

  it('in a Markdown box also blanks page links, code, a file line and front matter', () => {
    const text = '---\ntags: qq\n---\nSee [[Stlye gide]] and `qwzzk`.\n```\nzzqx\n```\n![leaf](leaf-qq.jpg)\nreal wrods';
    const out = blankMarkdown(text);
    expect(out).toHaveLength(text.length);
    expect(out).not.toMatch(/tags|Stlye|qwzzk|zzqx|leaf-qq/);
    expect(out.indexOf('See')).toBe(text.indexOf('See'));
    expect(out.indexOf('real wrods')).toBe(text.indexOf('real wrods'));
  });

  it('counts a word as misspelled only when both Englishes do, British fixes first (SP-3)', () => {
    const miss = (start: number, word: string, ...fixes: string[]) => ({ start, end: start + word.length, word, fixes });
    const british = [miss(0, 'color', 'colour'), miss(10, 'flavr', 'flair', 'fair')];
    const american = [miss(10, 'flavr', 'flair', 'flavor', 'far'), miss(20, 'centre', 'center')];
    expect(inBoth(british, american)).toEqual([miss(10, 'flavr', 'flair', 'fair', 'flavor')]);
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
