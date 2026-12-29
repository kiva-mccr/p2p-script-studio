import { describe, expect, it } from 'vitest';
import { pack, readAnswer, type Aside, type Note } from '../../src/lib/assist';
import { readLesson } from '../../src/lib/lessonread';
import { lessonPage } from '../../src/lib/lessons';
import { memFolder } from '../../src/lib/memfolder';
import { judge, keepUsed, learntIn, threadOf, type Judged } from '../../src/lib/notelearn';
import { hideKey, pastOf } from '../../src/lib/prescreen';
import { addHide, readHides, removeHide, type Hide } from '../../src/lib/prescreenhides';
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

  it('never counts a swap as used while the flagged words stand, however alike they are', () => {
    const stands = (words: string, swap: string, text: string) => judge([{ ...note({ words, swap }), id: 'f#0' }], [row('r1', text)], new Map())[0].how;
    expect(stands('pump', 'the pump', 'Turn on the pump.')).toBe('');
    expect(stands('internet', 'Internet', 'The internet is big.')).toBe('');
    expect(stands('art', 'drawing', 'The drawing starts here.')).toBe('used'); // "art" only inside "starts"
  });
});

it("a note saved as a lesson is a page the wiki and the pre-screen read like a comment's", () => {
  const at = row('r1', 'We begin.', 'They utilize a pump.');
  const [open] = judge([plain], [at], new Map());
  const page = lessonPage({ lesson: 'Say it plainly', script: 'Wells', row: at, n: 1, t: threadOf(open, at), saver: 'Sam', when: new Date(2026, 11, 28) });
  expect(page).toContain('**The assistant** suggested replacing “utilize” with “use” (On screen).');
  expect(page).toContain('Still open when it was saved.');
  expect(readLesson(page)).toMatchObject({ who: 'The assistant', quote: 'utilize', replace: 'use', text: 'Too stiff.' });
  expect(pastOf(page, 'Lessons/say-it-plainly')).toMatchObject({ id: 'f#0', title: 'Say it plainly', watch: 'utilize', fixed: 'use' });
  const whole: Judged = { ...note({ note: 'Two ideas.' }), id: 'f#1', how: 'resolved', gone: false, end: end('resolved', 'f#1').get(hideKey('f#1', 'r1')) };
  expect(lessonPage({ lesson: 'One idea', script: 'Wells', row: at, n: 1, t: threadOf(whole, at), saver: 'Sam', when: new Date() })).toContain('Resolved by Ana, 2026-12-28.');
  // Resolved by an edit: no name, since only whose computer saw it is known.
  const [edited] = judge([plain], [row('r1', 'They use a pump.')], new Map());
  const after = lessonPage({ lesson: 'L', script: 'Wells', row: at, n: 1, t: threadOf(edited, at), saver: 'Sam', when: new Date() });
  expect(after).toContain('Resolved when the words were replaced: “utilize” → “use”.');
  expect(after).not.toContain('decided-by');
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
  await removeHide(dir, `${old}#1`, 'r1', 'resolved'); // its Undo: the decision before it counts again
  expect((await readHides(dir)).get(hideKey(`${old}#1`, 'r1'))?.how).toBeUndefined();
  expect((await readHides(dir)).size).toBe(5);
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

it('a used swap is kept before its answer is replaced, once', async () => {
  const dir = await memFolder(`keep-${Math.random()}`);
  await addScreening(dir, [note({ words: 'utilize', swap: 'use' }), note({ words: 'pump', note: 'Which?' })], 'Sam');
  await keepUsed(dir, [row('r1', 'We use a well.')], 'Sam');
  await keepUsed(dir, [row('r1', 'We use a well.')], 'Sam');
  expect([...(await readHides(dir)).values()].map((h) => h.how)).toEqual(['used']);
  expect((await learntIn(dir, 'Wells')).used).toHaveLength(1);
});

it('a note said to apply stays open with its reason, resolved or not, until it is set aside (WL-7)', async () => {
  const dir = await memFolder(`applies-${Math.random()}`);
  const file = (await addScreening(dir, [note({ words: 'utilize', note: 'Too stiff.' })], 'Ana', new Date('2026-12-29T10:00:00Z'))).slice(0, -5);
  const id = `${file}#0`;
  const at = (n: number) => new Date(`2026-12-29T11:00:0${n}Z`);
  const stand = async (text: string) => judge([{ ...note({ words: 'utilize', note: 'Too stiff.' }), id }], [row('r1', text)], await readHides(dir))[0];
  await addHide(dir, id, 'r1', 'Sam', at(0), 'applies');
  await addHide(dir, id, 'r1', 'Sam', at(1), 'applies', { why: 'Again' });
  expect(await stand('We utilize it.')).toMatchObject({ how: '', applied: { why: 'Again' } });
  expect((await stand('We utilize it.')).end).toBeUndefined();
  expect((await stand('We run it.')).how).toBe('resolved'); // fixed
  await addHide(dir, id, 'r1', 'Ben', new Date('2026-12-29T11:00:01.500Z'), 'applies'); // a colleague, with no reason: Sam's stays
  expect((await stand('We utilize it.')).applied?.why).toBe('Again');
  await addHide(dir, id, 'r1', 'Sam', at(2), 'resolved');
  expect(await stand('We utilize it.')).toMatchObject({ how: 'resolved', applied: { why: 'Again' } });
  expect((await learntIn(dir, 'Wells')).applied).toMatchObject([{ words: 'utilize', note: 'Too stiff.', why: 'Again', done: true }]);
  await addHide(dir, 'old1', 'r2', 'Sam', at(3), undefined, { why: 'A quote', title: 'Cut filler', words: 'well' });
  await addHide(dir, id, 'r1', 'Sam', at(4)); // changed their mind
  expect(await stand('We utilize it.')).toBeUndefined();
  const learnt = await learntIn(dir, 'Wells');
  expect(learnt.applied).toEqual([]);
  expect(learnt.aside).toMatchObject([{ note: 'Too stiff.', why: '' }, { lesson: 'old1', note: 'Cut filler', words: 'well', why: 'A quote' }]);
});
