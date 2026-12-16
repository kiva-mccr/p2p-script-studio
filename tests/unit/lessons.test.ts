import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { commentOf, ended, lessonPage, outcome, saveLesson, savedLessons, type Lesson } from '../../src/lib/lessons';
import { blankRow } from '../../src/lib/script';
import type { Note, Thread } from '../../src/lib/comments';
import { listPages } from '../../src/lib/wiki';

// WL-1: a comment saved as a lesson, one wiki page each in wiki/Lessons/ (Kiva's pick A, 2026-12-11).
const note = (n: Partial<Note>): Note => ({ v: 1, id: 'c1', kind: 'comment', who: 'Ana', when: '2026-11-09T14:30:00.000Z', ...n });
const suggestion: Thread = {
  comment: note({ kind: 'suggestion', row: 'r2', field: 'dialogue', quote: 'simple', replace: 'everyday', text: 'Students hear "simple" as "easy".' }),
  replies: [note({ id: 'r1', kind: 'reply', who: 'Sam', text: 'Agreed.\nGood catch.' }), note({ id: 'r9', kind: 'reply', text: 'gone', deleted: true } as Partial<Note>)],
  resolved: true, decision: 'accepted', by: 'Kiva', done: '2026-11-10T09:00:00.000Z',
};
const row = { ...blankRow(), id: 'r2', dialogue: 'It needs three **simple** ingredients [@leaves].', onScreen: 'Sun, water drop and CO2 icons', files: ['assets/icons.svg'] };
const lesson = (t: Thread, more: Partial<Lesson> = {}): Lesson => ({
  lesson: 'Say "everyday", not "simple": students hear simple as easy.', script: 'How Photosynthesis Works', row, n: 2, t,
  saver: 'Kiva', when: new Date('2026-12-11T19:00:00Z'), ...more,
});

describe('a lesson page', () => {
  it('holds the lesson, the row as shown, the comment, the replies and how it ended', () => {
    const page = lessonPage(lesson(suggestion));
    expect(page).toContain('---\nlesson: Say "everyday", not "simple": students hear simple as easy.\ncomment: c1\nkind: suggestion\n');
    expect(page).toContain('row: 2\nfield: Dialogue\nfrom: Ana\noutcome: accepted\ndecided-by: Kiva\ndecided: 2026-11-10\nsaved-by: Kiva\nsaved: 2026-12-11\n---');
    expect(page).toContain('# Say "everyday", not "simple"');
    // Citations out, formatting kept (lib/shown.md).
    expect(page).toContain('- **Dialogue:** It needs three **simple** ingredients.');
    expect(page).toContain('- **Images & files:** icons.svg');
    expect(page).toContain('**Ana** suggested replacing “simple” with “everyday” (Dialogue).');
    expect(page).toContain('> Students hear "simple" as "easy".');
    expect(page).toContain('- **Sam:** Agreed. Good catch.');
    expect(page).not.toContain('gone');
    expect(page).toContain('## How it ended\n\nAccepted by Kiva, 2026-11-10.');
  });

  it('says a comment was still open, on hold, or resolved by a save', () => {
    const open: Thread = { comment: note({ text: 'Too fast?' }), replies: [], resolved: false };
    expect(outcome(open).word).toBe('open');
    expect(outcome({ ...open, held: { who: 'Sam', when: '' } }).word).toBe('on hold');
    const gone = note({ kind: 'resolve', why: 'deleted', was: 'Old words', who: 'Sam' } as Partial<Note>);
    expect(outcome({ ...open, resolved: true, by: 'Sam', gone }).said).toBe('Resolved when Sam deleted the row.');
    const page = lessonPage(lesson({ ...open, resolved: true, by: 'Sam', gone }, { row: null, n: 0 }));
    expect(page).toContain('row: deleted');
    expect(page).toContain('- **As it was:** Old words');
  });

  it('is saved as its own page, never over another, and is found again by its comment', async () => {
    const root = await memFolder(`lessons-${Math.random()}`);
    expect((await savedLessons(root)).size).toBe(0);
    const first = await saveLesson(root, lesson(suggestion));
    const second = await saveLesson(root, lesson({ ...suggestion, comment: { ...suggestion.comment, id: 'c2' } }));
    expect(first).toBe('Lessons/say-everyday-not-simple-students-hear-si');
    expect(second).toBe(`${first}-2`);
    expect(Object.fromEntries(await savedLessons(root))).toEqual({ c1: first, c2: second });
    // An ordinary wiki page, titled by the lesson.
    const pages = await listPages(root);
    expect(pages.map((p) => p.path).sort()).toEqual([first, second]);
    expect(pages[0].title).toBe('Say "everyday", not "simple": students hear simple as easy.');
    expect(commentOf(pages.find((p) => p.path === second)!.text)).toBe('c2');
    expect(commentOf('# Any page\n')).toBe('');
  });
});

describe('which comments are saved', () => {
  it('follows the folder: a page taken away makes the bookmark plain again, one saved during a read stays', async () => {
    const { lessonKit, readLessons } = await import('../../src/lib/lessons.svelte');
    const root = await memFolder(`lessons-read-${Math.random()}`);
    const kit = () => lessonKit(root, 'How Photosynthesis Works', 'Kiva', suggestion, [row], 2);
    await readLessons(root);
    expect(kit().saved).toBe('');
    // Saved while a read is under way: the read, which began before, doesn't take it away.
    const reading = readLessons(root);
    expect(await kit().save('One idea per row')).toBe(true);
    await reading;
    expect(kit().saved).toBe('Lessons/one-idea-per-row');
    const lessons = await (await root.getDirectoryHandle('wiki')).getDirectoryHandle('Lessons');
    await lessons.removeEntry('one-idea-per-row.md');
    await readLessons(root);
    expect(kit().saved).toBe('');
  });
});

describe('a lesson saved while open (CM-6)', () => {
  const open: Thread = { comment: note({ text: 'Too fast?' }), replies: [], resolved: false };
  const page = lessonPage(lesson(open));
  it('fills in how it ended once the comment ends, and only then', () => {
    expect(page).toContain('outcome: open');
    expect(ended(page, open)).toBeNull();
    expect(ended(page, { ...open, held: { who: 'Sam', when: '' } })).toBeNull();
    const done = ended(page, { ...open, resolved: true, by: 'Sam', done: '2026-12-16T10:00:00.000Z' })!;
    expect(done).toContain('outcome: resolved\n');
    expect(done).toContain('decided-by: Sam\ndecided: 2026-12-16\n');
    expect(done).toContain('## How it ended\n\nResolved by Sam, 2026-12-16.\n');
    expect(done).not.toContain('Still open');
    expect(ended(done, { ...open, resolved: true, by: 'Sam' })).toBeNull(); // already says how it ended
  });
  it('says what replaced the words', () => {
    const gone = note({ kind: 'resolve', why: 'replaced', was: 'tiny factory', now: 'food factory', who: 'Sam' } as Partial<Note>);
    expect(outcome({ ...open, resolved: true, by: 'Sam', gone }).said).toBe('Resolved when the words were replaced: “tiny factory” → “food factory”.');
  });
});
