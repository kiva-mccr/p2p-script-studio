// A suggestion that undoes an earlier one (CM-8, lib/undoes.md).
import { describe, expect, it } from 'vitest';
import { threads, type Note } from '../../src/lib/comments';
import { mayUndo, undoes, wordings } from '../../src/lib/undoes';
import type { Version } from '../../src/lib/history';

const note = (n: Partial<Note>): Note => ({ v: 1, id: 'x', kind: 'comment', who: 'Ana', when: '2026-12-03T10:00:00.000Z', ...n });
const accepted = [
  note({ id: 's1', kind: 'suggestion', row: 'r1', field: 'dialogue', quote: 'tiny factory', replace: 'food factory' }),
  note({ id: 'a1', kind: 'accept', who: 'Kiva', about: 's1', when: '2026-12-03T11:00:00.000Z' }),
];
const cell = 'Every leaf is running a food factory.';

describe('undoes (CM-8)', () => {
  it('finds the accepted suggestion the new words take back, however much is selected', () => {
    const list = threads(accepted);
    expect(undoes(list, cell, 'r1', 'dialogue', 'food factory', 'tiny factory')?.comment.id).toBe('s1');
    expect(undoes(list, cell, 'r1', 'dialogue', 'a food factory', 'a tiny factory')?.comment.id).toBe('s1');
    expect(undoes(list, cell, 'r1', 'dialogue', 'food', 'tiny')?.comment.id).toBe('s1');
  });
  it('only an exact match, on the same cell, of an accepted suggestion', () => {
    const list = threads(accepted);
    expect(undoes(list, cell, 'r1', 'dialogue', 'food factory', 'Tiny factory')).toBeUndefined();
    expect(undoes(list, cell, 'r1', 'dialogue', 'food factory', 'food factory')).toBeUndefined();
    expect(undoes(list, cell, 'r1', 'on_screen', 'food factory', 'tiny factory')).toBeUndefined();
    expect(undoes(list, cell, 'r2', 'dialogue', 'food factory', 'tiny factory')).toBeUndefined();
    const rejected = threads([accepted[0], note({ id: 'j', kind: 'reject', about: 's1' })]);
    expect(undoes(rejected, cell, 'r1', 'dialogue', 'food factory', 'tiny factory')).toBeUndefined();
    const open = threads([accepted[0]]);
    expect(undoes(open, cell, 'r1', 'dialogue', 'food factory', 'tiny factory')).toBeUndefined();
  });
});

const version = (dialogue: string, who: string, when: string): Version => ({
  v: 1, id: when, parents: [], who, when, kind: 'edit', note: '', sha256: '',
  text: `---\ntitle: T\n---\n\n## 1 <!-- id: r1 -->\nDialogue:\n${dialogue}\n\nOn screen:\nA leaf.\n`,
});
const same = (t: string) => t;

describe('wordings (CM-8)', () => {
  it('lists the selected words as each version wrote them, oldest first, each once, now last', () => {
    const versions = [
      version('Every leaf is running a tiny factory.', 'Kiva', '2026-12-01T09:00:00Z'),
      version('Every leaf is running a tiny factory.', 'Sam', '2026-12-01T10:00:00Z'),
      version('Every leaf is running a little factory.', 'Kiva', '2026-12-02T09:00:00Z'),
      version('A leaf is running a small factory.', 'Ben', '2026-12-02T10:00:00Z'), // other words changed too
      version(cell, 'Kiva', '2026-12-03T11:00:00Z'),
    ];
    expect(wordings(versions, 'r1', 'dialogue', cell, 'food factory', same)).toEqual([
      { text: 'tiny factory', who: 'Kiva', when: '2026-12-01T09:00:00Z', now: false },
      { text: 'little factory', who: 'Kiva', when: '2026-12-02T09:00:00Z', now: false },
      { text: 'food factory', who: '', when: '', now: true },
    ]);
  });
  it('has nothing for words not in the cell or a row not in the versions', () => {
    expect(wordings([], 'r1', 'dialogue', cell, 'gone', same)).toEqual([]);
    expect(wordings([version('Other.', 'Kiva', '2026-12-01T09:00:00Z')], 'r9', 'dialogue', cell, 'food', same)).toEqual([{ text: 'food', who: '', when: '', now: true }]);
  });
});

describe('mayUndo (#787)', () => {
  const same = (t: string) => t;
  const comment = note({ id: 'c1', row: 'r1', field: 'dialogue', quote: 'factory', line: 'A tiny factory.' });
  const resolve = note({ id: 'r', kind: 'resolve', who: 'Kiva', about: 'c1', when: '2026-12-03T12:00:00.000Z', was: 'A tiny factory.', now: 'A food factory.' });
  it('finds anyone’s comment whose line change put in the selected words, with what it changed', () => {
    const hit = mayUndo(threads([comment, resolve]), 'r1', 'dialogue', 'food factory', same);
    expect(hit.map((h) => [h.thread.comment.id, h.from, h.to])).toEqual([['c1', 'tiny', 'food']]);
    expect(mayUndo(threads([comment, resolve]), 'r1', 'dialogue', 'foo', same).length).toBe(1); // part of a word put in
  });
  it('not on other words, another cell, an open comment or a resolve that changed nothing', () => {
    expect(mayUndo(threads([comment, resolve]), 'r1', 'dialogue', 'factory', same)).toEqual([]);
    expect(mayUndo(threads([comment, resolve]), 'r1', 'on_screen', 'food', same)).toEqual([]);
    expect(mayUndo(threads([comment]), 'r1', 'dialogue', 'food', same)).toEqual([]);
    expect(mayUndo(threads([comment, { ...resolve, now: 'A tiny factory.' }]), 'r1', 'dialogue', 'tiny', same)).toEqual([]);
  });
  it('also words typed over (RV-24) and an accepted suggestion, newest first', () => {
    const typed = [note({ id: 'c2', row: 'r1', field: 'dialogue', quote: 'tiny' }), note({ id: 'g', kind: 'resolve', about: 'c2', when: '2026-12-03T13:00:00.000Z', why: 'replaced', was: 'tiny', now: 'food' })];
    const hits = mayUndo(threads([...accepted, ...typed]), 'r1', 'dialogue', 'food factory', same);
    expect(hits.map((h) => h.thread.comment.id)).toEqual(['c2', 's1']);
  });
});
