import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { lessonPage, type Lesson } from '../../src/lib/lessons';
import { hideKey, matches, pastFrom, pastOf, pasts, telling } from '../../src/lib/prescreen';
import { addHide, readHides, removeHide } from '../../src/lib/prescreenhides';
import { blankRow, type Row } from '../../src/lib/script';
import type { Note, Thread } from '../../src/lib/comments';

// WL-2a (Kiva's picks 2026-12-25): rows matched by their words against saved lessons and accepted suggestions.
const note = (n: Partial<Note>): Note => ({ v: 1, id: 'c1', kind: 'comment', who: 'Ana', when: '2026-11-09T14:30:00.000Z', ...n });
const row = (id: string, dialogue: string, onScreen = ''): Row => ({ ...blankRow(), id, dialogue, onScreen });
const accepted: Thread = {
  comment: note({ id: 's1', kind: 'suggestion', row: 'r2', field: 'dialogue', quote: 'simple', replace: 'everyday' }),
  replies: [], resolved: true, decision: 'accepted', by: 'Kiva',
};
const old = row('r4', 'They turn it into sugar and release oxygen.', 'Stock footage of a leaf.');
const lesson = (t: Thread, text: string, more: Partial<Lesson> = {}): string =>
  lessonPage({ lesson: text, script: 'How Photosynthesis Works', row: old, n: 4, t, saver: 'Kiva', when: new Date('2026-12-11T19:00:00Z'), ...more });
const onWords: Thread = { comment: note({ id: 'q1', row: 'r4', field: 'on_screen', quote: 'Stock footage', text: 'Shoot it.' }), replies: [], resolved: true };
const onRow: Thread = { comment: note({ id: 'w1', row: 'r4', field: 'dialogue', quote: '', text: 'Say where it goes.' }), replies: [], resolved: true };

describe('what the pre-screen looks for', () => {
  it('reads a lesson page back: the quoted words, or the whole row for a comment on a row', () => {
    expect(pastOf(lesson(onWords, 'Shoot it ourselves before using stock'), 'Lessons/shoot')).toEqual({
      id: 'q1', title: 'Shoot it ourselves before using stock', watch: 'Stock footage', whole: false, script: 'How Photosynthesis Works', n: '4', path: 'Lessons/shoot',
    });
    const whole = pastOf(lesson(onRow, 'Name where the oxygen goes'), 'Lessons/name')!;
    expect(whole.whole).toBe(true);
    expect(whole.watch).toBe('They turn it into sugar and release oxygen. Stock footage of a leaf.');
    // A suggestion saved as a lesson: the words it replaced.
    expect(pastOf(lesson(accepted, 'Say everyday'), 'Lessons/say')!.watch).toBe('simple');
    // Only the page's start is read (4 KB): still enough.
    const page = lesson(onWords, 'Shoot it');
    expect(pastOf(page.slice(0, page.indexOf('> Shoot it.')), 'Lessons/shoot')!.watch).toBe('Stock footage');
    // Cut before the comment, nothing says which words it was about: left out, never taken for a whole row.
    expect(pastOf(page.slice(0, page.indexOf('## The comment') + 16), 'Lessons/shoot')).toBeNull();
  });

  it('leaves out a page that is no lesson, and one with no telling words', () => {
    expect(pastOf('# Style guide\n', 'Style guide')).toBeNull();
    expect(pastOf('---\nlesson: Hm\ncomment: c9\n---\n\n# Hm\n', 'Lessons/hm')).toBeNull();
    expect(telling('It is the one that was simple, Simple')).toEqual(['one', 'simple']);
  });

  it('takes an accepted suggestion, and no other thread', () => {
    expect(pastFrom(accepted, 'Volcanoes', 2)).toEqual({ id: 's1', title: 'Say “everyday”, not “simple”', watch: 'simple', whole: false, script: 'Volcanoes', n: '2', path: '' });
    expect(pastFrom({ ...accepted, comment: { ...accepted.comment, replace: '' } }, 'V')!.title).toBe('Take out “simple”');
    expect(pastFrom({ ...accepted, decision: 'rejected' }, 'V')).toBeNull();
    expect(pastFrom(onWords, 'V')).toBeNull();
  });

  it('counts a suggestion saved as a lesson once, as the lesson', () => {
    const saved = pastOf(lesson(accepted, 'Say everyday'), 'Lessons/say')!;
    expect(pasts([saved], [pastFrom(accepted, 'V')!])).toEqual([saved]);
  });
});

describe('matching rows by their words', () => {
  const past = [
    pastFrom(accepted, 'How Photosynthesis Works', 2)!,
    pastOf(lesson(onWords, 'Shoot it ourselves before using stock'), 'Lessons/shoot')!,
    pastOf(lesson(onRow, 'Name where the oxygen goes'), 'Lessons/name')!,
  ];
  const rows = [
    row('a', 'Deep under your feet, rock is hot enough to flow.'),
    row('b', 'The idea is **simpler** than it looks.', 'A bottle being shaken.'),
    row('c', 'Lava is magma at the surface.', 'Stock video, then footage of a river.'),
    row('d', 'Plants turn light into sugar, and oxygen is what they release.'),
  ];

  it('finds picked words where the row has every one, and a whole row where enough are shared', async () => {
    const found = await matches(rows, past);
    expect(found.map((m) => [m.row, m.past.id, m.on.sort()])).toEqual([
      ['b', 's1', ['simpler']], // a longer word that starts the same
      ['c', 'q1', ['footage', 'stock']], // both words, in any order, in either column
      ['d', 'w1', ['oxygen', 'release', 'sugar', 'turn']],
    ]);
  });

  it('needs every picked word, and more than a word or two of a whole row', async () => {
    expect(await matches([row('x', 'Stock is a kind of broth.'), row('y', 'Sugar is sweet and oxygen is a gas.')], past)).toEqual([]);
  });

  it('leaves out what was set aside, for that row only', async () => {
    const found = await matches(rows, past, new Set([hideKey('q1', 'c'), hideKey('s1', 'a')]));
    expect(found.map((m) => m.past.id)).toEqual(['s1', 'w1']);
  });

  it('gives a row its best three at most, and nothing with nothing to go by', async () => {
    const many = ['one', 'two', 'three', 'four'].map((id) => ({ ...past[0], id }));
    expect((await matches([rows[1]], many)).length).toBe(3);
    expect(await matches(rows, [])).toEqual([]);
    expect(await matches([], past)).toEqual([]);
  });
});

describe("Doesn't apply", () => {
  it('is a file in .studio/prescreen/ that Undo takes away', async () => {
    const dir = await memFolder(`prescreen-${Math.random()}`);
    expect(await readHides(dir)).toEqual(new Set());
    const name = await addHide(dir, 'q1', 'c', 'Sam', new Date('2026-12-25T20:00:00.123Z'));
    expect(name).toMatch(/^20261225T200000123Z_\w+\.json$/);
    expect(await readHides(dir)).toEqual(new Set([hideKey('q1', 'c')]));
    await removeHide(dir, name);
    expect(await readHides(dir)).toEqual(new Set());
  });
});
