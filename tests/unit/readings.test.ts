import { describe, expect, it } from 'vitest';
import { doneIds, open, parseCsv, readme, sizes } from '../../scripts/readings.ts';
import { sizeSpec, speedSpec, svg } from '../../scripts/charts.ts';

// The speed-readings branch's README (scripts/readings.md) and its charts (scripts/charts.md).
const tally = parseCsv(`date,commit,pr,files,lines,functions,tokens_k,sensors,title
2026-12-11,ea81762,605,317,30066,5217,658,87,"RM-1: record each merge's size, for charts"
2026-12-11,c92f67e,606,318,30100,5219,660,88,"PB-15 and AR-7a: Say ""hi"" <b>[x](y)</b>"
`);

describe('readings README', () => {
  it('reads quoted CSV fields with commas and doubled quotes', () => {
    expect(tally).toHaveLength(2);
    expect(tally[0].title).toBe("RM-1: record each merge's size, for charts");
    expect(tally[1].title).toBe('PB-15 and AR-7a: Say "hi" <b>[x](y)</b>');
  });

  it('lists merges newest first with PR links, a title kept as plain text', () => {
    const merged = readme(tally, null, [], []).split('\n').filter((l) => l.startsWith('- '));
    expect(merged[0]).toBe('- 2026-12-11 · [PR 606](https://github.com/kiva-mccr/p2p-script-studio/pull/606): PB-15 and AR-7a: Say "hi" \\<b\\>\\[x\\](y)\\</b\\>');
    expect(merged[1]).toContain('[PR 605]');
    // CR-12: a merge with no PR is named by its commit, never "PR " with nothing after it.
    expect(readme([...tally, { date: '2026-12-12', commit: 'a1b2c3d', pr: '', title: 'x' }], null, [], [])).toContain('newest: a1b2c3d, 2026-12-12');
  });

  it('a step drops off once a merged PR names its ID; steps with no ID stay', () => {
    const done = doneIds(tally);
    expect([...done].sort()).toEqual(['AR-7a', 'PB-15', 'RM-1']);
    expect(open(['PB-15: first take', 'PB-16: hearing', 'AR-7: the whole of it', 'Ideas for later'], done)).toEqual(['PB-16: hearing', 'AR-7: the whole of it', 'Ideas for later']);
    const md = readme(tally, { now: ['RM-1: done'], next: ['PB-16: hearing'] }, [], []);
    expect(md).toContain('**Working on now**\n\n- Nothing listed.');
    expect(md).toContain('**Next**\n\n- PB-16: hearing');
  });

  it('size numbers run from before tally.csv began, tally.csv winning for a PR in both', () => {
    const all = sizes(parseCsv('pr,lines\nstart,100\n605,1\n'), tally);
    expect(all.map((r) => `${r.pr}:${r.lines}`)).toEqual(['start:100', '605:30066', '606:30100']);
  });

  it('charts as images, none for a column with fewer than two values', async () => {
    expect(readme(tally, null, ['charts/lines.svg'], [])).toContain('<img src="charts/lines.svg"');
    expect(sizeSpec(tally.slice(0, 1), 'lines', 'Lines of code')).toBeNull();
    expect(speedSpec([{ pr: '1', ms: '' }, { pr: '2', ms: '5' }], 'ms', 'Empty')).toBeNull();
    const spec = sizeSpec(tally, 'lines', 'Lines of code')!;
    expect(spec.title).toMatchObject({ text: 'Lines of code  30,100', subtitle: '+34 (+0.1%) since PR 605 · newest PR 606' });
    const out = await svg(spec);
    expect(out.startsWith('<svg')).toBe(true);
    expect(out).toContain('Lines of code');
  });
});
