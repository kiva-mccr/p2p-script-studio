import { describe, expect, it, vi } from 'vitest';

// The storyboard's pictures (lib/storystills.ts): a frame that is the file's preview itself is asked for again on each
// use (KP-96), and a frame with no picture is not kept (KP-97).
// What the shared preview store gives for the file now (a store hit gives the same each time).
let now: { kind: 'image'; url: string } | null = null;
const makePreview = vi.fn(async () => now);
vi.mock('../../src/lib/preview', () => ({ makePreview }));
vi.mock('../../src/lib/folder', () => ({ assetFile: async () => new File(['x'], 'leaf.png', { lastModified: 7 }) }));

const { storyStill } = await import('../../src/lib/storystills');
const dir = { name: 'Leaf' } as FileSystemDirectoryHandle;
const pic = (path: string) => ({ path, video: false, at: 0, edit: null });

describe('storyStill', () => {
  it("KP-96: a plain picture's frame asks its preview again, so a preview let go since is made anew", async () => {
    now = { kind: 'image', url: 'blob:first' };
    expect(await storyStill(dir, pic('assets/leaf.png'))).toBe('blob:first');
    // The shared preview was let go (its URL freed); the store makes a new one.
    now = { kind: 'image', url: 'blob:new' };
    expect(await storyStill(dir, pic('assets/leaf.png'))).toBe('blob:new');
  });

  it('KP-97: a frame with no picture is not kept: the next ask tries again', async () => {
    now = null;
    expect(await storyStill(dir, pic('assets/gone.png'))).toBeNull();
    await new Promise((r) => setTimeout(r));
    now = { kind: 'image', url: 'blob:back' };
    expect(await storyStill(dir, pic('assets/gone.png'))).toBe('blob:back');
  });
});
