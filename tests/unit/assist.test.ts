import { describe, expect, it } from 'vitest';
import { GUIDE, SWAP_WORDS, codeOf, pack, readAnswer } from '../../src/lib/assist';
import { memFolder } from '../../src/lib/memfolder';
import type { Past } from '../../src/lib/prescreen';
import { addScreening, latestScreening, removeScreening } from '../../src/lib/screening';
import { blankRow, type Row } from '../../src/lib/script';

// WL-2f (Kiva's Go 2026-12-28): the text copied for a workplace-approved assistant, and its answer read back as
// flags. Kiva's rule: "NO WRITING", "suggestions sometimes": a swap of 8 words at most, never a rewritten row.
const row = (id: string, dialogue: string, onScreen = '', speaker = ''): Row => ({ ...blankRow(), id, dialogue, onScreen, speaker });
const rows = [row('r1', 'Plants make their own food.', 'A leaf in the sun.', 'Dr. Okafor'), row('r2', 'It is a **simple** recipe.', 'Stock footage of a kitchen.'), row('r3', '', '')];
const numbers = new Map(rows.map((r, i) => [r.id, i + 1]));
const past = (p: Partial<Past>): Past => ({ id: 'c1', title: 'A lesson', watch: 'words', whole: false, script: 'Soil', n: '4', path: '', fixed: '', row: '', ...p });
const lessons = [
  past({ id: 'sugg0001', title: 'Say “everyday”, not “simple”', watch: 'simple', fixed: 'everyday' }),
  past({ id: 'old00002', title: 'Shoot it ourselves before using stock', watch: 'Stock footage', path: 'Lessons/shoot' }),
];

describe('the text copied for an assistant', () => {
  const text = pack({ title: 'How Photosynthesis Works', rows, numbers, past: lessons, guide: '', names: false });

  it('carries the rows as plain words, the lessons by their codes, the brief and the no-writing rule', () => {
    expect(text).toContain('ROW 2\nDialogue: It is a simple recipe.\nOn screen: Stock footage of a kitchen.');
    expect(text).toContain('[L-g0001] Say “everyday”, not “simple”\n[L-00002] Shoot it ourselves before using stock (about the words “Stock footage”)');
    expect(text).toContain(GUIDE);
    expect(text).toContain(`a swap of at most ${SWAP_WORDS} words`);
    expect(text).toContain('Never rewrite a row and\nnever write new script text.');
    expect(text).not.toContain('ROW 3'); // an empty row says nothing
  });

  it("leaves the speakers' names out unless asked, and takes the team's own brief when there is one", () => {
    expect(text).not.toContain('Okafor');
    const named = pack({ title: 'T', rows, numbers, past: [], guide: 'Check the tone is warm.', names: true });
    expect(named).toContain('ROW 1 (Dr. Okafor)\n');
    expect(named).toContain('GUIDE\nCheck the tone is warm.');
    expect(named).not.toContain(GUIDE);
    expect(named).toContain('LESSONS\n(none saved yet)');
  });

  it('names a lesson the same way each time', () => {
    expect(codeOf(lessons[0])).toBe('L-g0001');
  });
});

describe('the answer read back', () => {
  const read = (text: string) => readAnswer(text, rows, numbers, lessons);

  it('reads flags in the asked form, with their lesson or the editor, and passes over anything else', () => {
    const got = read([
      'Sure! Here is what I found:', '',
      'ROW 2 | simple | The team says "everyday" for this. | everyday | L-g0001',
      '- **ROW 2** | "Stock footage" | Shoot it yourselves. | - | L-00002',
      'ROW 1 | Plants make their own food. | Two ideas in one row. | - | EDITOR',
      'Hope that helps.',
    ].join('\n'));
    expect(got).toEqual({
      notes: [
        { row: 'r2', words: 'simple', note: 'The team says "everyday" for this.', swap: 'everyday', lesson: 'Say “everyday”, not “simple”', path: '' },
        { row: 'r2', words: 'Stock footage', note: 'Shoot it yourselves.', swap: '', lesson: 'Shoot it ourselves before using stock', path: 'Lessons/shoot' },
        { row: 'r1', words: 'Plants make their own food.', note: 'Two ideas in one row.', swap: '', lesson: '', path: '' },
      ],
      swaps: 0, unread: 0,
    });
  });

  it('leaves out a swap over eight words (the flag stays): no rewritten row comes in', () => {
    const got = read('ROW 2 | simple | Too plain. | Photosynthesis is the everyday recipe every green plant follows daily | EDITOR\nROW 1 | food | Vague. | one two three four five six seven eight | EDITOR');
    expect(got.swaps).toBe(1);
    expect(got.notes.map((n) => n.swap)).toEqual(['', 'one two three four five six seven eight']);
  });

  it("doesn't read a row that isn't there, a flag with no note, or a note long enough to be writing", () => {
    const long = Array.from({ length: 61 }, () => 'word').join(' ');
    const got = read(`ROW 9 | x | No such row. | - | EDITOR\nROW 2 | simple |  | - | EDITOR\nROW 2 | simple | ${long} | - | EDITOR`);
    expect(got).toEqual({ notes: [], swaps: 0, unread: 3 });
  });

  it('keeps a flag whose words are not in the row as one on the whole row, and each flag once', () => {
    const got = read('ROW 2 | simplest | Not what the row says. | - | L-zzzzz\nROW 2 | simple | Not what the row says. | - | EDITOR');
    expect(got.notes).toEqual([{ row: 'r2', words: '', note: 'Not what the row says.', swap: '', lesson: '', path: '' }]);
  });

  it('reads everything as plain words: markup and links stay text', () => {
    const got = read('ROW 1 | food | <img src=x onerror=alert(1)> see [here](https://example.org) | <b>meals</b> | EDITOR');
    expect(got.notes[0].note).toBe('<img src=x onerror=alert(1)> see [here](https://example.org)');
    expect(got.notes[0].swap).toBe('<b>meals</b>');
  });
});

describe('the pasted answer in the folder', () => {
  it('is one file per answer; the newest is the one shown, and Undo takes it away', async () => {
    const dir = await memFolder(`screening-${Math.random()}`);
    const [first] = readAnswer('ROW 1 | food | Vague. | - | EDITOR', rows, numbers, lessons).notes;
    const [second] = readAnswer('ROW 2 | simple | Plain. | everyday | L-g0001', rows, numbers, lessons).notes;
    expect(await latestScreening(dir)).toEqual([]);
    await addScreening(dir, [first], 'Sam', new Date('2026-12-28T10:00:00.000Z'));
    const name = await addScreening(dir, [second], 'Sam', new Date('2026-12-28T10:05:00.000Z'));
    expect(await latestScreening(dir)).toEqual([{ ...second, id: `${name.slice(0, -5)}#0` }]);
    await removeScreening(dir, name);
    expect((await latestScreening(dir)).map((n) => n.note)).toEqual(['Vague.']);
  });
});
