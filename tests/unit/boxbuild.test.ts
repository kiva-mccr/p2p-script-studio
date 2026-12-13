import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOX_MARK, withBox } from '../../src/lib/boxbuild';

// PL-1c (lib/boxbuild.md): the locked box can load no file, so the box's half of the plugin messages (Penpal,
// src/box/studio.ts) is put inside sandbox.html when the site is built.
describe('the box’s script', () => {
  it('goes inside sandbox.html in place of its mark, as one piece that can’t end the script tag', async () => {
    const page = readFileSync('public/sandbox.html', 'utf8');
    expect(page.split(BOX_MARK)).toHaveLength(2);
    const built = await withBox(page, process.cwd());
    expect(built).not.toContain(BOX_MARK);
    expect(built).toContain('studioBox');
    expect(built).toContain('penpal'); // Penpal's own namespace: the library is in the page, not loaded
    expect(built.match(/<\/script/gi)).toHaveLength(1);
    expect(built).not.toMatch(/\s(src|href)=/);
    expect(built).toContain('studioSnap'); // WK-1: the box draws its own picture (modern-screenshot), built in the same way
    expect(built.length - page.length).toBeLessThan(40_000); // Penpal was 9 KB; modern-screenshot's part brought it to 31 KB (WK-1)
  }, 30_000);
  it('a page with no mark is refused, not built without it', async () => {
    await expect(withBox('<script></script>', process.cwd())).rejects.toThrow(/mark/);
  });
});
