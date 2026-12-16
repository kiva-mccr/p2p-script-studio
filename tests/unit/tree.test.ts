import { describe, expect, it } from 'vitest';
import type { Version } from '../../src/lib/history';
import { fold, glides, layout, MAIN, newest, preview, roomFor, rowsLabel, sideLane, tree } from '../../src/lib/tree';

// A version by its id and parents; `series` makes it official.
function v(id: string, parents: string[], more: Partial<Version> = {}): Version {
  return { v: 1, id, parents, who: 'Sam', when: '2026-12-09T10:00:00Z', kind: 'edit', note: '', sha256: '', text: '', ...more };
}
const official = (id: string, parents: string[], series: 'r' | 'w' | 'ap' = 'r') => v(id, parents, { kind: 'review', note: 'Sent for review', official: true, series });
const chain = (n: number) => Array.from({ length: n }, (_, i) => v(`v${i}`, i ? [`v${i - 1}`] : []));

describe('tree', () => {
  it('puts saves on the working line and official versions on the main line', () => {
    const t = tree([v('a', []), v('b', ['a']), official('r', ['b']), v('c', ['r'])]);
    expect(t.branches.map((b) => [b.id, b.lane])).toEqual([[MAIN, 0], ['work', -1]]);
    expect(t.nodes.map((x) => [x.b, x.kind, x.tag, x.from, x.also])).toEqual([
      ['work', 'dot', '', -1, []],
      ['work', 'dot', '', 0, []],
      [MAIN, 'pill', 'r1', 1, []], // the first pill forks off the save it was made of
      ['work', 'dot', '', 1, []], // a save after an official version carries on from the save under it
    ]);
    expect(t.mine).toBe('work');
  });

  it('forks a named branch split off an official version from its pill, as the preview shows (#790)', () => {
    const t = tree([v('a', []), official('r', ['a']), v('b', ['r']), v('s', ['r'], { kind: 'split', branch: 'cut' }), v('c', ['s'], { branch: 'cut' })]);
    expect(t.nodes.map((x) => [x.b, x.from])).toEqual([['work', -1], [MAIN, 0], ['work', 0], ['cut', 1], ['cut', 3]]);
    // The preview of that Split Off draws its ghost from the pill too.
    const p = preview(tree([v('a', []), official('r', ['a']), v('b', ['r'])]), 1, [], 'cut');
    expect(p.nodes.at(-1)!.from).toBe(1);
  });

  it('joins a pill to the pill before it and to the save it was made of', () => {
    const t = tree([v('a', []), official('r1', ['a']), v('b', ['r1']), official('r2', ['b'])]);
    expect(t.nodes[3]).toMatchObject({ b: MAIN, from: 1, also: [2], tag: 'r2' });
  });

  it('starts a line for a second save made from the same version, and a merge closes it', () => {
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a'], { who: 'Ana' }), v('m', ['b', 'c'], { kind: 'merge' }), v('d', ['m'])]);
    expect(t.branches.map((b) => [b.id, b.who, b.lane, b.closed])).toEqual([['work', '', -1, false], ['side0', 'Ana', 1, true]]);
    expect(t.nodes[2]).toMatchObject({ b: 'side0', from: 0 });
    expect(t.nodes[3]).toMatchObject({ b: 'work', kind: 'ring', from: 1, also: [2] });
    expect(t.nodes[4]).toMatchObject({ b: 'work', from: 3 });
  });

  it('follows the version before in time when a parent is not there', () => {
    const t = tree([v('a', []), v('b', ['gone']), v('c', [])]);
    expect(t.nodes.map((x) => x.from)).toEqual([-1, 0, 1]);
    expect(t.branches.map((b) => b.id)).toEqual(['work']); // no main line until there is an official version
  });

  it('puts a named branch on a line of its own that can be worked in (HI-4c)', () => {
    const versions = [v('a', []), v('b', ['a']), v('s', ['a'], { kind: 'split', branch: 'cut' }), v('c', ['b']), v('d', ['s'], { branch: 'cut' })];
    const named = new Map([['cut', { name: 'Shorter cut', who: 'Ana' }]]);
    const t = tree(versions, named);
    expect(t.branches.map((b) => [b.id, b.name, b.who, b.lane, b.go])).toEqual([['work', 'Working line', '', -1, ''], ['cut', 'Shorter cut', 'Ana', 1, 'cut']]);
    expect(t.nodes.map((x) => [x.b, x.from])).toEqual([['work', -1], ['work', 0], ['cut', 0], ['work', 1], ['cut', 2]]);
    expect(t.mine).toBe('work'); // script.md, though the branch has the newest save
    expect(tree(versions, named, 'cut').mine).toBe('cut');
    expect(tree(versions).branches[1].name).toBe('Branch'); // its record not synced yet
    // Joined into the working line, a named branch stays open until its record says closed.
    const joined = [...versions, v('j', ['c', 'd'], { kind: 'merge' })];
    expect(tree(joined, named).branches[1].closed).toBe(false);
    expect(tree(joined, new Map([['cut', { name: 'Shorter cut', who: 'Ana', closed: '2026-12-09T10:05:00Z' }]])).branches[1].closed).toBe(true);
  });

  it('sends lines saved apart to alternate sides, further out each time', () => {
    expect([0, 1, 2, 3, 4].map(sideLane)).toEqual([1, -2, 2, -3, 3]);
  });
});

describe('newest', () => {
  it('keeps the newest nodes, renumbered, and marks a line that began earlier', () => {
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), v('d', ['b']), v('e', ['d', 'c'], { kind: 'merge' })]);
    const cut = newest(t, 2);
    expect(cut.start).toBe(3);
    expect(cut.tree.nodes.map((x) => [x.id, x.from, x.also, x.cut])).toEqual([['d', -1, [], true], ['e', 0, [], false]]);
    expect(cut.tree.branches.map((b) => b.id)).toEqual(['work']);
    expect(newest(t, 9)).toEqual({ tree: t, start: 0 });
  });
});

describe('fold', () => {
  const dots = (t: ReturnType<typeof fold>) => t.tree.nodes.map((x, k) => [x.id, x.from, t.members[k]]);

  it('folds a save into the dot before it while it changes rows that dot already changed', () => {
    const f = fold(tree(chain(5)), [null, ['a'], ['a'], ['a', 'b'], ['b']]);
    // v1 and v2 share row a; v3 is the first to change row b, so it starts a dot, and v4 folds into it
    expect(dots(f)).toEqual([['v0', -1, [0]], ['v1', 0, [1, 2]], ['v3', 1, [3, 4]]]);
  });

  it('never folds a save that changed no row, a pill, a merge, or a save on another line', () => {
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), v('m', ['b', 'c'], { kind: 'merge' }), official('r', ['m']), v('d', ['r']), v('e', ['d'])]);
    const f = fold(t, [null, ['x'], ['x'], ['x'], null, ['x'], []]);
    expect(f.members).toEqual([[0], [1], [2], [3], [4], [5], [6]]);
    expect(f.tree.nodes[3]).toMatchObject({ kind: 'ring', from: 1, also: [2] });
  });

  it('makes a tick of a save that only styled: it never folds, and nothing folds into it (HI-5)', () => {
    const f = fold(tree(chain(5)), [null, ['a'], ['a'], ['a'], ['a']], [false, false, true, true, false]);
    expect(f.members).toEqual([[0], [1], [2], [3], [4]]);
    expect(f.tree.nodes.map((x) => !!x.small)).toEqual([false, false, true, true, false]);
    // A pill is never a tick, whatever is asked.
    expect(fold(tree([v('a', []), official('r', ['a'])]), [null, null], [true, true]).tree.nodes[1].small).toBeUndefined();
  });

  it('gives a tick about a quarter of a dot\'s room, and no more than its own width to click (HI-5)', () => {
    const f = fold(tree(chain(5)), [null, null, null, null, null], [false, false, true, true, false]).tree;
    const l = layout(f, 1280);
    const steps = l.dots.slice(1).map((d, i) => d.x - l.dots[i].x);
    expect(steps).toEqual([64, 18, 18, 40]);
    expect(l.dots.map((d) => [d.small, d.half])).toEqual([[false, 22], [false, 22], [true, 9], [true, 9], [false, 22]]);
    // With no tick, nothing moves.
    expect(layout(tree(chain(5)), 1280).dots.map((d) => d.x)).toEqual([150, 214, 278, 342, 406]);
  });

  it('keeps every line joined to the dot its save folded into', () => {
    // b and c fold; the pill is made of c and the side line forks from b: both now hang off the one dot
    const t = tree([v('a', []), v('b', ['a']), v('c', ['b']), official('r', ['c']), v('s', ['b']), v('d', ['r'])]);
    const f = fold(t, [null, ['x'], ['x'], null, ['y'], ['z']]);
    expect(dots(f)).toEqual([['a', -1, [0]], ['b', 0, [1, 2]], ['r', 1, [3]], ['s', 1, [4]], ['d', 1, [5]]]);
  });
});

describe('rowsLabel', () => {
  it('names the rows, shorter where dots sit close', () => {
    expect(rowsLabel([])).toBe('');
    expect(rowsLabel([5])).toBe('Row 5');
    expect(rowsLabel([1, 3])).toBe('Rows 1, 3');
    expect(rowsLabel([1, 3], true)).toBe('1, 3');
    expect(rowsLabel([1, 2, 3, 4])).toBe('4 rows');
  });
});

describe('roomFor', () => {
  const at = (...xs: number[]) => xs.map((x) => ({ x, y: 10 }));
  it('keeps a label only where it clears the ones kept, newest first', () => {
    // 40 wide with 10 clear each side: labels 60 apart fit, 30 apart don't
    expect([...roomFor(at(0, 30, 60, 90), [40, 40, 40, 40], [], 10)].sort()).toEqual([1, 3]);
    expect([...roomFor(at(0, 60, 120), [40, 40, 40], [], 10)].sort()).toEqual([0, 1, 2]);
  });
  it('lets the dots in first claim their room before the newest', () => {
    expect([...roomFor(at(0, 30, 60, 90), [40, 40, 40, 40], [2], 10)].sort()).toEqual([0, 2]);
  });
  it('judges each line apart, and skips dots with no label', () => {
    const dots = [{ x: 0, y: 10 }, { x: 5, y: 80 }, { x: 200, y: 10 }];
    expect([...roomFor(dots, [40, 40, 0], [], 10)].sort()).toEqual([0, 1]);
  });
});

describe('layout', () => {
  it('runs time left to right with the working line above the main line', () => {
    const l = layout(tree([v('a', []), v('b', ['a']), official('r', ['b'])]), 1040);
    expect(l.dots.map((d) => d.x)).toEqual([150, 214, 278]);
    expect(l.dots[0].y).toBeLessThan(l.dots[2].y);
    expect(l.dots[0].y).toBe(l.dots[1].y);
    expect(l.lines).toHaveLength(2);
    expect(l.short).toBe(false);
  });

  it('is only as tall as the lanes in use', () => {
    expect(layout(tree(chain(3)), 1040).height).toBe(116);
    expect(layout(tree([...chain(3), official('r', ['v2'])]), 1040).height).toBe(192);
  });

  it('squeezes the older part of a long history and keeps the newest dots their room', () => {
    const l = layout(tree(chain(40)), 1040);
    const gaps = l.dots.slice(1).map((d, i) => d.x - l.dots[i].x);
    expect(Math.max(...gaps.slice(0, 27))).toBeLessThan(16);
    expect(new Set(gaps.slice(28))).toEqual(new Set([36]));
    expect(l.dots.at(-1)!.x).toBeLessThanOrEqual(1040 - 22);
    expect(l.dots[0]).toMatchObject({ tiny: true });
    expect(l.dots.at(-1)).toMatchObject({ tiny: false, half: 22 });
  });

  it('hops the lines a join crosses, with a white edge under the hop', () => {
    // c is saved apart, below the main line; the merge takes it into the working line, across the main line
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), official('r1', ['b']), v('d', ['b']), v('m', ['d', 'c'], { kind: 'merge' }), official('r2', ['m'])]);
    const l = layout(t, 1040);
    expect(l.lines.filter((x) => x.casing).length).toBeGreaterThan(0);
    const firstCasing = l.lines.findIndex((x) => x.casing);
    expect(l.lines.slice(firstCasing).filter((x) => !x.casing).every((x) => x.d.includes(' A'))).toBe(true);
    expect(l.lines.slice(0, firstCasing).some((x) => x.d.includes(' A'))).toBe(false);
  });

  it('draws the line the newest save is on wide', () => {
    const l = layout(tree([v('a', []), v('b', ['a']), v('c', ['a']), v('d', ['c'])]), 1040);
    expect(l.lines.map((x) => x.wide)).toEqual([false, true, true]);
  });

  it('a line that began before what is shown comes in from the left', () => {
    const l = layout(newest(tree(chain(5)), 2).tree, 1040);
    expect(l.lines[0].d).toBe(`M126 ${l.dots[0].y} L150 ${l.dots[0].y}`);
  });

  it('previews a join as one more dot, in dashes, in the place held open for it', () => {
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), v('d', ['b'])]);
    const plain = layout(t, 1040, 1);
    const shown = layout(preview(t, 3, [2]), 1040, 1);
    expect(shown.dots.slice(0, 4)).toEqual(plain.dots); // nothing moves when the preview shows
    expect(shown.dots[4]).toMatchObject({ x: plain.dots[3].x + 64, y: plain.dots[3].y });
    expect(shown.lines.filter((x) => x.dash)).toHaveLength(2); // from the base, and from the dot taken from
    expect(plain.lines.some((x) => x.dash)).toBe(false);
    expect(shown.lines.filter((x) => x.dash).every((x) => !x.wide)).toBe(true);
  });

  it('glides each line a join takes from onto the new dot\'s line (the join animation)', () => {
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), v('e', ['c']), v('d', ['b'])]);
    const shown = preview(t, 4, [3]);
    const l = layout(shown, 1040, 1);
    const [g] = glides(shown, l);
    expect(glides(shown, l)).toHaveLength(1);
    // Along the saved-apart line, from its first dot to the dot taken from, then up to the new dot's line.
    expect(g.d).toBe(`M${l.dots[2].x} ${l.dots[3].y} L${l.dots[3].x} ${l.dots[3].y}`);
    expect(g.color).toBe(shown.branches.find((b) => b.id === shown.nodes[3].b)!.color);
    expect(g.dy).toBe(l.dots[5].y - l.dots[3].y);
    expect(g.dy).not.toBe(0);
    expect(glides(t, layout(t, 1040, 1))).toEqual([]); // nothing to glide without a preview
  });

  it('previews Split Off as a dot on a new line, in the first lane free (HI-4c)', () => {
    const t = preview(tree(chain(3)), 0, [], 'Shorter cut');
    expect(t.branches.at(-1)).toMatchObject({ name: 'Shorter cut', lane: 1 });
    expect(t.nodes.at(-1)).toMatchObject({ kind: 'ghost', from: 0, b: t.branches.at(-1)!.id });
    const drawn = layout(t, 900, 1);
    expect(drawn.dots).toHaveLength(4);
    expect(drawn.dots[3].y).toBeGreaterThan(drawn.dots[0].y); // below the working line
    expect(drawn.names.map((n) => n.branch.name)).toContain('Shorter cut');
    // A lane already taken is passed over.
    const taken = tree([v('a', []), v('b', ['a']), v('s', ['a'], { branch: 'x' })]);
    expect(preview(taken, 0, [], 'Next').branches.at(-1)!.lane).toBe(-2);
  });

  it('draws a stretch two dashed lines would share only once', () => {
    // two dots on one side line, both taken from: only the nearer draws the way across
    const t = tree([v('a', []), v('b', ['a']), v('c', ['a']), v('d', ['c']), v('e', ['b'])]);
    const both = layout(preview(t, 4, [2, 3]), 1040, 1).lines.filter((x) => x.dash);
    const one = layout(preview(t, 4, [3]), 1040, 1).lines.filter((x) => x.dash);
    expect(both.map((x) => x.d)).toEqual(one.map((x) => x.d));
  });

  // Histories made at random: every number is a number, every dot is in the box, and no two dots share a place.
  it('holds for any history', () => {
    let seed = 7;
    const rand = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let run = 0; run < 150; run++) {
      const list: Version[] = [v('v0', [])];
      const size = 2 + rand(70);
      for (let i = 1; i < size; i++) {
        const dice = rand(10);
        const any = () => list[Math.max(0, list.length - 1 - rand(6))].id;
        if (dice < 5) list.push(v(`v${i}`, [list.at(-1)!.id]));
        else if (dice < 7) list.push(v(`v${i}`, [any()]));
        else if (dice < 8) list.push(official(`v${i}`, [list.at(-1)!.id], (['r', 'w', 'ap'] as const)[rand(3)]));
        else if (dice < 9) list.push(v(`v${i}`, [...new Set([any(), any(), any()])], { kind: 'merge' }));
        else list.push(v(`v${i}`, ['gone']));
      }
      for (const width of [640, 1040, 1600]) {
        // Some plain saves are ticks (HI-5): each third run.
        const whole = tree(list);
        const shown = newest(run % 3 ? whole : fold(whole, whole.nodes.map(() => null), whole.nodes.map(() => rand(3) === 0)).tree, 40).tree;
        const l = layout(shown, width);
        const where = `run ${run}, width ${width}`;
        expect(l.lines.every((x) => !/NaN|undefined|Infinity/.test(x.d)), where).toBe(true);
        expect(l.dots.every((d) => d.x >= 150 && d.x <= Math.max(width, 760) - 22 && d.y >= 22 && d.y <= l.height - 22), where).toBe(true);
        expect(new Set(l.dots.map((d) => `${d.x},${d.y}`)).size, where).toBe(l.dots.length);
        expect(l.names.every((x) => Number.isFinite(x.x) && Number.isFinite(x.y) && x.y >= 0), where).toBe(true);
      }
    }
  });
});
