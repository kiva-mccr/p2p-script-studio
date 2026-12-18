import { describe, expect, it } from 'vitest';
import { hitsIn, nameMatch, rowTexts } from '../../src/lib/searchall.svelte';

const script = `---
title: The Water Cycle
---

# Up

## 1 <!-- id: aa111 -->
Dialogue:
The sun warms the sea, and **water** rises as vapour. This is evaporation [@nasa].

On screen:
Heat shimmer over the ocean.

Files:
- assets/ocean-shimmer.mp4
- [Cloud chart](https://example.com/clouds.png)

# Down

## 2 <!-- id: bb222 -->
Dialogue:
Rivers carry the water back to the sea, ready for evaporation again.

On screen:
Drone shot of a river.

Files:
- still to find: a waterfall
`;
const rows = rowTexts(script);
const text = (h: { pieces: { text: string; mark: boolean }[] }) => h.pieces.map((p) => (p.mark ? `[${p.text}]` : p.text)).join('');

describe('search across every script (IM-2)', () => {
  it('reads each row as shown: numbered, under its section, marks and citations out, Files as their names', () => {
    expect(rows.map((r) => [r.id, r.n, r.section])).toEqual([['aa111', 1, 'Up'], ['bb222', 2, 'Down']]);
    expect(rows[0].dialogue).toBe('The sun warms the sea, and water rises as vapour. This is evaporation.');
    expect(rows[0].files).toBe('ocean-shimmer.mp4 · Cloud chart');
  });

  it('finds every row that says the word, marked, with the words for Find', () => {
    const hits = hitsIn(rows, 'evaporation');
    expect(hits.map((h) => [h.row.id, h.column, h.word])).toEqual([['aa111', 'dialogue', 'evaporation'], ['bb222', 'dialogue', 'evaporation']]);
    expect(text(hits[1])).toBe('Rivers carry the water back to the sea, ready for [evaporation] again.');
  });

  it('forgives one typo in a word of four letters or more, and gives Find the word as written', () => {
    expect(hitsIn(rows, 'evaportion').map((h) => h.word)).toEqual(['evaporation', 'evaporation']);
    expect(hitsIn(rows, 'evapration').length).toBe(2);
    expect(hitsIn(rows, 'sin')).toEqual([]); // a short word: only its letters swapped ("sae" finds sea)
    expect(hitsIn(rows, 'sae').map((h) => h.word)).toEqual(['sea', 'sea']);
  });

  it('needs every word, in any order, in one row; shows the column with most of them', () => {
    expect(hitsIn(rows, 'sea sun').map((h) => h.row.id)).toEqual(['aa111']);
    expect(hitsIn(rows, 'river drone').map((h) => [h.row.id, h.column])).toEqual([['bb222', 'onScreen']]);
    expect(hitsIn(rows, 'sun drone')).toEqual([]);
  });

  it('finds a file by its name and a link by its title, not by its address', () => {
    expect(hitsIn(rows, 'shimmer.mp4').map((h) => h.column)).toEqual(['files']);
    expect(hitsIn(rows, 'ocean-shimmer.mp4').map((h) => h.column)).toEqual(['files']);
    expect(hitsIn(rows, 'cloud chart').map((h) => h.column)).toEqual(['files']);
    expect(hitsIn(rows, 'example.com')).toEqual([]);
  });

  it('cuts a long text to start a little before the match', () => {
    const long = rowTexts(`## 1 <!-- id: cc333 -->\nDialogue:\n${'Words that go on and on. '.repeat(10)}Then the needle.\n`);
    const [hit] = hitsIn(long, 'needle');
    expect(hit.pieces[0].text).toBe('…');
    expect(text(hit).endsWith('Then the [needle].')).toBe(true);
    expect(text(hit).length).toBeLessThan(80);
  });

  it('matches a script\'s name, marked; null when it doesn\'t say every word', () => {
    expect(nameMatch('The Water Cycle', 'cycle')?.map((p) => (p.mark ? `[${p.text}]` : p.text)).join('')).toBe('The Water [Cycle]');
    expect(nameMatch('The Water Cycle', 'leaf')).toBeNull();
    expect(nameMatch('The Water Cycle', '  ')).toBeNull();
  });
});

describe('reading every script for the search (IM-2)', () => {
  it('a look asked for while one runs reads the newest scripts; stop ends the reading', async () => {
    const { vi } = await import('vitest');
    const read: string[] = [];
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    vi.doMock('../../src/lib/folder', () => ({
      scriptAt: async (_root: unknown, path: string[]) => {
        read.push(path[0]);
        if (path[0] === 'a') await gate;
        return { dir: {}, file: { size: 1, lastModified: 1, text: async () => `## 1 <!-- id: x${path[0]}111 -->\nDialogue:\nHello ${path[0]}.\n` } };
      },
    }));
    vi.resetModules();
    const { ScriptWords } = await import('../../src/lib/searchall.svelte');
    const words = new ScriptWords({} as FileSystemDirectoryHandle);
    const first = words.look([['a']]);
    const second = words.look([['b'], ['c']]); // the shelf opened while For me was being read
    release();
    await Promise.all([first, second]);
    expect(Object.keys(words.rows).sort()).toEqual(['a', 'b', 'c']);
    expect(words.left).toBe(0);

    read.length = 0;
    words.stop();
    const late = new ScriptWords({} as FileSystemDirectoryHandle);
    const going = late.look([['d'], ['e'], ['f'], ['g'], ['h'], ['i']]);
    late.stop(); // left the list at once: nothing more is started
    await going;
    expect(read.length).toBeLessThanOrEqual(4);
    vi.doUnmock('../../src/lib/folder');
  });
});
