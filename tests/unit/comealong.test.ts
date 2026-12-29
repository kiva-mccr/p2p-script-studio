import { describe, expect, it } from 'vitest';
import { closeBranch, splitOff } from '../../src/lib/branches';
import { comeAlong, followers } from '../../src/lib/comealong';
import { addNote, flags, isOpen, listNotes, markedOf, notesIn, threads, type Note } from '../../src/lib/comments';
import { addVersion, type Version } from '../../src/lib/history';
import { memFolder } from '../../src/lib/memfolder';

// Comments stay in their branch and follow their row through a join (HI-4d).
const text = (one: string, two: string) => `## 1 <!-- id: aaa11 -->\n\nDialogue:\n${one}\n\nOn screen:\nA leaf.\n\n## 2 <!-- id: bbb22 -->\n\nDialogue:\n${two}\n`;
const note = (o: Partial<Note>): Note => ({ v: 1, id: 'x', kind: 'comment', who: 'Leo', when: '2026-12-09T10:00:00.000Z', ...o });
const version = (id: string, body: string, branch?: string) => ({ id, text: body, ...(branch ? { branch } : {}) }) as Version;

describe('notesIn: the notes a branch shows', () => {
  const notes = [
    note({ id: 'c1', row: 'aaa11', field: 'dialogue', text: 'on the working line' }),
    note({ id: 'c2', row: 'bbb22', field: 'dialogue', text: 'in the cut', branch: 'cut00001', when: '2026-12-09T10:01:00.000Z' }),
    note({ id: 'r2', kind: 'reply', about: 'c2', who: 'Sam', text: 'yes', when: '2026-12-09T10:02:00.000Z' }),
    note({ id: 'h2', kind: 'hold', about: 'c2', who: 'Sam', when: '2026-12-09T10:03:00.000Z' }),
    note({ id: 'f1', kind: 'flag', row: 'aaa11', text: 'check', when: '2026-12-09T10:04:00.000Z' }),
  ];
  const ids = (branch: string, list = notes) => notesIn(list, branch).map((n) => n.id);

  it('keeps each comment, and everything about it, to the branch it was made in; a flag from before is every branch’s', () => {
    expect(ids('')).toEqual(['c1', 'f1']);
    expect(ids('cut00001')).toEqual(['c2', 'r2', 'h2', 'f1']);
    expect(ids('other001')).toEqual(['f1']);
  });

  it('keeps a flag or unflag that names a branch to that branch, script.md’s too, until a join brings it along', () => {
    const more = [
      ...notes,
      note({ id: 'f2', kind: 'flag', row: 'bbb22', text: 'in the cut', branch: 'cut00001', when: '2026-12-09T10:05:00.000Z' }),
      note({ id: 'u1', kind: 'unflag', row: 'aaa11', branch: '', when: '2026-12-09T10:06:00.000Z' }),
    ];
    expect(ids('', more)).toEqual(['c1', 'f1', 'u1']);
    expect(ids('cut00001', more)).toEqual(['c2', 'r2', 'h2', 'f1', 'f2']);
    expect(flags(notesIn(more, ''), ['aaa11', 'bbb22']).size).toBe(0); // script.md cleared the old flag, the cut's isn't here
    expect([...flags(notesIn(more, 'cut00001'), ['aaa11', 'bbb22']).keys()]).toEqual(['aaa11', 'bbb22']);
    const follow = note({ id: 'w1', kind: 'follow', about: 'f2', branch: '', from: 'Shorter cut', when: '2026-12-09T10:07:00.000Z' });
    expect([...flags(notesIn([...more, follow], ''), ['aaa11', 'bbb22']).keys()]).toEqual(['bbb22']);
    const undone = note({ id: 'w2', kind: 'unfollow', about: 'f2', branch: '', when: '2026-12-09T10:08:00.000Z' });
    expect(flags(notesIn([...more, follow, undone], ''), ['aaa11', 'bbb22']).size).toBe(0);
  });

  it('hands a script whose flags name only script.md its notes back as they are', () => {
    const plain = [note({ id: 'c1' }), note({ id: 'f3', kind: 'flag', row: 'aaa11', branch: '' })];
    expect(notesIn(plain, '')).toBe(plain);
  });

  it('hands a script with no branches its notes back as they are', () => {
    const plain = notes.filter((n) => !n.branch && n.about !== 'c2');
    expect(notesIn(plain, '')).toBe(plain);
  });

  it('shows a comment that came with a join, marked with where from, until the join is undone', () => {
    const follow = note({ id: 'w1', kind: 'follow', about: 'c2', branch: '', from: 'Shorter cut', who: 'Sam', when: '2026-12-09T10:05:00.000Z' });
    const came = notesIn([...notes, follow], '');
    expect(came.map((n) => n.id)).toEqual(['c1', 'c2', 'r2', 'h2', 'f1']);
    expect(came.find((n) => n.id === 'c2')).toMatchObject({ from: 'Shorter cut', branch: 'cut00001' });
    expect(notes[1].from).toBeUndefined(); // a copy: the note as read is never changed
    expect(notesIn([...notes, follow], 'cut00001').find((n) => n.id === 'c2')?.from).toBeUndefined(); // at home, no mark
    // Following is where it shows, not something that happened to it: the hold stays.
    expect(threads(came).find((t) => t.comment.id === 'c2')?.held).toMatchObject({ who: 'Sam' });
    expect(threads([...notes, follow]).find((t) => t.comment.id === 'c2')?.held).toMatchObject({ who: 'Sam' });
    const undone = note({ id: 'w2', kind: 'unfollow', about: 'c2', branch: '', who: 'Sam', when: '2026-12-09T10:06:00.000Z' });
    expect(ids('', [...notes, follow, undone])).toEqual(['c1', 'f1']);
  });
});

describe('followers: the comments that come along with a join', () => {
  const before = text('Hello.', 'Old words.');
  const cut = version('v2', text('Hello.', 'New words.'), 'cut00001');
  const notes = [
    note({ id: 'c2', row: 'bbb22', field: 'dialogue', quote: 'New', branch: 'cut00001' }),
    note({ id: 'c3', row: 'aaa11', field: 'dialogue', branch: 'cut00001', when: '2026-12-09T10:01:00.000Z' }),
    note({ id: 'c4', row: 'bbb22', field: 'on_screen', branch: 'cut00001', when: '2026-12-09T10:02:00.000Z' }),
    note({ id: 'c5', row: 'bbb22', field: 'dialogue', branch: 'cut00001', when: '2026-12-09T10:03:00.000Z' }),
    note({ id: 'd5', kind: 'resolve', about: 'c5', who: 'Sam', when: '2026-12-09T10:04:00.000Z' }),
  ];
  const name = (branch: string) => (branch ? 'Shorter cut' : 'Working line');

  it('takes the open comments on a cell the join took from another branch, and no others', () => {
    // Row 2's dialogue was taken: its open comment comes. Row 1's wasn't, another field's wasn't, a resolved one stays.
    expect(followers(notes, before, text('Hello.', 'New words.'), [cut], '', name)).toEqual([{ about: 'c2', branch: '', from: 'Shorter cut' }]);
  });

  it('takes none when the cell was not taken, came from the same branch, or the comment is already there', () => {
    expect(followers(notes, before, text('Hello.', 'Typed here.'), [cut], '', name)).toEqual([]);
    expect(followers(notes, before, text('Hello.', 'New words.'), [cut], 'cut00001', name)).toEqual([]);
    const there = [...notes, note({ id: 'w1', kind: 'follow', about: 'c2', branch: '', from: 'Shorter cut', when: '2026-12-09T10:05:00.000Z' })];
    expect(followers(there, before, text('Hello.', 'New words.'), [cut], '', name)).toEqual([]);
  });

  it('takes the row’s flag with any cell the join took, while it is flagged in that branch', () => {
    const flagged = [
      ...notes,
      note({ id: 'f1', kind: 'flag', row: 'bbb22', text: 'check', branch: 'cut00001', when: '2026-12-09T10:05:00.000Z' }),
      note({ id: 'f2', kind: 'flag', row: 'aaa11', text: 'gone', branch: 'cut00001', when: '2026-12-09T10:05:00.000Z' }),
      note({ id: 'u2', kind: 'unflag', row: 'aaa11', branch: 'cut00001', when: '2026-12-09T10:06:00.000Z' }),
    ];
    const cut2 = version('v3', text('Hi.', 'New words.'), 'cut00001');
    expect(followers(flagged, before, text('Hi.', 'New words.'), [cut2], '', name).map((f) => f.about).sort()).toEqual(['c2', 'c3', 'f1']);
    expect(followers(flagged, before, text('Hello.', 'Typed here.'), [cut2], '', name)).toEqual([]);
  });

  it('takes a comment that had itself come into the branch the cell was taken from', () => {
    const onward = [note({ id: 'c1', row: 'bbb22', field: 'dialogue' }), note({ id: 'w1', kind: 'follow', about: 'c1', branch: 'cut00001', from: 'Working line', when: '2026-12-09T10:05:00.000Z' })];
    expect(followers(onward, before, text('Hello.', 'New words.'), [cut], 'third001', name)).toEqual([{ about: 'c1', branch: 'third001', from: 'Shorter cut' }]);
  });
});

describe('comeAlong: a join writes what follows, and its Undo takes it back', () => {
  it('writes a follow for each comment, then an unfollow', async () => {
    const dir = await memFolder('Episode 03');
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 9, 10, minute));
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: text('Hello.', 'Old words.') }, at(0));
    const branch = await splitOff(dir, 'Shorter cut', 'Ana', first, at(1));
    const edit = await addVersion(dir, { parents: [first.id], who: 'Ana', kind: 'edit', text: text('Hello.', 'New words.'), branch: branch.id }, at(2));
    const made = await addNote(dir, { kind: 'comment', who: 'Leo', row: 'bbb22', field: 'dialogue', quote: 'New', text: 'Newer?', branch: branch.id }, at(3));
    expect(threads(notesIn(await listNotes(dir), ''))).toEqual([]);

    const back = await comeAlong(dir, first.text, edit.text, [edit.id], '', 'Sam');
    const follow = (await listNotes(dir)).find((n) => n.kind === 'follow');
    expect(follow).toMatchObject({ about: made.id, branch: '', from: 'Shorter cut', who: 'Sam' });
    expect(threads(notesIn(await listNotes(dir), '')).map((t) => [t.comment.id, t.comment.from])).toEqual([[made.id, 'Shorter cut']]);
    await back();
    expect(threads(notesIn(await listNotes(dir), ''))).toEqual([]);

    // A join made only from the branch's own versions, or with nothing to follow, writes nothing.
    const count = (await listNotes(dir)).length;
    await comeAlong(dir, first.text, edit.text, [edit.id], branch.id, 'Sam');
    await closeBranch(dir, branch, true, at(9));
    await comeAlong(dir, first.text, first.text, [edit.id], '', 'Sam');
    expect(await listNotes(dir)).toHaveLength(count);
  });
});

// #780: Split Off brings the open comments along; a join that closes a branch sets its other open comments aside.
describe('splitFollowers and asideFollowers (#780)', () => {
  const nameOf = (b: string) => (b ? 'Shorter cut' : 'Working line');
  const notes = [
    note({ id: 'c1', row: 'aaa11', field: 'dialogue', text: 'open on the working line' }),
    note({ id: 'c2', row: 'bbb22', field: 'dialogue', text: 'resolved', when: '2026-12-09T10:01:00.000Z' }),
    note({ id: 's2', kind: 'resolve', about: 'c2', when: '2026-12-09T10:02:00.000Z' }),
    note({ id: 'f1', kind: 'flag', row: 'aaa11', text: 'check', branch: '', when: '2026-12-09T10:03:00.000Z' }),
    note({ id: 'c3', row: 'bbb22', field: 'on_screen', text: 'in the cut', branch: 'cut00001', when: '2026-12-09T10:04:00.000Z' }),
  ];

  it('Split Off: open comments and flags come along, marked from the line split from; resolved ones stay behind', async () => {
    const { splitFollowers } = await import('../../src/lib/comealong');
    const follows = splitFollowers(notes, '', 'pass0002', nameOf);
    expect(follows).toEqual([{ about: 'c1', branch: 'pass0002', from: 'Working line' }, { about: 'f1', branch: 'pass0002', from: 'Working line' }]);
    const after = [...notes, ...follows.map((f, i) => note({ id: `w${i}`, kind: 'follow', ...f, when: '2026-12-09T10:05:00.000Z' }))];
    const shown = threads(notesIn(after, 'pass0002'));
    expect(shown.map((t) => [t.comment.id, t.comment.from])).toEqual([['c1', 'Working line']]);
    expect([...flags(notesIn(after, 'pass0002'), ['aaa11']).keys()]).toEqual(['aaa11']);
    // One comment: resolved in the new branch, it is resolved on the working line too.
    const resolved = [...after, note({ id: 's1', kind: 'resolve', about: 'c1', when: '2026-12-09T10:06:00.000Z' })];
    expect(threads(notesIn(resolved, '')).find((t) => t.comment.id === 'c1')!.resolved).toBe(true);
  });

  it('a closed branch’s other open comments come along set aside: shown, folded, not open', async () => {
    const { asideFollowers } = await import('../../src/lib/comealong');
    const follows = asideFollowers(notes, ['cut00001'], '', nameOf);
    expect(follows).toEqual([{ about: 'c3', branch: '', from: 'Shorter cut', aside: true }]);
    const after = [...notes, note({ id: 'w1', kind: 'follow', ...follows[0], when: '2026-12-09T10:05:00.000Z' })];
    const t = threads(notesIn(after, '')).find((x) => x.comment.id === 'c3')!;
    expect(t.aside).toBe('Shorter cut');
    expect(isOpen(t)).toBe(false);
    expect(markedOf([t], '')).toEqual([]);
    expect(markedOf([t], t.comment.id)).toEqual([t]); // its card picked: its words are marked (KP-123)
    // Already shown here (it came along with the join): not set aside twice.
    expect(asideFollowers(after, ['cut00001'], '', nameOf)).toEqual([]);
    // A later join that takes its cell brings it along open.
    const later = followers(after, text('a', 'b'), text('a', 'c'), [{ ...version('v9', text('a', 'c'), 'cut00001') }], '', nameOf);
    expect(later).toEqual([]); // on another row than the taken one: still aside
    const onIt = [...after.slice(0, -1), note({ id: 'c4', row: 'bbb22', field: 'dialogue', text: 'aside on row 2', branch: 'cut00001', when: '2026-12-09T10:04:30.000Z' }), note({ id: 'w2', kind: 'follow', about: 'c4', branch: '', from: 'Shorter cut', aside: true, when: '2026-12-09T10:05:00.000Z' })];
    expect(followers(onIt, text('a', 'b'), text('a', 'c'), [version('v9', text('a', 'c'), 'cut00001')], '', nameOf)).toEqual([{ about: 'c4', branch: '', from: 'Shorter cut' }]);
    // Split Off from here takes it along, still set aside, still from its closed branch.
    const { splitFollowers } = await import('../../src/lib/comealong');
    expect(splitFollowers(after, '', 'pass0002', nameOf)).toContainEqual({ about: 'c3', branch: 'pass0002', from: 'Shorter cut', aside: true });
  });

  it('comeAlong with a closed branch sets its other open comments aside, and Undo takes them back', async () => {
    const dir = await memFolder('Episode 03');
    await addNote(dir, { kind: 'comment', who: 'Leo', row: 'bbb22', field: 'dialogue', text: 'row 2, never taken', branch: 'cut00001' });
    const back = await comeAlong(dir, text('a', 'b'), text('a', 'b'), [], '', 'Sam', ['cut00001']);
    const shown = threads(notesIn(await listNotes(dir), ''));
    expect(shown.map((t) => t.aside)).toEqual(['Branch']); // no record of the branch here: named "Branch"
    await back();
    expect(threads(notesIn(await listNotes(dir), ''))).toEqual([]);
  });
});
