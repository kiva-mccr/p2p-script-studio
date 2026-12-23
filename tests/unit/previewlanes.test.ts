import { describe, expect, it, vi } from 'vitest';

// KP-98: a PowerPoint or web page, drawn in the locked box for up to 20 s, takes turns of its own, so it never holds
// up the other previews (lib/preview.ts).
let release: () => void = () => {};
const held = new Promise<null>((done) => (release = () => done(null)));
vi.mock('../../src/lib/boxpicture', () => ({ boxed: vi.fn(() => held) }));

const { makePreview } = await import('../../src/lib/preview');

describe('preview turns', () => {
  it('two slow box pictures leave the pictures\' turns free', async () => {
    const decks = [makePreview(new File(['a'], 'a.pptx')), makePreview(new File(['b'], 'b.html')), makePreview(new File(['c'], 'c.pptx'))];
    const note = makePreview(new File(['Shot list\nLeaf'], 'notes.txt'));
    const first = await Promise.race([note, new Promise((done) => setTimeout(() => done('stalled'), 500))]);
    expect(first).toMatchObject({ kind: 'text', lines: ['Shot list', 'Leaf'] });
    release();
    expect(await Promise.all(decks)).toEqual([null, null, null]);
  });
});
