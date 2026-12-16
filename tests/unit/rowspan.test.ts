// AR-2: History reads only the rows two versions differ in (lib/rowspan.ts). Held to reading both scripts whole, on
// hand-made edge cases and on the every-feature variants with each person's later edits.
import { describe, expect, it } from 'vitest';
import { rowSpan } from '../../src/lib/rowspan';
import { styled } from '../../src/lib/styled';
import { describe as say, summary, touched, type Version } from '../../src/lib/history';
import { placeComments } from '../../src/lib/historycomments';
import { COMPARED, fieldText } from '../../src/lib/fields';
import { parseVersion, rows, type Row } from '../../src/lib/script';
import { threads, type Note } from '../../src/lib/comments';
import { laterBy, variant } from './variants';
import base from '../fixtures/every-feature.md?raw';

const same = (a: Row, b: Row) => a.id === b.id && COMPARED.every(([f]) => fieldText(a, f) === fieldText(b, f));

// The stretch is right when the rows above it and below it are the same rows, with the same fields, in both texts,
// and the stretch reads as the rows in between.
function holds(a: string, b: string) {
  const span = rowSpan(a, b);
  if (!span) return;
  const all = [rows(parseVersion(a)), rows(parseVersion(b))];
  const mid = [rows(parseVersion(span.before)), rows(parseVersion(span.after))];
  for (const k of [0, 1]) {
    const whole = all[k], part = mid[k];
    for (let i = 0; i < part.length; i++) expect(same(whole[span.rows + i], part[i]), `stretch row ${i}`).toBe(true);
  }
  const below = [all[0].slice(span.rows + mid[0].length), all[1].slice(span.rows + mid[1].length)];
  expect(below[0].length).toBe(below[1].length);
  below[0].forEach((r, i) => expect(same(r, below[1][i]), `row ${i} below`).toBe(true));
  for (let i = 0; i < span.rows; i++) expect(same(all[0][i], all[1][i]), `row ${i} above`).toBe(true);
}

// touched as it was before AR-2: both scripts read whole.
function touchedWhole(a: string, b: string) {
  const was = new Map(rows(parseVersion(a)).map((r) => [r.id, r]));
  const now = rows(parseVersion(b));
  const numbers = now.flatMap((r, i) => (!was.has(r.id) || COMPARED.some(([f]) => fieldText(was.get(r.id)!, f) !== fieldText(r, f)) ? [i + 1] : []));
  // `style` (HI-5) is read from the stretch too: held to the whole scripts here.
  return { numbers, ids: numbers.map((n) => now[n - 1].id), style: styled(parseVersion(a), parseVersion(b)) !== null };
}

let count = 0;
const version = (text: string, parent?: Version): Version => ({ v: 1, id: `v${count++}`, parents: parent ? [parent.id] : [], who: 'Sam', when: `2026-12-10T0${count % 10}:00:00Z`, kind: 'edit', note: '', sha256: '', text });

function agrees(a: string, b: string) {
  holds(a, b);
  const [va, vb] = [version(a), version(b)];
  // A save that only styled (HI-5) has a title of its own: there the stretch must say what the whole scripts say.
  const style = styled(parseVersion(a), parseVersion(b));
  const span = rowSpan(a, b);
  if (style && span) expect(styled(parseVersion(span.before), parseVersion(span.after), span.rows)).toEqual(style);
  if (!style) expect(summary(vb, va)).toBe(say(parseVersion(a), parseVersion(b)));
  expect(touched(a, b)).toEqual(touchedWhole(a, b));
}

const front = '---\ntitle: T\nstatus: draft\n---\n';
const row = (n: number, id: string, d = `Line ${n}.`) => `## ${n} <!-- id: ${id} -->\nDialogue:\n${d}\n\nOn screen:\nShot ${n}.\n`;
const script = (...r: string[]) => front + '\n' + r.join('\n');
const A = script('# Part 1\n', row(1, 'aaaaa'), row(2, 'bbbbb'), row(3, 'ccccc'), '# Part 2\n', row(4, 'ddddd'), row(5, 'eeeee'));

describe('rowSpan', () => {
  it('cuts to the one row edited, and counts the rows above', () => {
    const b = A.replace('Line 4.', 'Line four.');
    const span = rowSpan(A, b)!;
    expect(span.rows).toBe(3);
    expect(span.before).toBe(row(4, 'ddddd'));
    expect(span.after).toBe(row(4, 'ddddd', 'Line four.'));
    agrees(A, b);
  });
  it('agrees with reading whole on edge cases', () => {
    const cases = [
      A,
      A.replace('Line 1.', 'Line one.'),
      A.replace('Shot 5.', 'Shot five.'),
      A + row(6, 'fffff'),
      A.replace(row(1, 'aaaaa'), row(1, 'zzzzz') + '\n' + row(1, 'aaaaa')),
      A.replace(row(3, 'ccccc') + '\n', ''),
      A.replace(row(5, 'eeeee'), ''),
      A.replace(row(2, 'bbbbb') + '\n' + row(3, 'ccccc'), row(3, 'ccccc') + '\n' + row(2, 'bbbbb')),
      A.replace('status: draft', 'status: approved'),
      A.replace('# Part 2', '# Part Two'),
      A.replace('# Part 2\n', ''),
      A.replace('## 3 <!-- id: ccccc -->', '## 3'),
      A.replace('<!-- id: ccccc -->', '<!-- id: aaaaa -->'),
      A.replace('<!-- id: ddddd -->', '<!-- id: eeeee -->'),
      A.replace('Line 2.', 'Line 2.\n### a smaller heading'),
      A.replace('Line 2.', 'Line 2.\n## 9 <!-- id: ggggg -->\nDialogue:\nNew.'),
      A.replace('## 4 ', '## 7 '),
      A.replace(/\n/g, '\r\n'),
      A.replace(front, ''),
      A.replace(front + '\n', 'An intro line.\n'),
      'no headings at all',
      '',
    ];
    cases.forEach((a, i) => cases.forEach((b, j) => { try { agrees(a, b); } catch (e) { throw new Error(`cases ${i} → ${j}: ${e}`); } }));
  });
  it('gives up on a doubled or missing id rather than guess', () => {
    expect(rowSpan(A, A.replace('<!-- id: ddddd -->', '<!-- id: aaaaa -->'))).toBeNull();
    expect(rowSpan(A, A.replace('## 4 <!-- id: ddddd -->', '## 4'))).toBeNull();
    expect(rowSpan(A, A.replace(/\n/g, '\r\n'))).toBeNull();
  });
  it('agrees with reading whole on the every-feature variants and their later edits', () => {
    for (let n = 0; n < 400; n++) {
      const v = variant(base, n);
      const [one, two] = [laterBy(v, 1).text, laterBy(v, 2).text];
      for (const [a, b] of [[v.text, one], [one, v.text], [one, two], [v.text, v.text]]) agrees(a, b);
    }
  }, 20_000); // 400 variants: about 3 s on GitHub, 6 s on a slow runner (PR 794 timed out twice at the default 5 s)
});

describe('comments placed through the stretch', () => {
  it('land on the same versions as when every row is read', () => {
    // A History where each save edits one row; a comment on each row before its edit. Rows are read whole when a
    // save has a doubled id (rowSpan gives up), so both ways meet in one History.
    const texts = [A, A.replace('Line 2.', 'Two.'), A.replace('Line 2.', 'Two.').replace('Shot 4.', 'Four.'), A.replace('Line 2.', 'Two.').replace('Shot 4.', 'Four.').replace('<!-- id: eeeee -->', '<!-- id: aaaaa -->')];
    const list: Version[] = [];
    texts.forEach((t, i) => list.push({ ...version(t, list[i - 1]), when: `2026-12-10T0${i}:00:00Z` }));
    const notes = [
      { row: 'bbbbb', field: 'dialogue', when: '2026-12-10T00:30:00Z' },
      { row: 'ddddd', field: 'on_screen', when: '2026-12-10T00:40:00Z' },
      { row: 'ccccc', field: 'dialogue', when: '2026-12-10T00:50:00Z' },
    ].map((c, i) => ({ v: 1, id: `c${i}`, kind: 'comment', who: 'Ana', text: 'Why?', ...c }) as Note);
    const placed = placeComments(list, threads(notes));
    const where = (id: string) => [...placed].find(([, p]) => [...p.changed.values()].flat().some((t) => t.comment.id === id))?.[0];
    expect(where('c0')).toBe(list[1].id);
    expect(where('c1')).toBe(list[2].id);
    expect(placed.get(list[0].id)!.open.map((t) => t.comment.id)).toEqual(['c2']);
  });
});
