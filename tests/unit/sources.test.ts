import { beforeEach, describe, expect, it } from 'vitest';
import { cites, loadCites, saveSource } from '../../src/lib/sources.svelte';
import type { Source } from '../../src/lib/cite';

// KP-16: saving a source writes wiki/sources/<key>.md (and its picture beside it); nothing saved before may be lost.
// A folder in memory, files as Blobs.
type Tree = Map<string, Tree | Blob>;
function folder(tree: Tree, name: string): FileSystemDirectoryHandle {
  return {
    name,
    kind: 'directory',
    async *keys() {
      yield* [...tree.keys()];
    },
    async *values() {
      for (const [child, sub] of tree) yield sub instanceof Map ? folder(sub, child) : { kind: 'file', name: child, getFile: async () => sub };
    },
    async *entries() {
      for (const [child, sub] of tree) yield [child, sub instanceof Map ? folder(sub, child) : { kind: 'file', name: child, getFile: async () => sub }];
    },
    async getDirectoryHandle(child: string, { create = false } = {}) {
      let sub = tree.get(child);
      if (!sub && create) tree.set(child, (sub = new Map()));
      if (!(sub instanceof Map)) throw new DOMException('Gone', 'NotFoundError');
      return folder(sub, child);
    },
    async getFileHandle(child: string, { create = false } = {}) {
      if (!tree.has(child) && create) tree.set(child, new Blob([]));
      if (!(tree.get(child) instanceof Blob)) throw new DOMException('Gone', 'NotFoundError');
      return {
        kind: 'file',
        name: child,
        getFile: async () => tree.get(child) as Blob,
        createWritable: async () => {
          const parts: BlobPart[] = [];
          return { write: async (part: BlobPart) => void parts.push(part), close: async () => void tree.set(child, new Blob(parts)), abort: async () => {} };
        },
      };
    },
    async removeEntry(child: string) {
      if (!tree.delete(child)) throw new DOMException('Gone', 'NotFoundError');
    },
  } as unknown as FileSystemDirectoryHandle;
}

const blank: Source = { key: '', title: '', author: '', publisher: '', link: '', date: '', excerpt: '', picture: '', note: '', body: '' };
const sourcesOf = (root: Tree) => ((root.get('wiki') as Tree).get('sources') as Tree);
const text = (root: Tree, name: string) => (sourcesOf(root).get(name) as Blob).text();
let root: Tree;
beforeEach(async () => {
  root = new Map();
  await loadCites(folder(root, 'Video Scripts'));
});

describe('saveSource (KP-16)', () => {
  it('a source saved again without a new picture keeps its picture file and still names it', async () => {
    const dir = folder(root, 'Video Scripts');
    const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'shot.png', { type: 'image/png' });
    const first = await saveSource(dir, { ...blank, title: 'Leaf study' }, png);
    expect(first.picture).toBe('leaf-study.png');
    const again = await saveSource(dir, { ...first, note: 'page 4' });
    expect(again.key).toBe('leaf-study');
    expect(sourcesOf(root).has('leaf-study.png')).toBe(true);
    expect(await text(root, 'leaf-study.md')).toContain('picture: leaf-study.png');
    expect(await text(root, 'leaf-study.md')).toContain('note: page 4');
  });

  it('two new sources with the same title get two files', async () => {
    const dir = folder(root, 'Video Scripts');
    await saveSource(dir, { ...blank, title: 'Leaf study', note: 'first' });
    const second = await saveSource(dir, { ...blank, title: 'Leaf study', note: 'second' });
    expect(second.key).toBe('leaf-study-2');
    expect(await text(root, 'leaf-study.md')).toContain('note: first');
    expect(cites.sources.map((s) => s.key)).toEqual(['leaf-study', 'leaf-study-2']);
  });

  it("a new source never writes over a teammate's source saved since the wiki was read", async () => {
    const dir = folder(root, 'Video Scripts');
    await saveSource(dir, { ...blank, title: 'Other' }); // the wiki's folders exist
    sourcesOf(root).set('leaf-study.md', new Blob(['---\ntitle: Leaf study\nnote: Ana’s\n---\n']));
    const mine = await saveSource(dir, { ...blank, title: 'Leaf study', note: 'mine' });
    expect(await text(root, 'leaf-study.md')).toContain('note: Ana’s');
    expect(await text(root, `${mine.key}.md`)).toContain('note: mine');
  });
});
