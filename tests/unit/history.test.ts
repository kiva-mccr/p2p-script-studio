import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { backNote, changes, oldTakes, outForReview, describe as say, heads, holdEnds, nextName, officialName, seriesOf, versionNames, reviewEnd, reviewNote, sameScript, sendVersion, sinceReview, summary, touched, type Version } from '../../src/lib/history';
import { giveIds, parseScript, parseVersion, rows, writeScript } from '../../src/lib/script';

const edit = (from: string, to: string) => example.replace(from, to);
const version = (text: string, extra: Partial<Version> = {}): Version => ({
  v: 1, id: 'aaaaaaaa', parents: [], who: 'Sam', when: '2026-11-09T14:41:00Z', kind: 'edit', note: '', sha256: '', text, ...extra,
});

describe('describe', () => {
  it('names the rows that changed', () => {
    const after = edit('Slow push-in on a sunlit leaf.', 'Wide shot.').replace('They turn it into sugar', 'They make sugar');
    expect(say(parseScript(example), parseScript(after))).toBe('Edited rows 1 and 4');
  });
  it('names added and removed rows', () => {
    const removed = example.replace(/## 2 <!-- id: p8x2m -->[\s\S]*?(?=# Inside)/, '');
    expect(say(parseScript(example), parseScript(removed))).toBe('Removed row 2');
    expect(say(parseScript(removed), parseScript(example))).toBe('Added row 2');
  });
  it('falls back to the status, then moves', () => {
    expect(say(parseScript(example), parseScript(edit('status: in review', 'status: approved')))).toBe('Changed the status');
  });
});

describe('touched', () => {
  it('gives the rows edited or added, by number and by id', () => {
    const after = edit('Slow push-in on a sunlit leaf.', 'Wide shot.').replace('They turn it into sugar', 'They make sugar');
    expect(touched(example, after)).toEqual({ numbers: [1, 4], ids: ['k3f9a', 'b6n0w'], style: false });
    expect(touched(example, example)).toEqual({ numbers: [], ids: [], style: false });
  });
});

describe('summary', () => {
  it('uses the note, the kind, or the changes', () => {
    expect(summary(version(example, { note: 'Restored the version from Nov 6, 9:12 am', kind: 'restore' }), undefined))
      .toBe('Restored the version from Nov 6, 9:12 am');
    expect(summary(version(example, { kind: 'outside' }), version(example))).toBe('Changed outside the app');
    expect(summary(version(example), undefined)).toBe('Created the script');
    expect(summary(version(edit('Wrap-up', 'The end')), version(example))).toBe('Changed the sections');
  });
});

describe('changes', () => {
  it('lists each changed field, old and new', () => {
    expect(changes(example, edit('Slow push-in on a sunlit leaf.', 'Wide shot.'))).toEqual([
      { where: 'Row 1 · On screen', old: 'Slow push-in on a sunlit leaf.', new: 'Wide shot.', row: 'k3f9a', field: 'on_screen' },
    ]);
    expect(changes(undefined, example)).toEqual([{ where: 'Script', old: '(new file)', new: 'How Photosynthesis Works' }]);
  });

  it('shows a save that only reordered the clips on top (AS-29b)', () => {
    expect(changes(example, example.replace('---\n', '---\nlayers: [top left small]\n'))).toEqual([
      { where: 'Clips on top, front first', old: '(none)', new: '[top left small]' },
    ]);
  });
});

describe('versionNames (#240)', () => {
  it('keeps v1, v2 … for official versions made before #240, in the order they were published', () => {
    const list = [
      version(example, { id: 'a' }),
      version(example, { id: 'b', kind: 'official', note: 'First draft' }),
      version(example, { id: 'c' }),
      version(example, { id: 'd', kind: 'official', note: 'Sent to the narrator' }),
    ];
    expect([...versionNames(list)]).toEqual([['b', 'v1'], ['d', 'v2']]);
  });
  it('names new ones r, w and ap, each counted on its own, after the old v ones', () => {
    const list = [
      version(example, { id: 'a', kind: 'official' }),
      version(example, { id: 'b', kind: 'official', series: 'w' }),
      version(example, { id: 'c', kind: 'review', official: true, series: 'r' }),
      version(example, { id: 'd', kind: 'review', official: true, series: 'r' }),
      version(example, { id: 'e', kind: 'review', official: true, series: 'ap' }),
      version(example, { id: 'f', kind: 'official', series: 'w' }),
    ];
    expect([...versionNames(list)]).toEqual([['a', 'v1'], ['b', 'w1'], ['c', 'r1'], ['d', 'r2'], ['e', 'ap1'], ['f', 'w2']]);
    expect(nextName(list, 'r')).toBe('r3');
    expect(nextName(list, 'ap')).toBe('ap2');
    expect(nextName([], 'w')).toBe('w1');
    expect(seriesOf('ap12')).toBe('ap');
  });
});

describe('officialName', () => {
  it('is the newest official version, only while the script has not changed since', () => {
    const changed = edit('Slow push-in on a sunlit leaf.', 'Wide shot.');
    const list = [
      version(changed, { id: 'a', kind: 'official', series: 'w' }),
      version(example, { id: 'b', kind: 'official', series: 'w' }),
    ];
    expect(officialName(list, example)).toBe('w2');
    expect(officialName(list, changed)).toBe('');
    // A later save of the same script, or only the status changed: still w2.
    expect(officialName([...list, version(example, { id: 'c' })], edit('status: in review', 'status: approved'))).toBe('w2');
    expect(officialName([], example)).toBe('');
  });
  it('counts a send for review that made a version (RV-9)', () => {
    const list = [version(example, { id: 'a', kind: 'official' }), version(example, { id: 'b', kind: 'review', official: true })];
    expect([...versionNames(list)]).toEqual([['a', 'v1'], ['b', 'v2']]);
    expect(officialName(list, example)).toBe('v2');
  });
});

describe('sameScript', () => {
  it('leaves out the status and the authors, nothing else', () => {
    expect(sameScript(example, edit('status: in review', 'status: draft'))).toBe(true);
    expect(sameScript(example, example.replace(/^authors:.*$/m, 'authors: [Kiva, Sam, Ana]'))).toBe(true);
    expect(sameScript(example, edit('Slow push-in on a sunlit leaf.', 'Wide shot.'))).toBe(false);
    expect(sameScript(example, example.replace(/^title:.*$/m, 'title: Something else'))).toBe(false);
  });
});

describe('sendVersion', () => {
  const changed = edit('Slow push-in on a sunlit leaf.', 'Wide shot.');
  it('is the next version after changes, the first when there is none', () => {
    expect(sendVersion([], example)).toEqual({ name: 'r1', still: false });
    // Old v versions and those published by hand don't count towards r (#240).
    expect(sendVersion([version(example, { kind: 'official' }), version(example, { id: 'b', kind: 'official', series: 'w' })], changed)).toEqual({ name: 'r1', still: false });
    expect(sendVersion([version(example, { kind: 'review', official: true, series: 'r' })], changed)).toEqual({ name: 'r2', still: false });
  });
  it('keeps the version when nothing changed, however it was made (no duplicates)', () => {
    const byHand = [version(example, { id: 'a', kind: 'official' }), version(example, { id: 'b' })];
    expect(sendVersion(byHand, edit('status: in review', 'status: draft'))).toEqual({ name: 'v1', still: true });
    const bySend = [version(example, { id: 'a', kind: 'review', official: true, series: 'r' })];
    expect(sendVersion(bySend, example)).toEqual({ name: 'r1', still: true });
    const approved = [...bySend, version(example, { id: 'b', kind: 'review', official: true, series: 'ap' })];
    expect(sendVersion(approved, example)).toEqual({ name: 'ap1', still: true });
  });
});

describe('heads', () => {
  // a ── b ── c
  //       └── d        c and d were both made from b: two saves at the same time.
  const [a, b] = [version(example, { id: 'a' }), version(example, { id: 'b', parents: ['a'] })];
  const [c, d] = [version(example, { id: 'c', parents: ['b'] }), version(example, { id: 'd', parents: ['b'] })];
  it('finds the versions nothing was made from', () => {
    expect(heads([a, b]).map((v) => v.id)).toEqual(['b']);
    expect(heads([a, b, c, d]).map((v) => v.id)).toEqual(['c', 'd']);
  });
  it('is one again after a merge with both as parents', () => {
    const merged = version(example, { id: 'e', parents: ['c', 'd'], kind: 'merge' });
    expect(heads([a, b, c, d, merged]).map((v) => v.id)).toEqual(['e']);
  });
});

describe('reviewNote', () => {
  const sent = (id: string, message?: string) => version(example, { id, kind: 'review', note: 'Sent for review', message });
  it('is the note of the newest send for review, if it has one', () => {
    expect(reviewNote([sent('a', 'Look at row 2'), version(example, { id: 'b' })])?.message).toBe('Look at row 2');
    expect(reviewNote([sent('a', 'Look at row 2'), sent('b')])).toBeUndefined();
    expect(reviewNote([sent('a', 'Look at row 2'), version(example, { id: 'b', kind: 'review', note: 'Sent back to writer' })])).toBeUndefined();
    expect(reviewNote([])).toBeUndefined();
  });
});

describe('backNote (RV-13)', () => {
  it('is the newest review entry while it is a send back, with or without a note', () => {
    const back = (id: string, message?: string) => version(example, { id, kind: 'review', note: 'Sent back to writer', message });
    expect(backNote([back('a', 'Fix row 3'), version(example, { id: 'b' })])?.message).toBe('Fix row 3');
    expect(backNote([back('a')])?.id).toBe('a');
    expect(backNote([back('a', 'Fix row 3'), version(example, { id: 'b', kind: 'review', note: 'Sent for review' })])).toBeUndefined();
    expect(backNote([])).toBeUndefined();
  });
});

describe('Archive and Unarchive (AP-80)', () => {
  const entry = (id: string, note: string, message?: string) => version(example, { id, kind: 'review', note, message });
  it('the send back and the send note are found past them', () => {
    expect(backNote([entry('a', 'Sent back to writer', 'Fix row 3'), entry('b', 'Archived'), entry('c', 'Unarchived')])?.id).toBe('a');
    expect(reviewNote([entry('a', 'Sent for review', 'Look at row 2'), entry('b', 'Archived'), entry('c', 'Unarchived')])?.id).toBe('a');
  });
  it('a send archived since is not out for review, until it is unarchived', () => {
    expect(outForReview([entry('a', 'Sent for review'), entry('b', 'Archived')])).toBeNull();
    expect(outForReview([entry('a', 'Sent for review'), entry('b', 'Archived'), entry('c', 'Unarchived')])?.sent.id).toBe('a');
  });
});

describe('since the last review (RV-4)', () => {
  it('finds when the last review ended: sent back or approved, not a send', () => {
    const list = [
      version(example, { id: 'a', kind: 'review', note: 'Approved, 2 still open' }),
      version(example, { id: 'b', kind: 'review', note: 'Sent back to writer' }),
      version(example, { id: 'c', kind: 'edit' }),
      version(example, { id: 'd', kind: 'review', note: 'Sent for review' }),
    ];
    expect(reviewEnd(list)?.id).toBe('b');
    expect(reviewEnd(list.slice(0, 1))?.id).toBe('a');
    expect(reviewEnd(list.slice(2))).toBeUndefined();
  });
  it('lists changed and new rows with their old selves, and removed rows with where they were', () => {
    const before = parseScript(example);
    const after = parseScript(
      edit('Slow push-in on a sunlit leaf.', 'Wide shot.')
        .replace(/## 2 <!-- id: p8x2m -->[\s\S]*?(?=# Inside)/, '')
        .replace('# Wrap-up', '## 6 <!-- id: new01 -->\nDialogue:\nA new line.\n\n# Wrap-up'),
    );
    const { changed, removed } = sinceReview(before, after);
    expect([...changed.keys()]).toEqual(['k3f9a', 'new01']);
    expect(changed.get('k3f9a')?.onScreen).toBe('Slow push-in on a sunlit leaf.');
    expect(changed.get('new01')).toBeNull();
    expect(removed.map((r) => [r.after, r.row.id])).toEqual([['k3f9a', 'p8x2m']]);
    expect(sinceReview(before, before)).toEqual({ changed: new Map(), removed: [] });
  });
});

describe('holdEnds (RV-19)', () => {
  it('lists the times of sends for review and official versions only', () => {
    const v = (id: string, kind: Version['kind'], note: string, series?: 'ap'): Version => ({
      v: 1, id, parents: [], who: 'Sam', when: `2026-11-09T14:0${id}:00Z`, kind, note, sha256: '', text: '', ...(series ? { official: true, series } : {}),
    });
    // An approval's version (#240) is not one: holds come back at the next send, as before.
    expect(holdEnds([v('1', 'edit', ''), v('2', 'review', 'Sent for review'), v('3', 'review', 'Sent back to writer'),
      v('4', 'official', 'v2'), v('5', 'review', 'Approved', 'ap')])).toEqual(['2026-11-09T14:02:00Z', '2026-11-09T14:04:00Z']);
  });
});

describe('a version holding a row id twice (KP-30)', () => {
  // Row 2 carries row 1's id, as a row copied by hand would.
  const twice = example.replace('<!-- id: p8x2m -->', '<!-- id: k3f9a -->');
  const editRow1 = (text: string) => text.replace('Slow push-in on a sunlit leaf.', 'Wide shot.');

  it('names only the row that changed', () => {
    expect(summary(version(editRow1(twice), { id: 'kp30b' }), version(twice, { id: 'kp30a' }))).toBe('Edited row 1');
    expect(touched(twice, editRow1(twice)).numbers).toEqual([1]);
    expect(changes(twice, editRow1(twice)).map((c) => c.where)).toEqual(changes(example, editRow1(example)).map((c) => c.where));
  });

  it('matches the first save, which carries the ids Write mended, row for row', () => {
    const saved = writeScript(giveIds(parseScript(editRow1(twice))));
    expect(summary(version(saved, { id: 'kp30d' }), version(twice, { id: 'kp30c' }))).toBe('Edited row 1');
    expect(touched(twice, saved).numbers).toEqual([1]);
  });

  it('is read the same every time, and a row with no id keeps none', () => {
    const ids = (text: string) => rows(parseVersion(text)).map((r) => r.id);
    expect(ids(twice)).toEqual(ids(twice));
    expect(new Set(ids(twice)).size).toBe(ids(twice).length);
    expect(ids(example.replace(' <!-- id: p8x2m -->', ''))[1]).toBe('');
  });
});

describe('oldTakes (HI-7): the takes an old version can play', () => {
  const now = rows(parseScript(example));
  const take = (text: string) => ({ text });
  const takes = { [now[0].id]: take(now[0].dialogue), [now[1].id]: take(now[1].dialogue) };
  it('a row keeps its take while the take reads its words; one changed since has none', () => {
    const then = rows(parseScript(example.replace('three simple ingredients', 'three things')));
    const fit = oldTakes(then, now, takes);
    expect(Object.keys(fit.takes)).toEqual([now[0].id]);
    expect([...fit.changed]).toEqual([now[1].id]);
  });
  it('a take recorded for the old words plays them, though the row reads otherwise now', () => {
    const edited = rows(parseScript(example.replace('three simple ingredients', 'three things')));
    expect(Object.keys(oldTakes(now, edited, takes).takes)).toEqual([now[0].id, now[1].id]);
  });
  it('a citation added is not a new line; a take saved without its words is held to the row as it reads now', () => {
    const cited = rows(parseScript(example.replace('tiny factory.', 'tiny factory. [@smith2020]')));
    expect(Object.keys(oldTakes(cited, now, takes).takes)).toEqual([now[0].id, now[1].id]);
    const bare = { [now[0].id]: take('') };
    expect(Object.keys(oldTakes(now, now, bare).takes)).toEqual([now[0].id]);
    expect([...oldTakes(now, now.slice(1), bare).changed]).toEqual([now[0].id]);
  });
});
