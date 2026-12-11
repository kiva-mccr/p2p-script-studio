import { describe, expect, it } from 'vitest';
import { chart, parseCsv, readme } from '../../scripts/readings.ts';

// The speed-readings branch's README (scripts/readings.md): merges and Mermaid charts from tally.csv and index.csv.
const tally = parseCsv(`date,commit,pr,files,lines,functions,tokens_k,sensors,title
2026-12-11,ea81762,605,317,30066,5217,658,87,"RM-1: record each merge's size, for charts"
2026-12-11,c92f67e,606,318,30100,5219,660,88,"Say ""hi"" <b>[x](y)</b>"
`);

describe('readings README', () => {
  it('reads quoted CSV fields with commas and doubled quotes', () => {
    expect(tally).toHaveLength(2);
    expect(tally[0].title).toBe("RM-1: record each merge's size, for charts");
    expect(tally[1].title).toBe('Say "hi" <b>[x](y)</b>');
  });

  it('lists merges newest first with PR links, a title kept as plain text', () => {
    const md = readme(tally, []);
    const merged = md.split('\n').filter((l) => l.startsWith('- '));
    expect(merged[0]).toBe('- 2026-12-11 · [PR 606](https://github.com/kiva-mccr/p2p-script-studio/pull/606): Say "hi" \\<b\\>\\[x\\](y)\\</b\\>');
    expect(merged[1]).toContain('[PR 605]');
    expect(md).toContain('newest: PR 606');
  });

  it('draws a Mermaid line chart per column, none with fewer than two values', () => {
    const c = chart(tally, 'lines', 'Lines of code');
    expect(c).toContain('### Lines of code: 30,100');
    expect(c).toContain('+34 since PR 605 (2 merges).');
    expect(c).toContain('x-axis ["605", "606"]');
    expect(c).toContain('line [30066, 30100]');
    expect(chart(tally.slice(0, 1), 'lines', 'Lines of code')).toBe('');
    // CR-12: a merge with no PR is named by its commit, not by the digits in its hash.
    const nopr = chart([{ pr: '', commit: 'a1b2c3d', lines: '1' }, { pr: '7', commit: 'e4f5a6b', lines: '2' }], 'lines', 'Lines');
    expect(nopr).toContain('since a1b2c3d (2 merges).');
    expect(nopr).toContain('x-axis ["@a1b2c3d", "7"]');
    expect(chart([{ pr: '1', ms: '' }, { pr: '2', ms: '5' }], 'ms', 'Empty')).toBe('');
  });
});
