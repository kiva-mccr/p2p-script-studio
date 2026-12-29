// What came before (CM-14, lib/camebefore.md): a row's changes, and the selected words followed back through them.
import { describe, expect, it } from 'vitest';
import { cameBefore, tally } from '../../src/lib/camebefore';
import { threads, type Note } from '../../src/lib/comments';
import type { Version } from '../../src/lib/history';

const version = (dialogue: string | null, who: string, when: string, o: { kind?: Version['kind']; screen?: string; status?: string } = {}): Version => ({
  v: 1, id: when, parents: [], who, when, kind: o.kind ?? 'edit', note: '', sha256: '',
  text: `---\ntitle: T\nstatus: ${o.status ?? 'draft'}\n---\n\n${dialogue === null ? '' : `## 1 <!-- id: r1 -->\nDialogue:\n${dialogue}\n\nOn screen:\n${o.screen ?? 'A leaf.'}\n`}`,
});
const note = (o: Partial<Note>): Note => ({ v: 1, id: 'x', kind: 'comment', who: 'Ana', when: '', ...o }) as Note;
const look = (versions: Version[], cell: string, quote: string, notes: Note[] = []) => cameBefore(versions, threads(notes), 'r1', 'dialogue', cell, quote);
const D = (n: number, h = '09') => `2026-12-0${n}T${h}:00:00Z`;

describe('cameBefore: the selected words (CM-14)', () => {
  it('follows them back through changes to the rest of the line, newest first', () => {
    const versions = [
      version('Every leaf runs a tiny factory.', 'Kiva', D(1)),
      version('Every leaf runs a tiny factory.', 'Sam', D(1, '10')), // the same text saved again
      version('Every leaf runs a little factory.', 'Sam', D(2)),
      version('A green leaf runs a little factory.', 'Ben', D(3)), // other words only
      version('A green leaf runs a food factory today.', 'Ben', D(4)),
    ];
    const { words, row } = look(versions, 'A green leaf runs a food factory today.', 'food factory');
    expect(words!.map((w) => [w.was, w.now, w.pick, w.who, w.how])).toEqual([
      ['little factory', 'food factory', 'food factory', 'Ben', 'Typed in Write'],
      ['tiny factory', 'little factory', 'little factory', 'Sam', 'Typed in Write'],
      ['', 'tiny factory', 'tiny factory', 'Kiva', 'Written with the row'],
    ]);
    expect(row).toHaveLength(4);
    expect(tally(words!)).toEqual({ times: 2, people: ['Ben', 'Sam'], from: D(2), to: D(4), review: 0 });
  });
  it('a change that reached past the words shows whole and offers no wording to put back', () => {
    const versions = [version('It is tiny.', 'Kiva', D(1)), version('It is bigandgreen.', 'Sam', D(2))];
    const { words } = look(versions, 'It is bigandgreen.', 'big');
    expect(words!.map((w) => [w.was, w.now, w.pick])).toEqual([['tiny', 'bigandgreen', null], ['', 'tiny', null]]);
  });
  it('stops where the words came in', () => {
    const { words } = look([version('Leaves work.', 'Kiva', D(1)), version('Leaves work all day.', 'Sam', D(2))], 'Leaves work all day.', 'all day');
    expect(words!.map((w) => [w.now, w.first, w.who])).toEqual([['all day', true, 'Sam']]);
    expect(tally(words!).times).toBe(0);
  });
  it('words changed on the page and not saved yet have no name or date', () => {
    const { words } = look([version('A tiny leaf.', 'Kiva', D(1))], 'A big leaf.', 'big');
    expect(words![0]).toMatchObject({ was: 'tiny', now: 'big', who: '', when: '', how: 'Not in History yet' });
  });
  it('has no words to follow for a whole row, words not there, or a row not in History', () => {
    const versions = [version('A leaf.', 'Kiva', D(1))];
    expect(look(versions, 'A leaf.', '').words).toBeNull();
    expect(look(versions, 'A leaf.', 'gone').words).toBeNull();
    expect(cameBefore(versions, [], 'r9', 'dialogue', 'A leaf.', 'leaf')).toEqual({ words: [], row: [] });
  });
});

describe('cameBefore: how and why (CM-14)', () => {
  const was = 'Every leaf runs a tiny factory.', now = 'Every leaf runs a food factory.';
  const versions = [version(was, 'Kiva', D(1), { status: 'in review' }), version(now, 'Kiva', D(3), { status: 'in review' })];
  it('an accepted suggestion: who suggested, who accepted, and the reason', () => {
    const { words } = look(versions, now, 'food factory', [
      note({ id: 's1', kind: 'suggestion', when: D(2), row: 'r1', field: 'dialogue', quote: 'tiny', replace: 'food', text: 'Says what it makes.' }),
      note({ id: 'a1', kind: 'accept', who: 'Kiva', when: D(2, '10'), about: 's1' }),
    ]);
    expect(words![0].causes).toEqual([{ id: 's1', kind: 'suggestion', who: 'Ana', by: 'Kiva', why: 'Says what it makes.' }]);
    expect(tally(words!)).toMatchObject({ people: ['Ana'], review: 1 });
  });
  const comment = (quote: string) => [
    note({ id: 'c1', when: D(2), row: 'r1', field: 'dialogue', quote, text: 'Cute.', line: was }),
    note({ id: 'd1', kind: 'resolve', who: 'Kiva', when: D(3, '11'), about: 'c1', was, now }),
  ];
  it('a comment resolved by hand after the change it asked for, only on words it was about', () => {
    expect(look(versions, now, 'food', comment('tiny factory')).words![0].causes).toMatchObject([{ kind: 'comment', who: 'Ana', why: 'Cute.' }]);
    expect(look(versions, now, 'food', comment('Every leaf')).words![0].causes).toEqual([]);
    expect(look(versions, now, 'food', comment('Every leaf')).row[0].causes).toHaveLength(1); // the row's line did change for it
  });
  it('a comment still open, a rejected suggestion or one settled before the change is no reason', () => {
    expect(look(versions, now, 'food', comment('tiny').slice(0, 1)).words![0].causes).toEqual([]);
    const s = note({ id: 's1', kind: 'suggestion', when: D(2), row: 'r1', field: 'dialogue', quote: 'tiny', replace: 'food' });
    expect(look(versions, now, 'food', [s, note({ id: 'a1', kind: 'reject', when: D(2, '10'), about: 's1' })]).words![0].causes).toEqual([]);
    const late = [version(was, 'Kiva', D(1)), version(`${was} Yes.`, 'Kiva', D(3)), version(`${now} Yes.`, 'Sam', D(5))];
    expect(look(late, `${now} Yes.`, 'food', [s, note({ id: 'a1', kind: 'accept', when: D(2, '10'), about: 's1' })]).words![0].causes).toEqual([]);
  });
  it('a change saved during review with no known reason says only who saved it', () => {
    expect(look(versions, now, 'food').words![0]).toMatchObject({ who: 'Kiva', how: '' });
  });
  it('names a restore, a change from outside, and a branch’s start', () => {
    const list = [version(was, 'Sam', D(1), { kind: 'split' }), version(now, 'Outside the app', D(2), { kind: 'outside' }), version(was, 'Ben', D(3), { kind: 'restore' })];
    expect(look(list, was, 'tiny').words!.map((w) => [w.who, w.how])).toEqual([['Ben', 'Restored from History'], ['', 'Changed outside the app'], ['', 'Here when the branch was split off']]);
  });
});

describe('cameBefore: the whole row (CM-14)', () => {
  it('lists each column that changed, down to the row being written, past a time the row was deleted', () => {
    const versions = [
      version('One.', 'Kiva', D(1)),
      version(null, 'Sam', D(2)),
      version('Two.', 'Sam', D(3), { screen: 'A sun.' }),
    ];
    const { row } = look(versions, 'Two.', '');
    expect(row.map((r) => [r.first, r.columns.map((c) => [c.name, c.was, c.now])])).toEqual([
      [false, [['Dialogue', 'One.', 'Two.'], ['On screen', 'A leaf.', 'A sun.']]],
      [true, []],
    ]);
  });
});
