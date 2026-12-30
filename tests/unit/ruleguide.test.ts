import { describe, expect, it, vi } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { MOST, addTaken, bookPack, readChanges, removeTaken, takenIn, updatePage, type Ended, type Picked, type RulePick } from '../../src/lib/rulebook';
import { BUILT_IN, applyGuide, guidePack, guideRules, guideText, oftenAside, sendingOf } from '../../src/lib/ruleguide';
import { RULES_PAGE, pickable, rulesOf } from '../../src/lib/screenpages';
import { readPage, writePage } from '../../src/lib/wiki';

// WL-10 (Kiva's picks and Go 2026-12-30): what people kept or turned down improves how rules are written.
const pick = (o: Partial<RulePick>): RulePick => ({ kind: 'new', was: '', rule: 'Warmer colours.', not: '', from: ['a'], kept: false, ...o });
const ended: Ended = { id: 'a', script: 'Clouds', quote: 'grey', was: '', text: 'Warmer, please.', how: 'resolved', replace: '', replies: [], when: '' };

describe('the instructions', () => {
  it('are the built-in ones until the page has its own, also after Undo left its title alone', () => {
    for (const text of [null, `# ${RULES_PAGE}\n`]) expect(guideRules(text).map((r) => r.text)).toEqual(BUILT_IN);
    const own = `# ${RULES_PAGE}\n\n- Keep it short.\n`;
    expect(guideText(own)).toBe(own);
    expect(guideText(guideText(null))).toBe(guideText(null));
  });

  it('are written to a new page whole, with the change in its place', () => {
    const [first] = guideRules(null);
    const out = applyGuide(null, [
      { kind: 'change', code: first.code, was: first.text, rule: 'Word it narrowly.', not: '', from: [1] },
      { kind: 'new', code: '', was: '', rule: 'No rule about looks from one comment.', not: '', from: [2] },
    ]);
    expect(rulesOf({ path: '', title: RULES_PAGE, text: out }).rules.map((r) => r.text)).toEqual(['Word it narrowly.', ...BUILT_IN.slice(1), 'No rule about looks from one comment.']);
  });

  it('go in the rulebook’s copy, and the page is never offered as rules for a script', () => {
    expect(bookPack({ guide: ['Keep it short.'], rules: [], counts: new Map(), aside: [], ended: [ended] })).toContain('HOW THIS TEAM WANTS RULES WRITTEN\n- Keep it short.\n');
    const page = (path: string, title: string) => ({ path, title, text: `# ${title}\n`, edited: 0 });
    expect(pickable([page('rules-for-the-rules', RULES_PAGE), page('style', 'Style guide')], []).map((p) => p.path)).toEqual(['style']);
  });
});

describe('the copy and its answer', () => {
  it('says what was suggested, from what, and what the person did with it', () => {
    const rule = rulesOf({ path: '', title: 'x', text: '- Spell out numbers.' }).rules[0];
    const text = guidePack({
      rules: guideRules(null), ended: new Map([['a', ended]]), aside: [{ rule, count: { raised: 5, aside: 4 } }],
      picks: [pick({ why: 'One | taste' }), pick({ rule: 'Title charts.', kept: true, saved: { rule: 'Give a chart a title.', not: 'a map' }, from: ['a', 'gone'] }), pick({ kind: 'change', was: 'Say you.', rule: 'Say “you”.', kept: true })],
    });
    expect(text).toContain('P1. Suggested a new rule: “Warmer colours.”\n   From 1 comment: on “grey”: Warmer, please. (resolved)\n   The person turned it down. Why: One / taste');
    expect(text).toContain('   From 2 comments: on “grey”: Warmer, please. (resolved)\n   The person reworded it to “Give a chart a title.” (not when: a map) and kept it.');
    expect(text).toContain('P3. Suggested a change to “Say you.”: “Say “you”.”');
    expect(text).toContain('P4. A saved rule: “Spell out numbers.”\n   Raised on scripts 5 times, and people said 4 of those times');
    // The whole copy pasted back is no answer.
    expect(readChanges(text, guideRules(null), 4, 'P').changes).toEqual([]);
  });

  it('is read by the picks’ numbers, never the comments’', () => {
    const got = readChanges('NEW | Keep it short. | - | P1 P9 NEW | Not this. | - | C1', [], 2, 'P');
    expect([got.changes.map((c) => [c.rule, c.from]), got.unread]).toEqual([[['Keep it short.', [1]]], 1]);
  });

  it('gives a saved rule only when people set it aside at least twice and at least half the time', () => {
    const rules = rulesOf({ path: '', title: 'x', text: '- One.\n- Two.\n- Three.' }).rules;
    const counts = new Map([[rules[0].code, { raised: 4, aside: 2 }], [rules[1].code, { raised: 1, aside: 1 }], [rules[2].code, { raised: 9, aside: 3 }]]);
    expect(oftenAside(rules, counts).map((a) => a.rule.text)).toEqual(['One.']);
  });
});

describe('the picks kept', () => {
  it('wait until they are learnt from, and come back with Undo', async () => {
    const root = await memFolder('team');
    const one = await addTaken(root, { comments: ['a'], picks: [pick({})] }, 'Sam', new Date('2026-12-30T10:00:00Z'));
    await addTaken(root, { comments: ['b'], picks: [pick({ rule: 'Later.' })] }, 'Ana', new Date('2026-12-30T11:00:00Z'));
    const learnt = await addTaken(root, { learnt: [one] }, 'Sam', new Date('2026-12-30T12:00:00Z'));
    expect((await takenIn(root)).picks.map((p) => p.rule)).toEqual(['Later.']);
    expect((await takenIn(root)).comments).toEqual(new Set(['a', 'b']));
    await removeTaken(root, learnt);
    expect((await takenIn(root)).picks.map((p) => p.rule)).toEqual(['Warmer colours.', 'Later.']);
  });

  it('go in whole files, oldest first, one at least', () => {
    const many = (file: string, n: number): Picked[] => Array.from({ length: n }, () => ({ ...pick({}), file }));
    expect(sendingOf([...many('1', MOST - 1), ...many('2', 5)])).toHaveLength(MOST - 1);
    expect(sendingOf([...many('1', MOST + 9), ...many('2', 5)])).toHaveLength(MOST + 9);
    expect(sendingOf([...many('1', 3), ...many('2', 5)])).toHaveLength(8);
  });
});

describe('the fresh-eyes review’s finds', () => {
  const change = (o: object) => ({ kind: 'new' as const, code: '', was: '', rule: 'Say the row.', not: '', from: [1], ...o });
  const read = (text: string) => rulesOf({ path: '', title: RULES_PAGE, text }).rules;

  it('never writes over a page that is there but can’t be read', async () => {
    const root = await memFolder('team');
    await writePage(root, 'rules-for-the-rules', '- Our own.\n');
    const wiki = await root.getDirectoryHandle('wiki');
    const file = await wiki.getFileHandle('rules-for-the-rules.md');
    vi.spyOn(Object.getPrototypeOf(file), 'getFile').mockRejectedValue(new DOMException('syncing', 'NotReadableError'));
    await expect(updatePage(root, null, RULES_PAGE, [], 'Sam', () => 'over')).rejects.toThrow('unread');
    vi.restoreAllMocks();
    expect(await readPage(root, 'rules-for-the-rules')).toBe('- Our own.\n');
  });

  it('puts a new one clear of a lead-in line, and changes one under another in place', () => {
    const out = applyGuide('# R\n\nNever:\n- Use jargon.\n', [change({})]);
    expect(read(out).map((r) => r.text)).toEqual(['Never: Use jargon.', 'Say the row.']);
    const text = '# R\n\n- How to word:\n  - Keep it short.\n- Last.\n';
    const [short] = read(text);
    expect(applyGuide(text, [change({ kind: 'change', code: short.code, rule: 'How to word: Keep it very short.', not: 'a name' })]))
      .toBe('# R\n\n- How to word:\n  - Keep it very short.\n    Not when: a name\n- Last.\n');
  });

  it('reads fields left in the form’s own < >, and passes over only the form itself', () => {
    const [rule] = guideRules(null);
    const got = readChanges(`NEW | <the instruction, one sentence> | - | P1\nCHANGE | <${rule.code}> | Word it. | - | P1\nNEW | <Keep it short.> | - | P1`, [rule], 1, 'P');
    expect([got.changes.map((c) => c.rule), got.unread]).toEqual([['Word it.', 'Keep it short.'], 0]);
  });
});
