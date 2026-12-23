import { describe, expect, it, vi } from 'vitest';

// KP-97: a read that failed is tried again, a file with no preview is not made again. KP-98: a PowerPoint or web page, drawn in the locked box for up to 20 s, takes turns of its own, so it never holds
// up the other previews (lib/preview.ts).
let release: () => void = () => {};
const held = new Promise<null>((done) => (release = () => done(null)));
const boxed = vi.fn(() => held);
vi.mock('../../src/lib/boxpicture', () => ({ boxed }));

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

describe('the shared preview store', () => {
  it('KP-97: a read that failed is read again next time; makePreview answers null, never throws', async () => {
    const file = new File(['Shot list'], 'shots.txt', { lastModified: 3 });
    const slice = file.slice.bind(file);
    let fail = true;
    file.slice = (...a: Parameters<File['slice']>) => {
      if (fail) throw new DOMException('The drive went away', 'NotReadableError');
      return slice(...a);
    };
    expect(await makePreview(file, 'shots.txt', 'Leaf/shots.txt')).toBeNull();
    fail = false;
    await new Promise((r) => setTimeout(r));
    expect(await makePreview(file, 'shots.txt', 'Leaf/shots.txt')).toMatchObject({ kind: 'text', lines: ['Shot list'] });
  });

  it('a file with no preview is kept so, not made again on every view', async () => {
    boxed.mockClear();
    const deck = new File(['damaged'], 'bad.pptx', { lastModified: 4 });
    expect(await makePreview(deck, 'bad.pptx', 'Leaf/bad.pptx')).toBeNull();
    expect(await makePreview(deck, 'bad.pptx', 'Leaf/bad.pptx')).toBeNull();
    expect(boxed).toHaveBeenCalledTimes(1);
  });
});

describe('KP-97 for pictures', () => {
  it("a picture that can't be read now is read again next time, though its decoder only says it can't decode", async () => {
    const photo = new File(['not really read'], 'leaf.png', { lastModified: 5 });
    const slice = photo.slice.bind(photo);
    let gone = true;
    photo.slice = (...a: Parameters<File['slice']>) => {
      if (gone) return { arrayBuffer: () => Promise.reject(new DOMException('The drive went away', 'NotReadableError')) } as Blob;
      return slice(...a);
    };
    expect(await makePreview(photo, 'leaf.png', 'Leaf/leaf.png')).toBeNull();
    gone = false;
    await new Promise((r) => setTimeout(r));
    const asked = vi.spyOn(photo, 'slice');
    await makePreview(photo, 'leaf.png', 'Leaf/leaf.png');
    expect(asked).toHaveBeenCalled(); // made again, not the kept null
  });
});
