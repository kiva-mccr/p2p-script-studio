import { describe, expect, it } from 'vitest';
import { addNote, listNotes, withNote, type Note } from '../../src/lib/comments';

// Saving a comment answers without listing the comments folder again: the note goes straight onto the screen
// (`withNote`), and a listing that hasn't caught up yet still gives it. A folder in memory; `lagging` hides new files
// from listings (as a far drive can for a moment), `reads` counts files opened.
type Tree = { [name: string]: Tree | string };
function folder(tree: Tree) {
  const state = { lagging: false, reads: 0, held: null as Promise<void> | null, closing: '' as '' | 'lands' | 'lost' };
  const hidden = new Set<string>();
  const make = (node: Tree): FileSystemDirectoryHandle =>
    ({
      kind: 'directory',
      async getDirectoryHandle(name: string, { create = false } = {}) {
        if (typeof node[name] !== 'object') {
          if (!create) throw new DOMException('Gone', 'NotFoundError');
          node[name] = {};
        }
        return make(node[name] as Tree);
      },
      async getFileHandle(name: string, { create = false } = {}) {
        if (typeof node[name] !== 'string') {
          if (!create) throw new DOMException('Gone', 'NotFoundError');
          node[name] = '';
          if (state.lagging) hidden.add(name);
        }
        return {
          kind: 'file',
          async getFile() {
            const held = state.held;
            state.held = null; // only the first read waits
            if (held) await held;
            return { text: async () => (state.reads++, node[name] as string) };
          },
          async createWritable() {
            let text = '';
            return {
              write: async (data: string) => void (text += data),
              // `closing`: the close fails after the file is there ('lands'), or before ('lost'), as a far drive can.
              close: async () => {
                if (state.closing !== 'lost') node[name] = text;
                if (state.closing) throw new DOMException('Failed', 'InvalidStateError');
              },
              abort: async () => {},
            };
          },
        };
      },
      async *keys() {
        for (const name of Object.keys(node)) if (!hidden.has(name)) yield name;
      },
      async *values() {
        for (const name of Object.keys(node)) if (!hidden.has(name)) yield { kind: 'file', name };
      },
    }) as unknown as FileSystemDirectoryHandle;
  return { dir: make(tree), state, show: () => hidden.clear() };
}

const at = (time: string) => new Date(`2026-12-07T13:${time}Z`);
const note = (id: string, time: string): Note => ({ v: 1, id, kind: 'comment', who: 'Ana', when: `2026-12-07T13:${time}Z` });

describe('withNote', () => {
  it('puts a note in its place by time, once', () => {
    const list = [note('a', '00:00.000'), note('c', '02:00.000')];
    expect(withNote(list, note('b', '01:00.000')).map((n) => n.id)).toEqual(['a', 'b', 'c']);
    expect(withNote(list, note('d', '03:00.000')).map((n) => n.id)).toEqual(['a', 'c', 'd']);
    expect(withNote(list, note('a', '00:00.000'))).toBe(list);
  });
});

describe('a saved comment', () => {
  it('whose write says it failed but landed counts as written, so it is never sent twice (CM-9, #778)', async () => {
    const { dir, state } = folder({});
    state.closing = 'lands';
    const added = await addNote(dir, { kind: 'comment', who: 'Sam', text: 'Once' }, at('00:00.000'));
    expect((await listNotes(dir)).map((n) => n.id)).toEqual([added.id]);
    state.closing = 'lost';
    await expect(addNote(dir, { kind: 'comment', who: 'Sam', text: 'Lost' }, at('01:00.000'))).rejects.toThrow('Failed');
  });

  it('stays in the list while the drive is slow to show it, and is never read back', async () => {
    const { dir, state, show } = folder({});
    const first = await addNote(dir, { kind: 'comment', who: 'Sam', text: 'First' }, at('00:00.000'));
    expect((await listNotes(dir)).map((n) => n.text)).toEqual(['First']);
    state.lagging = true;
    const second = await addNote(dir, { kind: 'comment', who: 'Sam', text: 'Second' }, at('01:00.000'));
    expect((await listNotes(dir)).map((n) => n.text)).toEqual(['First', 'Second']);
    show();
    expect((await listNotes(dir)).map((n) => n.id)).toEqual([first.id, second.id]);
    expect(state.reads).toBe(0);
  });

  it('is in the answer of a listing that started before it was written', async () => {
    const { dir } = folder({ '.studio': { comments: { '20261207T130000Z_old.json': JSON.stringify(note('old', '00:00.000')) } } });
    const listing = listNotes(dir);
    const added = await addNote(dir, { kind: 'reply', who: 'Sam', about: 'old', text: 'Done' }, at('05:00.000'));
    expect((await listing).map((n) => n.id)).toEqual(['old', added.id]);
  });

  it('stays in the answer of a slower listing that ran beside a faster one (the listNotes race)', async () => {
    const { dir, state } = folder({ '.studio': { comments: { '20261207T130000Z_old.json': JSON.stringify(note('old', '00:00.000')) } } });
    let release = () => {};
    state.held = new Promise<void>((done) => (release = done));
    const slower = listNotes(dir); // lists the folder before the write, then waits on its read of the old note
    await new Promise((done) => setTimeout(done));
    const added = await addNote(dir, { kind: 'reply', who: 'Sam', about: 'old', text: 'Done' }, at('05:00.000'));
    expect((await listNotes(dir)).map((n) => n.id)).toEqual(['old', added.id]); // the faster one sees the file
    release();
    expect((await slower).map((n) => n.id)).toEqual(['old', added.id]);
    expect((await listNotes(dir)).map((n) => n.id)).toEqual(['old', added.id]);
  });
});
