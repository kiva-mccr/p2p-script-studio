import { describe, expect, it } from 'vitest';
import { pack, readAnswer } from '../../src/lib/assist';
import { memFolder } from '../../src/lib/memfolder';
import { pickPage, pickable, readPicked, rulesOf } from '../../src/lib/screenpages';
import { addScreening, latestScreening } from '../../src/lib/screening';
import { blankRow } from '../../src/lib/script';

// WL-2g (Kiva's picks and Go 2026-12-28): a wiki page of rules, each one a lesson without a comment, and which pages
// are picked, for everyone in the folder. The rules here are made up.
const page = (text: string, path = 'wording', title = 'Wording') => ({ path, title, text, edited: 0 });
const text = `---
kind: guide
---
# Wording

How we **write**.

## Words
- Say "people",
  not "folk"
- [ ] See [[Glossary|the word list]] | always
  1. No *fancy* words

![[chart.png]]
After the picture.
`;

describe('a page as rules', () => {
  const read = rulesOf(page(text));

  it('makes each list item a rule with a code, keeps the other words, and leaves out pictures and front matter', () => {
    expect(read.rules.map((r) => r.text)).toEqual(['Say "people", not "folk"', 'See the word list / always', 'No fancy words']);
    expect(read.lines).toEqual(['How we write.', 'Words', ...read.rules.map((r) => `[${r.code}] ${r.text}`), 'After the picture.']);
    expect(new Set(read.rules.map((r) => r.code)).size).toBe(3);
    for (const r of read.rules) expect(r.code).toMatch(/^L-[a-z0-9]{5}$/);
  });

  it('gives a rule the same code wherever it sits on the page', () => {
    expect(rulesOf(page('- A new one\n- No *fancy* words')).rules[1].code).toBe(read.rules[2].code);
  });

  it('is copied as lessons, and an answer names its rule and page, kept in the folder', async () => {
    const rows = [{ ...blankRow(), id: 'r1', dialogue: 'The folk eat.' }];
    const numbers = new Map([['r1', 1]]);
    const base = { title: 'T', rows, numbers, past: [], guide: '', names: false };
    const copied = pack({ ...base, pages: [read] });
    expect(copied).toContain(`LESSONS from “Wording”\nHow we write.\nWords\n[${read.rules[0].code}] Say "people", not "folk"`);
    expect(copied).toContain("Skip one that can't be judged from the words alone");
    expect(pack({ ...base, pages: [] })).toBe(pack(base));
    expect(pack(base)).not.toContain("The team's own rules");

    const { notes } = readAnswer(`ROW 1 | folk | Say people. | people | ${read.rules[0].code.toUpperCase()}`, rows, numbers, [], read.rules);
    expect(notes).toEqual([{ row: 'r1', words: 'folk', note: 'Say people.', swap: 'people', lesson: 'Say "people", not "folk"', path: 'wording', page: 'Wording' }]);
    const dir = await memFolder(`screenpages-${Math.random()}`);
    await addScreening(dir, notes, 'Sam');
    expect((await latestScreening(dir))[0].page).toBe('Wording');
  });
});

it('offers every page but the brief and the saved lessons', () => {
  const pages = [page('# A', 'A'), page('---\nlesson: x\ncomment: c1\n---\n# B', 'Lessons/b'), page('# G', 'screening-guide')];
  expect(pickable(pages, ['Screening guide', 'screening-guide']).map((p) => p.path)).toEqual(['A']);
});

it('keeps the picks for the folder: the newest counts, even from a computer whose clock runs behind', async () => {
  const root = await memFolder(`picks-${Math.random()}`);
  expect(await readPicked(root)).toEqual([]);
  await pickPage(root, 'A', true, 'Sam', new Date('2026-12-28T10:00:00Z'));
  await pickPage(root, 'B', true, 'Ana', new Date('2026-12-28T09:00:00Z'));
  expect(await readPicked(root)).toEqual(['A', 'B']);
  await Promise.all([pickPage(root, 'A', false, 'Sam', new Date('2026-12-28T10:00:00Z')), pickPage(root, 'C', true, 'Sam', new Date('2026-12-28T10:00:00Z'))]);
  expect(await readPicked(root)).toEqual(['B', 'C']);
});
