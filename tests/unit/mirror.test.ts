import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { bring, skipped } from '../../src/lib/mirror';

// The scripts kept on this computer (LF-2a, lib/mirror.ts), against folders in memory.
type Dir = FileSystemDirectoryHandle;
const none = { v: 1 as const, when: '', files: {}, big: {} };

async function put(root: Dir, path: string, text: string) {
  let dir = root;
  const parts = path.split('/');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
  const w = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
  await w.write(text);
  await w.close();
}

async function tree(dir: Dir, at = ''): Promise<Record<string, string>> {
  const found: Record<string, string> = {};
  for await (const entry of dir.values()) {
    if (entry.kind === 'directory') Object.assign(found, await tree(entry as Dir, `${at}${entry.name}/`));
    else found[at + entry.name] = await (await (entry as FileSystemFileHandle).getFile()).text();
  }
  return found;
}

async function folders(files: Record<string, string>) {
  const from = await memFolder(`team-${Math.random()}`);
  const to = await memFolder(`here-${Math.random()}`);
  for (const [path, text] of Object.entries(files)) await put(from, path, text);
  return { from, to };
}

const BIG = 'x'.repeat(70_000);

describe('scripts kept on this computer (LF-2a)', () => {
  it('leaves out who is here, the summaries and files being written, in branches too', () => {
    expect(skipped(['.studio', 'editing'])).toBe(true);
    expect(skipped(['.studio', 'summary'])).toBe(true);
    expect(skipped(['.studio', 'branches', 'ab12', 'editing'])).toBe(true);
    expect(skipped(['assets', 'a.png.crswap'])).toBe(true);
    expect(skipped(['.studio', 'branches', 'ab12', 'script.md'])).toBe(false);
    expect(skipped(['.studio', 'comments', 'a.json'])).toBe(false);
    expect(skipped(['editing'])).toBe(false); // a person's own folder of that name
  });

  it('keeps the text, records and small files as they are, and only notes the big ones', async () => {
    const files = {
      'script.md': `# ${BIG}`, 'plan.md': 'Plan', 'assets/a.svg': '<svg/>', 'assets/clip.mp4': BIG,
      '.studio/comments/1.json': '{"v":1}', '.studio/versions/1.json': `{"text":"${BIG}"}`, '.studio/files/c1/leaf.jpg': BIG,
      '.studio/editing/sam.json': '{}', '.studio/branches/ab12/script.md': 'Branch',
    };
    const { from, to } = await folders(files);
    const kept = await bring(from, to, none, true);
    const { 'assets/clip.mp4': _clip, '.studio/files/c1/leaf.jpg': _leaf, '.studio/editing/sam.json': _who, ...small } = files;
    expect(await tree(to)).toEqual(small);
    expect(Object.keys(kept.files).sort()).toEqual(Object.keys(small).sort());
    expect(Object.keys(kept.big).sort()).toEqual(['.studio/files/c1/leaf.jpg', 'assets/clip.mp4']);
    expect(kept.when).not.toBe('');
  });

  it('brings what changed and came since, and lets go of what was removed there, never of a file only here', async () => {
    const { from, to } = await folders({ 'script.md': 'One', 'assets/a.svg': 'a', '.studio/changes/1.json': '{}', '.studio/changes/2.json': '{}' });
    const first = await bring(from, to, none, true);
    await put(to, '.studio/changes/mine.json', '{"mine":1}');
    await put(from, 'script.md', 'One and two');
    await put(from, '.studio/changes/3.json', '{}');
    await (await (await from.getDirectoryHandle('.studio')).getDirectoryHandle('changes')).removeEntry('1.json');
    // A short look lists only .studio/: what is kept of assets/ stays.
    const second = await bring(from, to, first, false);
    expect(await tree(to)).toEqual({
      'script.md': 'One and two', 'assets/a.svg': 'a', '.studio/changes/2.json': '{}', '.studio/changes/3.json': '{}', '.studio/changes/mine.json': '{"mine":1}',
    });
    expect(second.when).toBe(first.when); // assets/ wasn't looked at
    expect(second.files['assets/a.svg']).toBe(first.files['assets/a.svg']);
    await (await from.getDirectoryHandle('assets')).removeEntry('a.svg');
    await bring(from, to, second, true);
    expect(Object.keys(await tree(to))).not.toContain('assets/a.svg');
  });

  it('takes a half-written record only once it is whole', async () => {
    const { from, to } = await folders({ 'script.md': 'One', '.studio/comments/1.json': '{"v":1,', '.studio/comments/2.json': '' });
    const first = await bring(from, to, none, true);
    expect(Object.keys(await tree(to))).toEqual(['script.md']);
    expect(first.when).toBe(''); // still on its way: not up to date
    await put(from, '.studio/comments/1.json', '{"v":1}');
    await bring(from, to, first, false);
    expect((await tree(to))['.studio/comments/1.json']).toBe('{"v":1}');
  });

  it('removes nothing when the drive goes while it is looked at', async () => {
    const { from, to } = await folders({ 'script.md': 'One', '.studio/comments/1.json': '{"v":1}' });
    const kept = await bring(from, to, none, true);
    const gone = { values: () => { throw new DOMException('gone', 'NotFoundError'); } } as unknown as Dir;
    await expect(bring(gone, to, kept, true)).rejects.toThrow();
    expect(Object.keys(await tree(to)).sort()).toEqual(['.studio/comments/1.json', 'script.md']);
  });

  it('writes down what it is about to copy, so a copy cut short is not taken for an edit made here', async () => {
    const { from, to } = await folders({ 'script.md': 'One', '.studio/changes/1.json': '{}' });
    let noted = none as Parameters<typeof bring>[2];
    await bring(from, to, none, true, async (kept) => void (noted = kept));
    expect(noted.files).toEqual({ 'script.md': '', '.studio/changes/1.json': '' });
    // The tab closed there: the change is tidied away on the drive, and its copy goes with it.
    await (await (await from.getDirectoryHandle('.studio')).getDirectoryHandle('changes')).removeEntry('1.json');
    await bring(from, to, noted, true);
    expect(await tree(to)).toEqual({ 'script.md': 'One' });
  });

  it('says it is behind when a file could not be read', async () => {
    const { from, to } = await folders({ 'script.md': 'One' });
    const kept = { ...(await bring(from, to, none, true)), when: 'before' };
    const text = { name: 'script.md', kind: 'file', getFile: () => Promise.reject(new DOMException('gone', 'NotFoundError')) };
    const half = { values: async function* () { yield text; } } as unknown as Dir;
    expect(await bring(half, to, kept, true)).toEqual(kept);
    expect(await tree(to)).toEqual({ 'script.md': 'One' });
  });
});
