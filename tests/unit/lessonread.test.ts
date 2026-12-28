import { describe, expect, it } from 'vitest';
import { lessonPage, type Lesson } from '../../src/lib/lessons';
import { dayIn, lessonFrom, lessonsOf, marksIn, readLesson } from '../../src/lib/lessonread';
import { blankRow } from '../../src/lib/script';
import type { Note, Thread } from '../../src/lib/comments';

// WL-3: a lesson's page read back into the parts `lessonPage` wrote.
const note = (n: Partial<Note>): Note => ({ v: 1, id: 'c1', kind: 'comment', who: 'Ana', when: '2026-11-09T14:30:00.000Z', field: 'dialogue', ...n });
const row = { ...blankRow(), id: 'r2', speaker: 'Leo', dialogue: 'It needs three **simple** things.', onScreen: 'Sun', files: ['assets/icons.svg'] };
const page = (t: Partial<Thread> & { comment: Note }, more: Partial<Lesson> = {}) => lessonPage({
  lesson: 'One idea per row', script: 'Leaves', row, n: 2, t: { replies: [], resolved: false, ...t }, saver: 'Kiva', when: new Date(2026, 11, 11, 12), ...more });

describe('readLesson', () => {
  it('reads back a comment with its row, replies and end', () => {
    const got = readLesson(page({
      comment: note({ quote: 'simple things', text: 'Which **ones**?\n\n> as said\nSay so.', files: [{ name: 'a.png', path: 'x' }] } as Partial<Note>),
      replies: [note({ id: 'r1', kind: 'reply', who: 'Sam', text: 'Agreed.\nDone.' })], resolved: true, by: 'Sam', done: new Date(2026, 11, 10, 12).toISOString(),
    }))!;
    expect(got).toMatchObject({ script: 'Leaves', n: '2', saved: '2026-12-11', field: 'Dialogue', who: 'Ana', quote: 'simple things', replace: null,
      text: 'Which **ones**?\n\n> as said\nSay so.', files: 'a.png', replies: [{ who: 'Sam', text: 'Agreed. Done.' }], ended: 'Resolved by Sam, 2026-12-10.', more: '' });
    expect(got.row.map((f) => f.name)).toEqual(['Speaker', 'Dialogue', 'On screen', 'Images & files']);
  });

  it('reads a suggestion, a comment on the whole row, on the timeline and on a deleted row', () => {
    expect(readLesson(page({ comment: note({ kind: 'suggestion', quote: 'simple', replace: 'plain' }) }))).toMatchObject({ quote: 'simple', replace: 'plain', text: '' });
    expect(readLesson(page({ comment: note({ text: 'Too fast?' }) }))).toMatchObject({ who: 'Ana', quote: '', text: 'Too fast?', ended: 'Still open when it was saved.' });
    expect(readLesson(page({ comment: note({ on: 'timeline', text: 'Late.' } as Partial<Note>) }))).toMatchObject({ field: 'timeline', text: 'Late.' });
    expect(readLesson(page({ comment: note({ text: 'Why?' }) }, { row: null, n: 0 }))).toMatchObject({ n: '', row: [] });
  });

  it('keeps a section someone added, and leaves a page it cannot show whole to the text box', () => {
    const plain = page({ comment: note({ text: 'Too fast?' }) });
    expect(readLesson(`${plain}\n## Notes\n\nKiva added this.\n`)!.more).toBe('## Notes\n\nKiva added this.');
    // Words typed after how it ended are theirs, not part of the sentence; a field written twice is not our shape.
    expect(readLesson(`${plain}\n- first\n\n![[d.png]]\n`)).toMatchObject({ ended: 'Still open when it was saved.', more: '- first\n\n![[d.png]]' });
    expect(readLesson(plain.replace('- **On screen:**', '- **Dialogue:**'))).toBeNull();
    expect(readLesson(plain.replace('## The comment\n', '## The comment\n\nA line of my own.\n'))).toBeNull();
    expect(readLesson(plain.replace('- **On screen:**', 'Typed over:'))).toBeNull();
    expect(readLesson(plain.replace('# One idea per row\n', '# One idea per row\n\nWords under the title.\n'))).toBeNull();
    expect(readLesson(plain.replace('comment: c1\n', ''))).toBeNull();
    expect(readLesson('# Style guide\n')).toBeNull();
  });
});

describe('the wiki list of lessons', () => {
  it('marks the commented words, and says where a lesson is from and when', () => {
    expect(marksIn('It needs three **simple** things.', 'simple things')).toEqual(['It needs three ', 'simple things', '.']);
    // Formatting and equations around the words stay; an equation is never cut or shown as its code.
    expect(marksIn('The **area** is $\\frac{1}{2}bh$ here', 'here')).toEqual(['The **area** is $\\frac{1}{2}bh$ ', 'here', '']);
    expect(marksIn('The area is $x + y$ here', 'x')).toBeNull();
    expect(marksIn('It needs three things.', 'simple')).toBeNull();
    expect(marksIn('It needs three things.', '')).toBeNull();
    const now = new Date(2026, 11, 28);
    expect(lessonFrom(page({ comment: note({}) }), now)).toEqual({ script: 'Leaves', rest: ', row 2 · Dec 11' });
    expect(lessonFrom('# By hand\n', now)).toEqual({ script: '', rest: '' });
    expect(dayIn('Resolved by Ana, 2025-01-05.', now)).toBe('Resolved by Ana, Jan 5, 2025.');
  });

  it('puts the last saved first, whatever wrote the file since', () => {
    const at = (path: string, saved: string, edited: number) => ({ path, title: path, text: `---\nsaved: ${saved}\n---\n`, edited });
    expect(lessonsOf([at('Lessons/a', '2026-12-01', 9), at('Lessons/b', '2026-12-20', 1), at('Guides/c', '2026-12-28', 9), at('Lessons/d', '2026-12-20', 5)]).map((p) => p.path))
      .toEqual(['Lessons/d', 'Lessons/b', 'Lessons/a']);
  });
});
