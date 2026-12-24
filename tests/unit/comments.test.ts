import { describe, expect, it } from 'vitest';
import { flags, threads, tooBig, type Note } from '../../src/lib/comments';
import { changedCells } from '../../src/lib/rowchange';
import { sizeText } from '../../src/lib/time';

const note = (id: string, kind: Note['kind'], when: string, extra: Partial<Note> = {}): Note => ({
  v: 1, id, kind, who: 'Ana', when: `2026-11-09T14:${when}Z`, ...extra,
});

describe('threads', () => {
  it('gathers replies, and the newest resolve or reopen counts', () => {
    const list = threads([
      note('a', 'comment', '00:00', { text: 'First' }),
      note('b', 'comment', '01:00', { text: 'Second' }),
      note('r', 'reply', '02:00', { about: 'a', text: 'Agreed' }),
      note('x', 'resolve', '03:00', { about: 'a' }),
      note('y', 'resolve', '03:00', { about: 'b' }),
      note('z', 'reopen', '04:00', { about: 'b' }),
    ]);
    expect(list.map((t) => [t.comment.id, t.resolved, t.replies.map((r) => r.text)])).toEqual([
      ['b', false, []],
      ['a', true, ['Agreed']],
    ]);
    expect(list.map((t) => t.by)).toEqual([undefined, 'Ana']); // who resolved it, gone again on reopen
  });
});

describe('the same comment written twice (CM-9, #778)', () => {
  const same = { row: 'r1', field: 'dialogue' as const, quote: 'leaf', text: 'Too fast' };
  it('shows as one card with every reply, and resolving it resolves them all', () => {
    const notes = [
      note('a', 'comment', '00:00', same),
      note('b', 'comment', '00:02', same),
      note('c', 'comment', '00:05', { ...same, text: '  Too fast ' }),
      note('d', 'comment', '00:06', { ...same, who: 'Sam' }), // someone else's: its own card
      note('e', 'comment', '00:07', { ...same, quote: 'cell' }), // other words: its own card
      note('r1', 'reply', '01:00', { about: 'b', text: 'Agreed' }),
      note('r2', 'reply', '00:30', { about: 'a', text: 'First' }),
    ];
    const open = threads(notes);
    expect(open.map((t) => t.comment.id)).toEqual(['e', 'd', 'c']);
    expect(open[2].twins).toEqual(['a', 'b']);
    expect(open[2].replies.map((r) => r.text)).toEqual(['First', 'Agreed']);
    const done = threads([...notes, note('x', 'resolve', '02:00', { about: 'c' })]);
    expect(done.filter((t) => !t.resolved).map((t) => t.comment.id)).toEqual(['e', 'd']);
  });

  it('ones resolved one by one stay resolved; the newest change of state leads', () => {
    const notes = [
      note('a', 'comment', '00:00', same), note('b', 'comment', '00:01', same),
      note('x', 'resolve', '01:00', { about: 'b' }), note('y', 'resolve', '01:01', { about: 'a' }),
    ];
    expect(threads(notes).map((t) => [t.comment.id, t.resolved])).toEqual([['a', true]]);
    // Written again after it was resolved: asked again, its own open card.
    expect(threads([...notes, note('c', 'comment', '02:00', same)]).map((t) => [t.comment.id, t.resolved])).toEqual([['c', false], ['a', true]]);
  });

  it('the same words much later are a new comment (a second typo), its own card', () => {
    const later = { ...note('b', 'comment', '00:00', same), when: '2026-11-09T16:00:00Z' };
    expect(threads([note('a', 'comment', '00:00', same), later]).map((t) => t.comment.id)).toEqual(['b', 'a']);
  });

  it('two pasted screenshots, both "image.png", are told apart by size', () => {
    const shot = (size: number) => ({ ...same, text: '', files: [{ name: 'image.png', path: `.studio/files/x/image.png`, size }] });
    expect(threads([note('a', 'comment', '00:00', shot(10)), note('b', 'comment', '00:01', shot(20))]).length).toBe(2);
    expect(threads([note('a', 'comment', '00:00', shot(10)), note('b', 'comment', '00:01', shot(10))]).length).toBe(1);
  });

  it('Undo of a delete names only the twins deleted with it, not one deleted long before', () => {
    const list = threads([
      note('a', 'comment', '00:00', same), note('b', 'comment', '00:01', same), note('c', 'comment', '00:02', same),
      note('da', 'delete', '01:00', { about: 'a' }),
      note('db', 'delete', '30:00', { about: 'b' }), note('dc', 'delete', '30:00', { about: 'c' }),
    ], true);
    expect(list.map((t) => [t.comment.id, t.twins])).toEqual([['c', ['b']]]);
  });

  it('a twin deleted alone never hides the rest; an edit keeps them together', () => {
    const notes = [
      note('a', 'comment', '00:00', same), note('b', 'comment', '00:01', same),
      note('d', 'delete', '01:00', { about: 'b' }), note('e', 'edit', '01:30', { about: 'a', text: 'Slower please' }),
    ];
    expect(threads(notes).map((t) => [t.comment.id, t.comment.text])).toEqual([['a', 'Slower please']]);
  });
});

describe('suggestions', () => {
  it('are accepted or rejected by the newest decision, and reopened by Undo', () => {
    const list = threads([
      note('s', 'suggestion', '00:00', { quote: 'catch', replace: 'absorb' }),
      note('t', 'suggestion', '01:00', { quote: 'slide', replace: 'pop' }),
      note('a', 'accept', '02:00', { about: 's' }),
      note('r', 'reject', '02:00', { about: 't' }),
      note('u', 'reopen', '03:00', { about: 't' }),
    ]);
    expect(list.map((t) => [t.comment.id, t.resolved, t.decision])).toEqual([
      ['t', false, undefined],
      ['s', true, 'accepted'],
    ]);
  });
});

describe('flags', () => {
  it('the newest flag or unflag about a row counts, in row order, and only for rows still in the script', () => {
    const found = flags([
      note('a', 'flag', '00:00', { row: 'r2', text: '' }),
      note('b', 'flag', '01:00', { row: 'r2', text: 'Check this fact', who: 'Sam' }),
      note('c', 'flag', '00:30', { row: 'r1', text: 'Needs a source' }),
      note('d', 'unflag', '02:00', { row: 'r3' }),
      note('e', 'flag', '01:30', { row: 'r3', text: 'gone' }),
      note('f', 'flag', '00:10', { row: 'deleted', text: 'x' }),
      note('g', 'comment', '00:20', { row: 'r1', text: 'Not a flag' }),
    ], ['r1', 'r2', 'r3']);
    expect([...found.values()]).toEqual([
      { row: 'r1', text: 'Needs a source', who: 'Ana', when: '2026-11-09T14:00:30Z' },
      { row: 'r2', text: 'Check this fact', who: 'Sam', when: '2026-11-09T14:01:00Z' },
    ]);
  });

  it('flags are not comments: they never show as threads', () => {
    expect(threads([note('a', 'flag', '00:00', { row: 'r1', text: 'x' })])).toEqual([]);
  });
});

describe('editing your own (RV-7)', () => {
  it('an edit by the author changes the text and marks it edited; one by anyone else is ignored', () => {
    const [t] = threads([
      note('c', 'comment', '00:00', { text: 'Frist' }),
      note('s', 'reply', '01:00', { about: 'c', text: 'Yse', who: 'Lee' }),
      note('e1', 'edit', '02:00', { about: 'c', text: 'First' }),
      note('e2', 'edit', '03:00', { about: 'c', text: 'Hijacked', who: 'Lee' }),
      note('e3', 'edit', '04:00', { about: 's', text: 'Yes', who: 'Lee' }),
    ]);
    expect([t.comment.text, t.comment.edited, t.replies[0].text, t.replies[0].edited]).toEqual([
      'First', '2026-11-09T14:02:00Z', 'Yes', '2026-11-09T14:04:00Z',
    ]);
  });

  it('an edited suggestion keeps its quote and gets the new replacement', () => {
    const [t] = threads([
      note('s', 'suggestion', '00:00', { quote: 'pop in', replace: 'fade' }),
      note('e', 'edit', '01:00', { about: 's', replace: 'fade in' }),
    ]);
    expect([t.comment.quote, t.comment.replace]).toEqual(['pop in', 'fade in']);
  });

  it('deleted comments and replies are left out, a deleted comment takes its replies, and undelete brings it back', () => {
    const notes = [
      note('a', 'comment', '00:00', { text: 'A' }),
      note('b', 'comment', '01:00', { text: 'B' }),
      note('r', 'reply', '02:00', { about: 'a', text: 'Reply' }),
      note('d1', 'delete', '03:00', { about: 'r' }),
      note('d2', 'delete', '04:00', { about: 'b' }),
    ];
    expect(threads(notes).map((t) => [t.comment.id, t.replies.length])).toEqual([['a', 0]]);
    expect(threads(notes, true).map((t) => [t.comment.id, t.deleted, t.replies.map((x) => x.deleted)])).toEqual([
      ['b', true, []],
      ['a', false, [true]],
    ]);
    expect(threads([...notes, note('u', 'undelete', '05:00', { about: 'b' })]).map((t) => t.comment.id)).toEqual(['b', 'a']);
  });

  it('a delete by someone other than the author is ignored', () => {
    expect(threads([note('a', 'comment', '00:00'), note('d', 'delete', '01:00', { about: 'a', who: 'Lee' })])).toHaveLength(1);
  });
});

describe('files on comments (RV-11)', () => {
  const leaf = { name: 'leaf.jpg', path: '.studio/files/a/leaf.jpg', size: 2400000 };
  const notes = { name: 'notes.pdf', path: '.studio/files/e/notes.pdf', size: 180000 };

  it('an edit by the author replaces the list of files; one without files keeps them', () => {
    const list = threads([
      note('a', 'comment', '00:00', { text: 'Look', files: [leaf] }),
      note('e', 'edit', '01:00', { about: 'a', text: 'Look again', files: [notes] }),
      note('f', 'edit', '02:00', { about: 'a', text: 'Look once more' }),
      note('x', 'edit', '03:00', { about: 'a', who: 'Sam', files: [] }),
    ]);
    expect(list[0].comment.files).toEqual([notes]);
    expect(list[0].comment.text).toBe('Look once more');
  });

  it('sizes read as people say them, and files over 50 MB are refused with a message', () => {
    expect([sizeText(0), sizeText(300), sizeText(180000), sizeText(2400000), sizeText(60 * 1024 * 1024), sizeText(1.8 * 1024 ** 3)])
      .toEqual(['0 KB', '1 KB', '176 KB', '2.3 MB', '60 MB', '1.8 GB']);
    const big = { name: 'pilot-cut.mov', size: 51 * 1024 * 1024 } as File;
    expect(tooBig(big)).toBe('pilot-cut.mov is too big to attach (51 MB; the limit is 50 MB). Put it somewhere shared and paste its link in the comment instead.');
    expect(tooBig({ name: 'ok.png', size: 50 * 1024 * 1024 } as File)).toBe('');
  });
});


describe('on hold (RV-19)', () => {
  const base = [
    note('a', 'comment', '00:00', { text: 'Recap here?' }),
    note('h', 'hold', '01:00', { about: 'a', who: 'Sam' }),
  ];
  it('is held until the next send for review or official version after the hold, then back', () => {
    expect(threads(base)[0]).toMatchObject({ resolved: false, held: { who: 'Sam', when: '2026-11-09T14:01:00Z' } });
    expect(threads(base, false, ['2026-11-09T14:00:30Z'])[0].held).toBeTruthy(); // a send before the hold
    const back = threads(base, false, ['2026-11-09T14:00:30Z', '2026-11-09T14:05:00Z'])[0];
    expect(back.held).toBeUndefined();
    expect(back.back).toBe('Sam');
  });
  it('ends with a reopen (Take off hold), a resolve or a decision; a reply keeps it', () => {
    expect(threads([...base, note('r', 'reply', '02:00', { about: 'a' })])[0].held).toBeTruthy();
    const off = threads([...base, note('o', 'reopen', '02:00', { about: 'a' })])[0];
    expect([off.held, off.back, off.resolved]).toEqual([undefined, undefined, false]);
    const done = threads([...base, note('x', 'resolve', '02:00', { about: 'a' })], false, ['2026-11-09T14:05:00Z'])[0];
    expect([done.held, done.back, done.resolved]).toEqual([undefined, undefined, true]);
    // Held again after coming back: held, no longer marked back.
    const again = threads([...base, note('h2', 'hold', '06:00', { about: 'a' })], false, ['2026-11-09T14:05:00Z'])[0];
    expect([!!again.held, again.back]).toEqual([true, undefined]);
  });
});

describe('a hand Resolve’s line change (CM-3)', () => {
  const base = { v: 1 as const, who: 'Ana' };
  const comment = { ...base, id: 'c1', kind: 'comment' as const, when: '2026-11-10T09:00:00.000Z', row: 'r1', quote: 'tiny', line: 'A tiny factory.' };
  it('is handed over as change, and only when it holds words', () => {
    const ok = { ...base, id: 'r1', kind: 'resolve' as const, about: 'c1', when: '2026-11-10T09:01:00.000Z', was: 'A tiny factory.', now: 'A food factory.' };
    expect(threads([comment, ok])[0].change).toEqual({ was: 'A tiny factory.', now: 'A food factory.' });
    const odd = { ...ok, was: 5 } as unknown as typeof ok; // a hand-made file
    expect(threads([comment, odd])[0].change).toBeUndefined();
    expect(threads([comment, { ...ok, why: 'replaced' as const }])[0].change).toBeUndefined(); // RV-24's is `gone`
  });
});

describe('a hand Resolve’s row change (CM-12)', () => {
  const base = { v: 1 as const, who: 'Ana' };
  const comment = { ...base, id: 'c1', kind: 'comment' as const, when: '2026-11-10T09:00:00.000Z', row: 'r1', quote: '', cells: { dialogue: 'A tiny factory.' } };
  const resolve = (changed: unknown) => ({ ...base, id: 'r1', kind: 'resolve' as const, about: 'c1', when: '2026-11-10T09:01:00.000Z', changed }) as Note;
  it('is handed over in the row’s order, only known columns and pairs of words', () => {
    const changed = { files: ['a.png', 'a.png\nb.png'], dialogue: ['A tiny factory.', 'A food factory.'], timeline: ['x', 'y'], on_screen: ['Leaf.', 5] };
    expect(threads([comment, resolve(changed)])[0].rowChange).toEqual([
      { key: 'dialogue', name: 'Dialogue', was: 'A tiny factory.', now: 'A food factory.' },
      { key: 'files', name: 'Images & files', was: 'a.png', now: 'a.png\nb.png' },
    ]);
    expect(threads([comment, resolve({})])[0].rowChange).toEqual([]); // the row didn't change
    expect(threads([comment, resolve('odd')])[0].rowChange).toBeUndefined();
  });
  it('keeps only the columns that changed, spaces alone being no change', () => {
    const was = { speaker: 'Maya', dialogue: 'A tiny  factory.', on_screen: 'Leaf.', files: '' };
    expect(changedCells(was, { ...was, dialogue: 'A tiny factory. ', files: 'leaf.mp4' })).toEqual({ files: ['', 'leaf.mp4'] });
  });
});

