import { afterEach, describe, expect, it, vi } from 'vitest';
import { kind, opening, sample, sense, sensed, sensors } from '../../src/lib/sense';
import { listing, readFile } from '../../src/lib/read';
import { memFolder } from '../../src/lib/memfolder';

const spin = (ms: number) => { const until = performance.now() + ms; while (performance.now() < until); };
const added: (() => void)[] = [];
const conditions = (read: Parameters<typeof sensors.conditions>[0]) => added.push(sensors.conditions(read));
afterEach(() => { sensors.off(); sensors.clear(); added.splice(0).forEach((remove) => remove()); });

describe('sensors', () => {
  it('off: only runs the function, records nothing', () => {
    expect(sense('a', () => 7)).toBe(7);
    expect(sensed('b', (x: number) => x * 2)(4)).toBe(8);
    expect(sensors.readings()).toEqual([]);
  });

  it('on: a reading for each run, with its path, its own time and the conditions', () => {
    sensors.on();
    conditions(() => ({ rows: 300, tab: 'write' }));
    const result = sense('typing', () => { spin(4); return sense('word count', () => { spin(6); return 42; }, () => ({ words: 42 })); });
    expect(result).toBe(42);
    const [inner, outer] = sensors.readings();
    expect(inner).toMatchObject({ name: 'word count', path: 'typing > word count', parent: outer.id, waits: false, data: { rows: 300, tab: 'write', words: 42 } });
    expect(outer).toMatchObject({ name: 'typing', path: 'typing', parent: 0, data: { rows: 300, tab: 'write' } });
    expect(inner.ms).toBeGreaterThanOrEqual(5.9);
    expect(outer.ms).toBeGreaterThanOrEqual(inner.ms + 3.9);
    expect(outer.self).toBeLessThan(outer.ms - 5); // its own time leaves out the sensor inside it
    expect(outer.self).toBeGreaterThanOrEqual(3.9);
  });

  it('something that waits: its whole time, its own work apart, and what started meanwhile says so', async () => {
    sensors.on();
    const save = sense('save', async () => { spin(3); await new Promise((r) => setTimeout(r, 30)); return 'saved'; });
    sense('check', () => spin(1));
    expect(await save).toBe('saved');
    const check = sensors.readings().find((r) => r.name === 'check')!;
    const saved = sensors.readings().find((r) => r.name === 'save')!;
    expect(check).toMatchObject({ path: 'check', during: 'save' });
    expect(saved.waits).toBe(true);
    expect(saved.ms).toBeGreaterThanOrEqual(29);
    expect(saved.self).toBeLessThan(15);
  });

  it('a function that throws still throws, and its reading says it failed', () => {
    sensors.on();
    expect(() => sense('bad', () => { throw new Error('no'); })).toThrow('no');
    expect(sensors.readings()[0]).toMatchObject({ name: 'bad', data: { failed: true } });
    expect(sense('after', () => 1)).toBe(1);
    expect(sensors.readings()[1].path).toBe('after'); // the failed one is off the path
  });

  it('conditions that throw never break what is measured', () => {
    sensors.on();
    conditions(() => { throw new Error('gone'); });
    expect(sense('a', () => 5)).toBe(5);
    expect(sensors.readings()).toHaveLength(1);
  });

  it('conditions come from every screen that added some, until it takes them away', () => {
    sensors.on();
    conditions(() => ({ blocks: 12 }));
    const gone = sensors.conditions(() => ({ timelineOpen: true }));
    sense('a', () => 1);
    gone();
    sense('b', () => 1);
    expect(sensors.readings().map((r) => r.data)).toEqual([{ blocks: 12, timelineOpen: true }, { blocks: 12 }]);
  });

  it('a file is named by its kind only', () => {
    expect([kind('The Secret Plan.MP4'), kind('script.md'), kind('no ending')]).toEqual(['mp4', 'md', '']);
  });

  it('summary: each path once, the costliest first; csv: one row a reading, a column a condition', () => {
    // A clock of its own: timed by the wall clock, three spins of 1 ms beat one of 8 when the machine was busy (CI).
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    const pass = (ms: number) => void (clock += ms);
    sensors.on();
    conditions(() => ({ rows: 20 }));
    for (let i = 0; i < 3; i++) sense('quick', () => pass(1));
    sense('slow', () => pass(8), () => ({ note: 'a "quoted" word' }));
    vi.restoreAllMocks();
    const sums = sensors.summary();
    expect(sums.map((s) => [s.path, s.count])).toEqual([['slow', 1], ['quick', 3]]);
    expect(sums[1].total).toBeGreaterThanOrEqual(2.9);
    expect(sensors.summary((r) => r.name === 'quick')).toHaveLength(1);
    const [head, ...rows] = sensors.csv().trim().split('\n');
    expect(head).toBe('id,parent,path,name,at,ms,self,waits,input,since,during,note,rows');
    expect(rows).toHaveLength(4);
    expect(rows[3]).toMatch(/,"slow","slow",.*,"a ""quoted"" word",20$/);
  });

  it('something opening: a reading from when it started until done, counted once, and nothing while off', () => {
    opening('tab: History')();
    expect(sensors.readings()).toEqual([]);
    sensors.on();
    const done = opening('tab: History');
    sense('check', () => spin(1));
    spin(3);
    done({ left: true });
    done();
    const [check, opened] = sensors.readings();
    expect(check.during).toBe('tab: History');
    expect(opened).toMatchObject({ name: 'tab: History', path: 'tab: History', waits: true, data: { left: true } });
    expect(opened.ms).toBeGreaterThanOrEqual(3.9);
    expect(sensors.readings()).toHaveLength(2);
  });

  it('every file read and folder listed: its kind, bytes and entries, never a name', async () => {
    const dir = await memFolder('x');
    const w = await (await dir.getFileHandle('secret plan.md', { create: true })).createWritable();
    await w.write('hello');
    await w.close();
    sensors.on();
    await readFile(dir, 'secret plan.md');
    await listing(dir);
    const [read, listed] = sensors.readings();
    expect(read).toMatchObject({ name: 'readFile', waits: true, data: { file: 'md', bytes: 5 } });
    expect(listed).toMatchObject({ name: 'listFolder', data: { entries: 1 } });
    expect(sensors.csv()).not.toContain('secret');
  });

  it('a value read again and again: one reading a second at most, the value as its time', () => {
    sample('play: drift', 12, { drift: -12 });
    sensors.on();
    sample('play: drift', 12, { drift: -12 });
    sample('play: drift', 40, { drift: 40 });
    sample('video: resync', 600, undefined, 0);
    sample('video: resync', 700, undefined, 0);
    expect(sensors.readings().map((r) => [r.name, r.ms, r.self, r.data.drift])).toEqual([
      ['play: drift', 12, 0, -12], ['video: resync', 600, 0, undefined], ['video: resync', 700, 0, undefined],
    ]);
  });
});
