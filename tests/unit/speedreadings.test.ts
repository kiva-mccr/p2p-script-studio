import { describe, expect, it } from 'vitest';
import { compare, header, namedSensors, row, sum } from '../../scripts/speed.ts';

// The speed readings (scripts/speed.md): the session's runs summed per sensor, and two sums compared.
const run = (ms: number[], name = 'save') => ms.map((m) => ({ name, ms: m }));

describe('speed readings', () => {
  it('sums every run at a rate: median, p95, readings a run, and the sensors never read', () => {
    const s = sum({ '1': [run([1, 2, 3]), run([4, 5, 6])], '4': [run([10]), run([30])] }, ['save', 'freeze']);
    expect(s.rates['1'].save).toEqual({ median: 4, p95: 6, count: 3, runs: [2, 5] });
    expect(s.rates['4'].save).toEqual({ median: 30, p95: 30, count: 1, runs: [10, 30] });
    expect(s.unread).toEqual(['freeze']);
  });

  it('compares: a real change first, a small one or a tiny time is noise, new and gone sensors are named', () => {
    const before = sum({ '1': [[...run([100], 'slow'), ...run([100], 'steady'), ...run([0.5], 'tiny'), ...run([5], 'old')]] });
    const after = sum({ '1': [[...run([150], 'slow'), ...run([110], 'steady'), ...run([1.5], 'tiny'), ...run([7], 'fresh')]] });
    const lines = compare(before, after).split('\n');
    expect(lines[0]).toBe('### Processor 1× slower: 1 of 5 sensors moved more than 20%, every run apart');
    const rows = lines.filter((l) => l.startsWith('| ') && !l.startsWith('| Sensor'));
    expect(rows[0]).toBe('| slow | 100 | 150 | +50% | 150 | 1 |');
    expect(rows).toContain('| steady | 100 | 110 | ~+10% | 110 | 1 |');
    expect(rows).toContain('| tiny | 0.5 | 1.5 | ~ | 1.5 | 1 |');
    expect(rows).toContain('| fresh |  | 7 | new | 7 | 1 |');
    expect(rows).toContain('| old | 5 | | gone | | |');
  });

  it('a big change whose runs overlap is noise: one run of main as slow as one of this', () => {
    const before = sum({ '1': [run([100]), run([140])] });
    const after = sum({ '1': [run([130]), run([200])] });
    expect(compare(before, after)).toContain('| save | 140 | 200 | ~+43% |');
    expect(compare(before, sum({ '1': [run([150]), run([200])] }))).toContain('| save | 140 | 200 | +43% |');
  });

  it('with nothing to compare against (the first run), every sensor is new', () => {
    expect(compare(null, sum({ '4': [run([3])] }))).toContain('| save |  | 3 | new | 3 | 1 |');
  });

  it('finds the sensors named in the code, the tabs and windows among them', () => {
    const names = namedSensors('src');
    for (const name of ['save', 'readFile', 'tab: History', 'window: Settings', 'play: drift', 'memory']) expect(names).toContain(name);
    expect(names.length).toBeGreaterThan(60);
  });

  it("index.csv: a line a merge with its PR and the headline sensors' medians, in the header's order", () => {
    const s = sum({ '1': [run([12], 'startup')], '4': [run([40], 'startup')] });
    const line = row(s, 'abcdef123456', 'AR-12: colours (#500)', '2026-12-09');
    expect(line.split(',').length).toBe(header().split(',').length);
    expect(line).toMatch(/^2026-12-09,abcdef1,500,12,/);
    expect(line.split(',')[header().split(',').indexOf('startup 4x')]).toBe('40');
  });
});
