import { describe, expect, it } from 'vitest';
import { madeFile } from '../../src/lib/madefile';
import { newestCopy } from '../../src/lib/folder';
import { embedsOf, swapFile } from '../../src/lib/wikitext';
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
  it('finds the newest copy of a name: the unbroken run from the name itself', () => {
    expect(newestCopy('chart.png', ['other.png', 'chart.png'])).toBe('chart.png');
    expect(newestCopy('chart.png', ['chart 3.png', 'Chart.png', 'chart 2.png', 'chart 2.jpg', 'charts.png'])).toBe('chart 3.png');
    expect(newestCopy('sales.png', ['sales.png', 'sales 2024.png'])).toBe('sales.png'); // a file of its own, not a copy
    expect(newestCopy('chart.png', ['chart.png', 'chart 2.png', 'chart 4.png'])).toBe('chart 2.png');
    expect(newestCopy('chart.png', ['chart 2.png', 'leaf.png'])).toBe(''); // the name itself is gone: nothing to replace
  });
  it("points a page's own lines at the new file, and leaves its words, front matter and code alone", () => {
    const page = '---\nnote:\n![[chart.png]]\n---\n# Charts\n\nSee ![[chart.png]] in a sentence.\n\n  ![[chart.png]]\n![the chart](assets/chart.png)\n![[chart.html]]\n```\n![[chart.png]]\n```\n![x](chart.png)\n';
    // A copy's name has a space, which ![words](…) can't hold: it would show as text, so it becomes ![[…]].
    expect(swapFile(page, 'chart.png', 'chart 2.png')).toBe('---\nnote:\n![[chart.png]]\n---\n# Charts\n\nSee ![[chart.png]] in a sentence.\n\n  ![[chart 2.png]]\n![[chart 2.png]]\n![[chart.html]]\n```\n![[chart.png]]\n```\n![[chart 2.png]]\n');
    expect(swapFile('![the chart](assets/chart.png)\n![x](chart.png)', 'chart.png', 'graph.png')).toBe('![the chart](assets/graph.png)\n![x](graph.png)');
    expect(swapFile('![[chart.png]]', 'chart.png', '$&.png')).toBe('![[$&.png]]');
    expect(swapFile(page, 'leaf.png', 'leaf 2.png')).toBe(page);
    for (const line of swapFile(page, 'chart.png', 'chart 2.png').split('\n').slice(8, 10)) expect(embedsOf(line)).toEqual(['chart 2.png']); // each still shows a file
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
