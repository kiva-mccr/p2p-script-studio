import { describe, expect, it } from 'vitest';
import type { Note, Thread } from '../../src/lib/comments';
import { memFolder } from '../../src/lib/memfolder';
import { BOOK, EXCEPTIONS, addTaken, applyChanges, bookPack, countsOf, endedIn, exceptionsOf, judgedIn, readChanges, removeTaken, takenIn, type Ended } from '../../src/lib/rulebook';
import { BUILT_IN } from '../../src/lib/ruleguide';
import { rulesOf } from '../../src/lib/screenpages';

// WL-6 (Kiva's picks and Go 2026-12-29): the team rulebook, learnt from every comment that ended. Made-up rules only.
const note = (o: Partial<Note>): Note => ({ v: 1, id: 'c1', kind: 'comment', who: 'Ana', when: '2026-12-01T10:00:00.000Z', ...o });
const thread = (o: Partial<Thread> & { comment: Note }): Thread => ({ replies: [], resolved: true, ...o });
const page = (text: string) => ({ path: 'team-rulebook', title: BOOK, text });
const book = `# ${BOOK}

Intro words.

- Cut filler words. _(raised 3 · set aside 1)_
  Not when: a quote
- Name who says so.
`;

describe('what ended', () => {
  it('takes resolved comments and decided suggestions, with the row as it was and the replies, never who', () => {
    const all = [
      thread({ comment: note({ id: 'a', quote: 'basically', text: 'Cut it.', line: 'It basically | works.' }), replies: [note({ id: 'r', kind: 'reply', text: 'Done' })] }),
      thread({ comment: note({ id: 'b', kind: 'suggestion', quote: 'we', replace: 'you' }), decision: 'rejected', done: '2026-12-02T00:00:00.000Z' }),
      thread({ comment: note({ id: 'c', text: 'Still open' }), resolved: false }),
      thread({ comment: note({ id: 'd', text: 'Gone' }), deleted: true }),
      thread({ comment: note({ id: 'e', text: '', cells: { dialogue: 'Hi', on_screen: '' } }) }),
    ];
    const ended = endedIn(all, 'Clouds');
    expect(ended.map((e) => [e.id, e.how, e.was, e.replies])).toEqual([['a', 'resolved', 'It basically / works.', ['Done']], ['b', 'rejected', '', []]]);
    expect(JSON.stringify(ended)).not.toContain('Ana');
  });
});

describe('the copied text', () => {
  const rules = rulesOf(page(book)).rules;
  const ended: Ended[] = [{ id: 'a', script: 'Clouds', quote: 'basically', was: 'It basically works.', text: 'Cut it.', how: 'accepted', replace: '', replies: ['Yes'], when: '' }];

  it('reads the rules without their counts, so a rule keeps its code from one update to the next', () => {
    expect(rules.map((r) => r.text)).toEqual(['Cut filler words. Not when: a quote', 'Name who says so.']);
    expect(rulesOf(page(book.replace('(raised 3 · set aside 1)', '(raised 9 · set aside 4)'))).rules[0].code).toBe(rules[0].code);
  });

  it('numbers the comments, gives each rule its code and counts, and what was set aside', () => {
    const text = bookPack({ guide: BUILT_IN, rules, counts: new Map([[rules[0].code, { raised: 3, aside: 1 }]]), aside: [{ row: 'r', words: 'wow', note: 'Too loud', lesson: '' }], ended });
    expect(text).toContain(`[${rules[0].code}] Cut filler words. Not when: a quote (raised 3, set aside 1)`);
    expect(text).toContain(`[${rules[1].code}] Name who says so.\n`);
    expect(text).toContain('- On “wow”: Too loud');
    expect(text).toContain('C1. In “Clouds”, on “basically” in: “It basically works.”\n   Comment: Cut it.\n   Suggested: “” in place of “basically”\n   Ended: suggestion accepted. Replies: “Yes”');
    expect(bookPack({ guide: BUILT_IN, rules: [], counts: new Map(), aside: [], ended })).toContain('RULEBOOK (with how often the assistant raised each rule, and how often that was set aside)\n(none yet)');
  });

  it('reads the answer as plain lines: new rules, changes to rules there, and nothing else', () => {
    const answer = [
      'Sure! Here are the changes:',
      'NEW | Leave exclamation marks out of dialogue. | a quote | C1',
      `**CHANGE** | ${rules[1].code} | Name who says so, not "experts". | - | C1 C9`,
      'CHANGE | L-zzzzz | No such rule. | - | C1',
      'NEW | No comment named. | - | -',
      `NEW | ${'word '.repeat(41)} | - | C1`,
      'NEW | Give every chart a title that says its point. | - | C2 C9',
      'NEW | Leave exclamation marks out of dialogue. | a quote | C1',
    ].join('\n');
    const read = readChanges(answer, rules, 1);
    expect(read.changes).toEqual([
      { kind: 'new', code: '', was: '', rule: 'Leave exclamation marks out of dialogue.', not: 'a quote', from: [1] },
      { kind: 'change', code: rules[1].code, was: 'Name who says so.', rule: 'Name who says so, not "experts".', not: '', from: [1] },
    ]);
    expect(read.unread).toBe(3);
  });

  // WL-8 (Kiva, 2026-12-30): some assistants give everything as one block; only its first change was read.
  it('reads an answer given as one block, and one with some line breaks, as it reads separate lines', () => {
    const code = rules[1].code;
    const lines = [
      'NEW | Give every chart a title. | - | C1 C4', `CHANGE | ${code} | Name the source. | a quote | C2`,
      '**NEW** | Label what is NEW on a map. | - | C3', '- NEW | Spell out short forms. | - | C5',
    ];
    const want = readChanges(lines.join('\n'), rules, 5);
    expect(want.changes.map((c) => c.from)).toEqual([[1, 4], [2], [3], [5]]);
    for (const gap of [' ', '', '  1. ', ' | ', '; ']) expect(readChanges(lines.join(gap), rules, 5), `between: "${gap}"`).toEqual(want);
    expect(readChanges(`Here are the changes: ${lines.slice(0, 2).join(' ')}\n${lines.slice(2).join(' ')} Hope that helps.`, rules, 5)).toEqual(want);
  });

  it('keeps a rule that says "new" whole, and counts a change with no comment in a block as unread', () => {
    const read = (text: string) => readChanges(text, [], 3);
    expect(read('NEW | Say which words are new | - | C1 NEW | Mark a word that is NEW | - | C2').changes.map((c) => c.rule)).toEqual(['Say which words are new', 'Mark a word that is NEW']);
    const got = read('NEW | Warmer colours. | - NEW | Name the place. | - | C3');
    expect([got.changes.map((c) => c.rule), got.unread]).toEqual([['Name the place.'], 1]);
  });
});

describe('saving', () => {
  const rules = rulesOf(page(book)).rules;
  it('changes the rule in place, adds new ones at the end and writes each rule its counts', () => {
    const out = applyChanges(book, [
      { kind: 'change', code: rules[1].code, was: '', rule: 'Name who says so, not "experts".', not: 'a quote', from: [1] },
      { kind: 'new', code: '', was: '', rule: 'No exclamation marks.', not: '', from: [1] },
    ], new Map([[rules[0].code, { raised: 4, aside: 1 }], [rules[1].code, { raised: 2, aside: 0 }]]));
    expect(out).toBe(`# ${BOOK}

Intro words.

- Cut filler words. _(raised 4 · set aside 1)_
  Not when: a quote
- Name who says so, not "experts". _(raised 2 · set aside 0)_
  Not when: a quote
- No exclamation marks.
`);
  });

  it('starts the page when there is none, and adds a change it can no longer find as a new rule', () => {
    const out = applyChanges(null, [{ kind: 'change', code: 'L-gone1', was: 'x', rule: 'Kept anyway.', not: '', from: [1] }], new Map());
    expect(out.startsWith(`# ${BOOK}\n\n`)).toBe(true);
    expect(out.endsWith('\n\n- Kept anyway.\n')).toBe(true);
    expect(rulesOf(page(out)).rules.map((r) => r.text)).toEqual(['Kept anyway.']);
  });

  it('matches counts to rules by their words', () => {
    expect(countsOf(rules, new Map([['Name who says so.', { raised: 1, aside: 1 }]]))).toEqual(new Map([[rules[1].code, { raised: 1, aside: 1 }]]));
  });

  it('remembers which comments were taken in, for everyone in the folder, until Undo', async () => {
    const root = await memFolder('team');
    const name = await addTaken(root, { comments: ['a', 'b'] }, 'Sam');
    await addTaken(root, { comments: ['c'] }, 'Ana');
    expect((await takenIn(root)).comments).toEqual(new Set(['a', 'b', 'c']));
    await removeTaken(root, name);
    expect((await takenIn(root)).comments).toEqual(new Set(['c']));
  });
});

describe('the fresh-eyes review’s finds', () => {
  it('never copies the speaker’s name or the files of a row', () => {
    const all = [
      thread({ comment: note({ id: 'a', text: 'Too long.', cells: { speaker: 'Narrator Zed', dialogue: 'Hello there', on_screen: 'Title', files: 'clip.mp4' } }) }),
      thread({ comment: note({ id: 'b', text: 'Wrong clip.', field: 'files', line: 'secret-path.mp4' }) }),
    ];
    const text = JSON.stringify(endedIn(all, 'Clouds'));
    expect(text).toContain('Hello there / Title');
    for (const left of ['Narrator Zed', 'clip.mp4', 'secret-path']) expect(text).not.toContain(left);
  });

  it('keeps a quote mark inside a rule, and strips only marks that wrap the whole field', () => {
    const { changes } = readChanges('NEW | Never write "basically" | - | C1\nNEW | **“Say what it shows.”** | - | C1', [], 1);
    expect(changes.map((c) => c.rule)).toEqual(['Never write "basically"', 'Say what it shows.']);
  });

  it('finds a rule under a lead-in line by the code screening gives it, and one that goes on unindented', () => {
    const lead = `# ${BOOK}\n\nIn dialogue:\n- Cut filler words.\n- Name who says so\nwhen quoting.\n`;
    const [a, b] = rulesOf(page(lead)).rules;
    const changes = [
      { kind: 'change' as const, code: a.code, was: a.text, rule: 'Cut every filler word.', not: '', from: [1] },
      { kind: 'change' as const, code: b.code, was: b.text, rule: 'Name the source.', not: '', from: [1] },
    ];
    const out = applyChanges(lead, changes, new Map([[a.code, { raised: 2, aside: 0 }]]));
    expect(out).toBe(`# ${BOOK}\n\nIn dialogue:\n- Cut every filler word. _(raised 2 · set aside 0)_\n- Name the source.\n`);
  });
});

it('takes what was said to apply or not into the update when there is a reason, never who (WL-7)', () => {
  const rules = rulesOf(page(book)).rules;
  const hide = (o: object) => ({ v: 1 as const, lesson: 'f#0', row: 'r1', who: 'Ana', when: '2026-12-29T10:00:00.000Z', ...o });
  const flag = { id: 'f#0', row: 'r1', words: 'basically', note: 'Filler.', swap: '', lesson: rules[0].text, path: 'team-rulebook' };
  const applies = hide({ lesson: 'c9', row: 'r2', how: 'applies', why: 'Seen before', title: 'Show it', words: 'pump' });
  const got = judgedIn([
    hide({ why: 'It is a | quote' }), hide({ row: 'r3' }), hide({ row: 'r4', how: 'resolved' }), { ...applies, applied: applies },
  ], new Map([['f#0', flag]]), 'Clouds');
  expect(got.map((e) => [e.how, e.rule, e.replies])).toEqual([['aside', rules[0].text, ['It is a / quote']], ['applies', 'Show it', ['Seen before']]]);
  const text = bookPack({ guide: BUILT_IN, rules, counts: new Map([[rules[0].code, { raised: 4, aside: 1, applied: 2 }]]), aside: [{ row: 'r1', words: 'basically', note: 'Filler.', lesson: '', why: 'x' }, { row: 'r1', words: '', note: '', lesson: 'c9' }], ended: got });
  expect(text).toContain('(raised 4, said to apply 2, set aside 1)');
  expect(text).toContain(`C1. In “Clouds”, on “basically”\n   The assistant's note: Filler.\n   By the rule [${rules[0].code}]\n   Ended: a person said it doesn't apply. Why: It is a / quote`);
  expect(text).not.toContain('SET ASIDE:'); // it is review C1, not said twice
  expect(text).not.toContain('Ana');
});

it("lists the exceptions the rulebook's rules already have, each once, beside the common ones (WL-9)", () => {
  const { rules } = rulesOf(page(`# ${BOOK}\n\n- Cut filler.\n  Not when: the row ends the film _(raised 2 · set aside 1)_\n- Say you.\n  Not when: The row ends the film\n- Name it.\n- No shouting.\n  Not when: ${EXCEPTIONS[0]}\n`));
  expect(exceptionsOf(rules)).toEqual(['The row ends the film']);
});
