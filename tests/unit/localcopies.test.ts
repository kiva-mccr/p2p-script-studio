import { describe, expect, it } from 'vitest';
import { copyName, worthCopy } from '../../src/lib/localcopies.svelte';

describe('copies on this computer (LF-1c)', () => {
  it("names a copy by the file's date and size, keeping its ending", () => {
    expect(copyName({ name: 'leaf.closeup.JPG', size: 2400000, lastModified: 1765250000000 })).toBe('1765250000000-2400000.JPG');
    expect(copyName({ name: 'README', size: 5, lastModified: 7 })).toBe('7-5');
  });

  it('copies big files inside a script, never the small ones or .studio records', () => {
    const big = 5_000_000;
    expect(worthCopy(['Episode 03', 'assets', 'leaf.jpg'], big)).toBe(true);
    expect(worthCopy(['Episode 03', 'voice', 'k3f9a.webm'], big)).toBe(true);
    expect(worthCopy(['Season 1', 'Episode 03', 'assets', 'clip.mp4'], big)).toBe(true);
    expect(worthCopy(['Episode 03', 'script.md'], 9000)).toBe(false);
    expect(worthCopy(['loose.mp4'], big)).toBe(false);
    expect(worthCopy(['Episode 03', '.studio', 'chapters', 'a.json.gz'], big)).toBe(false);
    expect(worthCopy(['.studio', 'people', 'a.json'], big)).toBe(false);
    // A file on a comment is a person's file, not a record.
    expect(worthCopy(['Episode 03', '.studio', 'files', 'c4d5e6f7', 'leaf.jpg'], big)).toBe(true);
  });
});
