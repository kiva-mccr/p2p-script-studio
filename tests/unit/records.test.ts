import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { memFolder } from '../../src/lib/memfolder';
import { line, shelf } from '../../src/lib/records';

type R = { v: 1; n: number };

describe('the record store (lib/records.ts)', () => {
  it('writes, lists in name order, reads, and removes; a half-written file reads as null and is left out', async () => {
    const dir = await memFolder(`records-${Math.random()}`);
    const s = shelf<R>({ folder: 'things', whole: (r) => r.v === 1, text: line });
    expect(await s.names(dir)).toEqual([]);
    expect(await s.folder(dir)).toBeNull();
    await s.write(dir, 'b.json', { v: 1, n: 2 });
    await s.write(dir, 'a.json', { v: 1, n: 1 });
    const at = (await s.folder(dir))!;
    const half = await (await at.getFileHandle('c.json', { create: true })).createWritable();
    await half.write('{"v":1,');
    await half.close();
    await (await (await at.getFileHandle('other.txt', { create: true })).createWritable()).close();
    expect(await s.names(dir)).toEqual(['a.json', 'b.json', 'c.json']);
    expect(await s.read(dir, 'b.json')).toEqual({ v: 1, n: 2 });
    expect(await s.read(dir, 'c.json')).toBeNull();
    expect(await s.readAll(dir)).toEqual([['a.json', { v: 1, n: 1 }], ['b.json', { v: 1, n: 2 }]]);
    expect(await (await (await at.getFileHandle('a.json')).getFile()).text()).toBe('{"v":1,"n":1}\n');
    await s.remove(dir, 'a.json');
    await s.remove(dir, 'a.json'); // gone already: no matter
    expect(await s.names(dir)).toEqual(['b.json', 'c.json']);
  });

  it("is the only way into .studio/'s record folders", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
    const bad = files('src/lib').filter((f) => /\.ts$/.test(f) && !/lib\/(records|dirs)\.ts$/.test(f) && /studioFolder\(/.test(readFileSync(f, 'utf8')));
    expect(bad, 'a .studio/ folder of records is a shelf (lib/records.ts)').toEqual([]);
  });
});
