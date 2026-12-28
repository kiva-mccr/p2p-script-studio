import { describe, expect, it } from 'vitest';
import { pack, readAnswer, type Aside, type Note } from '../../src/lib/assist';
import { readLesson } from '../../src/lib/lessonread';
import { lessonPage } from '../../src/lib/lessons';
import { memFolder } from '../../src/lib/memfolder';
import { howOf, judge, learntIn, threadOf, type Judged } from '../../src/lib/notelearn';
import { hideKey, pastOf } from '../../src/lib/prescreen';
import { addHide, readHides, type Hide } from '../../src/lib/prescreenhides';
import { addScreening } from '../../src/lib/screening';
import { blankRow, type Row } from '../../src/lib/script';

// WL-5 (Kiva's picks 2026-12-28): an assistant's notes teach as comments do: bookmarks and used swaps, and what was
// set aside with "Doesn't apply" isn't raised again, in any script.
const row = (id: string, dialogue: string, onScreen = ''): Row => ({ ...blankRow(), id, dialogue, onScreen });
const note = (p: Partial<Note>): Note => ({ row: 'r1', words: '', note: 'A note.', swap: '', lesson: '', path: '', ...p });
const plain = { ...note({ words: 'utilize', note: 'Too stiff.', swap: 'use' }), id: 'f#0' };
const end = (how?: Hide['how'], id = 'f#0'): Map<string, Hide> => new Map([[hideKey(id, 'r1'), { v: 1, lesson: id, row: 'r1', who: 'Ana', when: '2026-12-28T10:00:00.000Z', ...(how ? { how } : {}) }]]);
const how = (text: string, ends = new Map<string, Hide>()) => judge([plain], [row('r1', text)], ends)[0]?.how;

describe('how a note stands', () => {
  it('is open while its words are there, and resolved by the edit that takes them away', () => {
    expect(how('We utilize a pump.')).toBe('');
    expect(how('We run a pump.')).toBe('resolved');
    expect(how('We use a pump.')).toBe('used');
    expect(how('It stops because of us.')).toBe('resolved'); // "use" inside a longer word is not the swap
  });

  it('stays resolved by hand, is left out once set aside, and a used swap typed back is open again', () => {
    expect(how('We utilize a pump.', end('resolved'))).toBe('resolved');
    expect(how('We utilize a pump.', end())).toBeUndefined();
    expect(how('We utilize a pump.', end('used'))).toBe('');
    expect(how('We run a pump.', end('used'))).toBe('used'); // edited again since
    expect(judge([plain], [row('other', 'We utilize a pump.')], new Map())).toEqual([]);
  });

  it('counts a swap that keeps the old words as used only when it is there', () => {
    const f = note({ words: 'pump', swap: 'hand pump' });
    expect(howOf(f, row('r1', 'We use a hand pump.'))).toBe('used');
    expect(howOf(f, row('r1', 'We use a pump.'))).toBe('resolved');
  });
});

it("a note saved as a lesson is a page the wiki and the pre-screen read like a comment's", () => {
  const at = row('r1', 'We begin.', 'They utilize a pump.');
  const [open] = judge([plain], [at], new Map());
  const page = lessonPage({ lesson: 'Say it plainly', script: 'Wells', row: at, n: 1, t: threadOf(open, at, 'Sam'), saver: 'Sam', when: new Date(2026, 11, 28) });
  expect(page).toContain('**The assistant** suggested replacing “utilize” with “use” (On screen).');
  expect(page).toContain('Still open when it was saved.');
  expect(readLesson(page)).toMatchObject({ who: 'The assistant', quote: 'utilize', replace: 'use', text: 'Too stiff.' });
  expect(pastOf(page, 'Lessons/say-it-plainly')).toMatchObject({ id: 'f#0', title: 'Say it plainly', watch: 'utilize', fixed: 'use' });
  const whole: Judged = { ...note({ note: 'Two ideas.' }), id: 'f#1', how: 'resolved', gone: false, end: end('resolved', 'f#1').get(hideKey('f#1', 'r1')) };
  expect(lessonPage({ lesson: 'One idea', script: 'Wells', row: at, n: 1, t: threadOf(whole, at, 'Sam'), saver: 'Sam', when: new Date() })).toContain('Resolved by Ana, 2026-12-28.');
});

it('a script teaches its used swaps and what was set aside, from older answers too', async () => {
  const dir = await memFolder(`learn-${Math.random()}`);
  const old = (await addScreening(dir, [note({ words: 'utilize', swap: 'use' }), note({ words: 'wow', note: 'Too loud.' }), note({ note: 'Two ideas.' })], 'Sam', new Date('2026-12-28T10:00:00Z'))).slice(0, -5);
  await addScreening(dir, [], 'Sam', new Date('2026-12-28T11:00:00Z'));
  await addHide(dir, `${old}#0`, 'r1', 'Sam', new Date('2026-12-28T12:00:00Z'), 'used');
  await addHide(dir, `${old}#1`, 'r1', 'Sam', new Date('2026-12-28T12:00:01Z'));
  await addHide(dir, `${old}#2`, 'r1', 'Sam', new Date('2026-12-28T12:00:02Z'), 'resolved'); // teaches nothing by itself
  await addHide(dir, 'old00001', 'r1', 'Sam', new Date('2026-12-28T12:00:03Z')); // the app's own match
  await addHide(dir, `${old}#1`, 'r9', 'Sam', new Date('2026-12-28T12:00:04Z')); // a lesson saved from note 1, on another row
  const got = await learntIn(dir, 'Wells');
  expect(got.used).toMatchObject([{ id: `${old}#0`, title: 'Say “use”, not “utilize”', script: 'Wells' }]);
  expect(got.aside.map(({ row, words, note, lesson }) => [row, words, note, lesson])).toEqual([
    ['r1', 'wow', 'Too loud.', ''], ['r1', '', '', 'old00001'], ['r9', '', '', `${old}#1`],
  ]);
  // The newest decision about a card counts.
  await addHide(dir, `${old}#1`, 'r1', 'Ana', new Date('2026-12-28T13:00:00Z'), 'resolved');
  expect((await readHides(dir)).get(hideKey(`${old}#1`, 'r1'))).toMatchObject({ how: 'resolved', who: 'Ana' });
});

it('the copied text says what was set aside, and a chat pasted back reads none of it as flags', () => {
  const rows = [row('r1', 'Wow, we utilize a pump.'), row('r2', 'It runs.')];
  const numbers = new Map([['r1', 1], ['r2', 2]]);
  const past = [{ id: 'old00001', title: 'Show it', watch: 'pump', whole: false, script: 'Soil', n: '', path: '', fixed: '', row: '' }];
  const base = { title: 'Wells', rows, numbers, past, guide: '', names: false };
  const aside = (p: Partial<Aside>): Aside => ({ row: 'r1', words: '', note: 'Too loud.', lesson: '', ...p });
  const text = pack({
    ...base,
    aside: [aside({ words: 'wow' }), aside({ note: 'Two ideas.' }), aside({ words: 'edited away' }), aside({ row: 'gone' }), aside({ lesson: 'old00001', note: '' }), aside({ lesson: 'unknown', note: '' })],
    elsewhere: [aside({ words: 'boom', note: 'A | loud word.' })],
  });
  expect(text).toContain("Don't flag them again.\nOn “wow” in row 1: Too loud.\nOn the whole row in row 1: Two ideas.\n[L-00001] in row 1\n\nNOT A PROBLEM");
  expect(text).toContain('On “boom”: A / loud word.\n\nGUIDE');
  expect(text).not.toContain('edited away');
  expect(readAnswer(text, rows, numbers, past)).toEqual({ notes: [], swaps: 0, unread: 0 });
  expect(pack({ ...base, aside: [], elsewhere: [] })).toBe(pack(base)); // nothing set aside: the text as it was
});
