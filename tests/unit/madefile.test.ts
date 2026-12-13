import { describe, expect, it } from 'vitest';
import { madeFile } from '../../src/lib/madefile';
import { newestCopy } from '../../src/lib/folder';
import { swapOnLine } from '../../src/lib/fileline';
import { swapFile } from '../../src/lib/wikitext';
import { CALC_BRIEF, CALC_STARTER } from '../../src/lib/calcstarter';

// What the locked box hands over is only ever an offer, and never trusted (PL-1b, WK-1).
describe('madeFile', () => {
  const blob = new Blob(['x'], { type: 'image/png' });
  it('takes a name and a Blob, and nothing else', () => {
    expect(madeFile('chart.png', blob)?.name).toBe('chart.png');
    expect(madeFile('chart.png', blob)?.type).toBe('image/png');
    expect(madeFile(7, blob)).toBeNull();
    expect(madeFile('chart.png', 'x')).toBeNull();
    expect(madeFile('chart.png', new Blob([]))).toBeNull();
  });
  it('keeps the last part of the name, with no leading dots or marks that hide what it is', () => {
    expect(madeFile('../../wiki/chart.png', blob)?.name).toBe('chart.png');
    expect(madeFile('C:\\Users\\me\\.hidden', blob)?.name).toBe('hidden');
    expect(madeFile('\u202egpj.exe', blob)?.name).toBe('gpj.exe');
    expect(madeFile('  ', blob)?.name).toBe('download');
    expect(madeFile('a'.repeat(300), blob)?.name).toHaveLength(120);
  });
});

// Replace by swapping (WK-1): the newest copy is the one swapped out, and only lines that show it change.
describe('swapping a made file in', () => {
  it('finds the newest copy of a name', () => {
    expect(newestCopy('chart.png', ['other.png', 'chart.png'])).toBe('chart.png');
    expect(newestCopy('chart.png', ['chart 9.png', 'chart.png', 'chart 10.png', 'chart 2.png', 'chart 2.jpg', 'charts.png'])).toBe('chart 10.png');
    expect(newestCopy('chart.png', ['chart x.png', 'leaf.png'])).toBe('');
  });
  it('points a Files line at the new file and keeps its options', () => {
    expect(swapOnLine('assets/chart.png (edit: crop 1 2 3 4) [@lima] (timeline)', 'chart.png', 'chart 2.png')).toBe('assets/chart 2.png (edit: crop 1 2 3 4) [@lima] (timeline)');
    expect(swapOnLine('assets/chart.png', 'chart.png', '$&.png')).toBe('assets/$&.png');
    expect(swapOnLine('assets/chart 2.png', 'chart.png', 'chart 3.png')).toBeNull();
    expect(swapOnLine('See chart.png for the numbers', 'chart.png', 'chart 2.png')).toBeNull();
    expect(swapOnLine('[chart.png](https://example.com/chart.png)', 'chart.png', 'chart 2.png')).toBeNull();
  });
  it("points a page's own lines at the new file, and leaves its words alone", () => {
    const page = '# Charts\n\nSee ![[chart.png]] in a sentence.\n\n  ![[chart.png]]\n![the chart](assets/chart.png)\n![[chart.html]]\n![x](chart.png)\n';
    expect(swapFile(page, 'chart.png', 'chart 2.png')).toBe('# Charts\n\nSee ![[chart.png]] in a sentence.\n\n  ![[chart 2.png]]\n![the chart](assets/chart 2.png)\n![[chart.html]]\n![x](chart 2.png)\n');
    expect(swapFile(page, 'leaf.png', 'leaf 2.png')).toBe(page);
  });
});

// The starter file keeps the rules the brief gives (lib/calcstarter.md): the box loads nothing and allows no dialog.
describe('the calculator starter file', () => {
  it('is one file that reaches for nothing', () => {
    expect(CALC_STARTER).not.toMatch(/https?:|\bfetch\(|<link|\bsrc=|@import|url\(/);
    expect(CALC_STARTER).not.toMatch(/\b(alert|confirm|prompt)\(|<form|window\.open/);
  });
  it('downloads its picture the way the box catches', () => {
    expect(CALC_STARTER).toContain('URL.createObjectURL(blob)');
    expect(CALC_STARTER).toMatch(/link\.download = '[^']+\.png'/);
    expect(CALC_STARTER).not.toContain('revokeObjectURL');
    expect(CALC_BRIEF).toContain('Download picture');
  });
});
