import { describe, expect, it } from 'vitest';
import { grows, moves, ZOOM_MOST } from '../../src/lib/panzoom.svelte';
import { layout, tree } from '../../src/lib/tree';

describe('History timeline zoom (lib/panzoom.svelte.ts)', () => {
  it('dots and text grow gently, to twice their size at the most zoom', () => {
    expect(grows(1)).toBe(1);
    expect(grows(ZOOM_MOST)).toBeCloseTo(2);
    expect(grows(2)).toBeCloseTo(Math.cbrt(2));
  });

  it('a drag never starts on a dot or a name, but the wheel zooms over them', () => {
    // What `closest` finds: a dot finds itself, the empty space nothing.
    const dot = { closest: (s: string) => (s === '.dot' ? {} : null) };
    const empty = { closest: () => null };
    expect(moves({ type: 'mousedown', button: 0, ctrlKey: false, target: dot }, '.dot')).toBe(false);
    expect(moves({ type: 'mousedown', button: 0, ctrlKey: false, target: empty }, '.dot')).toBe(true);
    expect(moves({ type: 'wheel', button: 0, ctrlKey: false, target: dot }, '.dot')).toBe(true);
    expect(moves({ type: 'wheel', button: 0, ctrlKey: true, target: empty }, '.dot')).toBe(true); // a pinch
    expect(moves({ type: 'mousedown', button: 2, ctrlKey: false, target: empty }, '.dot')).toBe(false);
    expect(moves({ type: 'mousedown', button: 0, ctrlKey: true, target: empty }, '.dot')).toBe(false);
  });
});

describe('layout with room to spare (z)', () => {
  // 70 saves in a row: the older ones are squeezed into the left, with no labels.
  const versions = Array.from({ length: 70 }, (_, i) => ({ id: `v${i}`, parents: i ? [`v${i - 1}`] : [], kind: 'edit', who: 'Jo', when: '', text: '' }));
  const t = tree(versions as never, new Map(), '');

  it('moves nothing, but lets squeezed dots show as they would with that room', () => {
    const plain = layout(t, 1000);
    const roomy = layout(t, 1000, 0, 8);
    expect(roomy.dots.map((d) => [d.x, d.y])).toEqual(plain.dots.map((d) => [d.x, d.y]));
    expect(roomy.width).toBe(plain.width);
    expect(plain.dots.some((d) => d.quiet)).toBe(true);
    expect(roomy.dots.some((d) => d.quiet)).toBe(false);
    expect(layout(t, 1000, 0, 1)).toEqual(plain);
  });
});
