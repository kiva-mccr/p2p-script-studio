// History as a timeline (HI-4a): which line each version sits on, and where every dot, pill and line is drawn.
// Nothing here reads or writes a file: it is worked out from the versions as they are.

import { isOfficial, versionNames, type Version } from './history';

// `go`: the branch a line can be worked in (HI-4c): '' is script.md, an id a named branch; none for the other lines.
type Branch = { id: string; name: string; who: string; lane: number; closed: boolean; color: string; go?: string };
// `from` is the dot a node continues (-1: none in sight), `also` the dots it took from as well; `cut` says its line
// comes from further back than what is shown.
// `small`: a save that only changed how the video looks (HI-5), drawn as a tick in a quarter of a dot's room.
type Node = { id: string; b: string; from: number; also: number[]; kind: 'dot' | 'pill' | 'ring' | 'ghost'; tag: string; cut: boolean; small?: true };
export type Tree = { nodes: Node[]; branches: Branch[]; mine: string };

export const MAIN = 'main';
const WORK = 'work';
const COLORS = { main: '#141414', work: '#2a5bd7', side: ['#b45309', '#6b3fa0', '#0f766e'] };

// The lane of the k-th line saved apart: below the main line, then above the working line, further out each time.
export const sideLane = (k: number) => (k % 2 ? -((k + 1) / 2 + 1) : k / 2 + 1);

// Versions (oldest first) as lines. Official versions are the pills of the main line. Everything else is on the
// working line, following the version it was made from (an official one counts as the save it was made of). A
// second save made from the same version starts a line of its own, and a merge closes the line it took in.
// A version saved in a named branch (HI-4c) is on that branch's line, named from `named`. `mine`: the branch this
// person works in ('' is script.md).
export function tree(versions: Version[], named = new Map<string, { name: string; who: string; closed?: string }>(), mine = ''): Tree {
  const names = versionNames(versions);
  const index = new Map(versions.map((v, i) => [v.id, i]));
  const branches: Branch[] = [{ id: MAIN, name: 'Main line', who: 'reviewed', lane: 0, closed: false, color: COLORS.main }];
  const nodes: Node[] = [];
  const work: number[] = []; // the save each version stands for: itself, or for an official one the save under it
  const tip = new Map<string, number>(); // each line's newest dot
  let official = -1;
  let sides = 0;
  const line = (id: string, name: string, who: string, lane: number, color: string, go?: string) => (branches.push({ id, name, who, lane, closed: false, color, go }), id);
  versions.forEach((v, i) => {
    // A version whose parent can't be found (a file not synced yet) follows the one before it in time, as History does.
    const known = v.parents.flatMap((id) => { const k = index.get(id); return k !== undefined && k < i ? [k] : []; });
    const parents = known.length ? known : i ? [i - 1] : [];
    const under = parents.length ? work[parents[0]] : -1;
    if (isOfficial(v)) {
      work.push(under);
      const from = official >= 0 ? official : under;
      nodes.push({ id: v.id, b: MAIN, from, also: under >= 0 && under !== from ? [under] : [], kind: 'pill', tag: names.get(v.id) ?? '', cut: false });
      official = i;
      return;
    }
    work.push(i);
    let b: string;
    if (v.branch) b = tip.has(v.branch) ? v.branch : line(v.branch, named.get(v.branch)?.name ?? 'Branch', named.get(v.branch)?.who ?? v.who, sideLane(sides), COLORS.side[sides++ % COLORS.side.length], v.branch);
    else if (under < 0) b = tip.has(WORK) ? WORK : line(WORK, 'Working line', '', -1, COLORS.work, '');
    else if (tip.get(nodes[under].b) === under) b = nodes[under].b;
    else b = line(`side${sides}`, 'Saved apart', v.who, sideLane(sides), COLORS.side[sides++ % COLORS.side.length]);
    const also = [...new Set(parents.slice(1).map((p) => work[p]))].filter((p) => p >= 0 && p !== under);
    // A named branch split off an official version forks from its pill, as Split Off's preview showed (#790).
    const pill = v.branch && b === v.branch && tip.get(b) === undefined && parents.length && isOfficial(versions[parents[0]]) ? parents[0] : -1;
    nodes.push({ id: v.id, b, from: pill >= 0 ? pill : under, also, kind: also.length ? 'ring' : 'dot', tag: '', cut: false });
    tip.set(b, i);
    // A line whose newest dot was taken into another has ended.
    // A named branch (HI-4c) ends only when its record says so: it can be joined from and worked on after.
    for (const p of also) {
      const taken = branches.find((c) => c.id === nodes[p].b)!;
      if (tip.get(taken.id) === p && taken.id !== b && !taken.go) taken.closed = true;
    }
  });
  for (const b of branches) if (named.get(b.id)?.closed) b.closed = true;
  // The main line is there once there is an official version.
  const used = new Set(nodes.map((x) => x.b));
  // This person's line: the one their branch's newest save is on.
  const found = versions.findLastIndex((v) => (v.branch ?? '') === mine);
  const last = found >= 0 ? found : versions.length - 1;
  return { nodes, branches: branches.filter((b) => used.has(b.id)), mine: nodes.length ? nodes[work[last] >= 0 ? work[last] : last].b : MAIN };
}

// The newest `count` nodes of a tree, and how many were left off. A line that started earlier is `cut`.
export function newest(t: Tree, count: number): { tree: Tree; start: number } {
  const start = Math.max(t.nodes.length - count, 0);
  if (!start) return { tree: t, start };
  const nodes = t.nodes.slice(start).map((x) => ({
    ...x,
    from: x.from >= start ? x.from - start : -1,
    also: x.also.filter((p) => p >= start).map((p) => p - start),
    cut: x.from >= 0 && x.from < start,
  }));
  const used = new Set(nodes.map((x) => x.b));
  return { tree: { nodes, branches: t.branches.filter((b) => used.has(b.id)), mine: t.mine }, start };
}

// One dot per row first changed (the user's pick, 2026-12-09): a save folds into the dot before it on its line when
// it changed only rows that dot already changed. `keys[i]` is the rows node i changed, or null for one that never
// folds. `members` lists, for each dot left, the nodes it stands for, oldest first. `small[i]` makes node i a tick
// (HI-5): it never folds, and nothing folds into it.
export function fold(t: Tree, keys: (string[] | null)[], small: boolean[] = []): { tree: Tree; members: number[][] } {
  const place: number[] = []; // each node's dot in the folded list
  const rows: (Set<string> | null)[] = [];
  const members: number[][] = [];
  const nodes: Node[] = [];
  t.nodes.forEach((x, i) => {
    const tick = x.kind === 'dot' && small[i];
    const mine = x.kind === 'dot' && !tick && keys[i]?.length ? keys[i] : null;
    const g = x.from >= 0 ? place[x.from] : -1;
    if (mine && g >= 0 && nodes[g].b === x.b && members[g].at(-1) === x.from && mine.every((k) => rows[g]?.has(k))) {
      place.push(g);
      members[g].push(i);
      return;
    }
    place.push(nodes.length);
    nodes.push({ ...x, from: g, also: [...new Set(x.also.map((p) => place[p]))].filter((p) => p !== g), ...(tick ? { small: true as const } : {}) });
    members.push([i]);
    rows.push(mine && new Set(mine));
  });
  return { tree: { ...t, nodes }, members };
}

// What a join would make, before it is made: one more dot after `from` on its line, taking from `also`. It is
// drawn by the same code as every real dot, only in dashes, so what is seen before a join is what is got after.
// `apart`: the name of a new line it would start instead (Split Off, HI-4c), in the first lane free.
export function preview(t: Tree, from: number, also: number[], apart?: string): Tree {
  const node = (b: string): Node => ({ id: 'preview', b, from, also, kind: 'ghost', tag: '', cut: false });
  if (apart === undefined) return { ...t, nodes: [...t.nodes, node(t.nodes[from].b)] };
  let k = 0;
  while (t.branches.some((b) => b.lane === sideLane(k))) k++;
  const line: Branch = { id: 'preview', name: apart, who: '', lane: sideLane(k), closed: false, color: COLORS.side[k % COLORS.side.length] };
  return { ...t, nodes: [...t.nodes, node(line.id)], branches: [...t.branches, line] };
}

// A dot's label: the rows its version changed. `short` drops the word where dots sit close.
export function rowsLabel(numbers: number[], short = false): string {
  if (!numbers.length) return '';
  if (numbers.length > 3) return `${numbers.length} rows`;
  return (short ? '' : numbers.length > 1 ? 'Rows ' : 'Row ') + numbers.join(', ');
}

// Which dots show their label (HI-8, option B of the mock-up, 2026-12-14): a label shows only where it keeps `gap`
// clear on each side of every label already kept on its line (the same `y`). The dots in `first` (lit, official,
// this person's newest) claim their room first, then the rest from the newest back. A width of 0 has no label.
// Widths, places and the gap are in one unit (the drawing's); the rest show on hover.
export function roomFor(dots: { x: number; y: number }[], widths: number[], first: number[], gap: number): Set<number> {
  const kept = new Map<number, [number, number][]>();
  const shown = new Set<number>();
  const rest = dots.map((_, k) => dots.length - 1 - k);
  for (const k of [...first, ...rest]) {
    if (shown.has(k) || !(widths[k] > 0) || !dots[k]) continue;
    const { x, y } = dots[k];
    const span: [number, number] = [x - widths[k] / 2 - gap, x + widths[k] / 2 + gap];
    const line = kept.get(y) ?? [];
    if (line.some(([a, b]) => span[0] < b && span[1] > a)) continue;
    kept.set(y, [...line, span]);
    shown.add(k);
  }
  return shown;
}

type Line = { d: string; color: string; casing: boolean; wide: boolean; dash: boolean };
type Dot = { x: number; y: number; half: number; tiny: boolean; small: boolean };
type Name = { x: number; y: number; branch: Branch };
export type Layout = { width: number; height: number; lines: Line[]; dots: Dot[]; names: Name[]; short: boolean };

const LEFT = 150; // room for the main line's name
const SIDES = 210; // LEFT and the room after the newest dot
const STEP = 64; // between two dots when there is room
const LANE = 76; // between two lines
const NEAR = 12; // in a long history the newest dots keep NEAR_STEP each, and the older ones share what is left
const NEAR_STEP = 36;
const TIGHT = 26; // a step under this squeezes the older part
const NARROWEST = 760; // under this the drawing is wider than the box, and is dragged to see the rest
const TICK = 0.28; // a tick's room, as a part of a dot's (HI-5): 18 px of 64
const AFTER_TICK = 0.625; // a dot's room after a tick: 40 px of 64

// Where everything is drawn, in a box `width` wide: time runs left to right, the main line through the middle.
// `room` holds places open after the newest dot (for a preview), so nothing moves under the pointer when one shows.
// `z` is how much more room each dot has on screen than its size there (History's zoom, lib/panzoom.svelte.md): it
// moves nothing, it only lets squeezed dots and their labels show as they would with that much room.
export function layout(t: Tree, wide: number, room = 0, z = 1): Layout {
  const width = Math.max(wide, NARROWEST);
  const { nodes, branches } = t;
  const n = nodes.length;
  const branch = new Map(branches.map((b) => [b.id, b]));
  const of = (x: Node) => branch.get(x.b)!;
  const dotsOf = new Map<string, number[]>(branches.map((b) => [b.id, []]));
  nodes.forEach((x, i) => dotsOf.get(x.b)!.push(i));

  // Where each line runs: from its first dot (or the dot it forked from) to the last dot that uses it.
  const ext = new Map(branches.map((b) => [b.id, { a: Infinity, z: -1 }]));
  nodes.forEach((x, i) => {
    const e = ext.get(x.b)!;
    e.z = Math.max(e.z, i);
    e.a = Math.min(e.a, x.cut ? -1 : i);
    if (x.from >= 0 && nodes[x.from].b !== x.b) e.a = Math.min(e.a, x.from);
    for (const p of x.also) ext.get(nodes[p].b)!.z = Math.max(ext.get(nodes[p].b)!.z, i);
  });

  // Lanes bend: once a closed line has ended, the lines outside it move one lane in.
  const laneOf = (b: Branch, i: number) => {
    if (!b.lane) return 0;
    const inside = branches.filter((c) => c.lane && c.id !== b.id && c.lane > 0 === b.lane > 0 && Math.abs(c.lane) < Math.abs(b.lane) && !(c.closed && i > ext.get(c.id)!.z));
    return Math.sign(b.lane) * (inside.length + 1);
  };
  const lanes = nodes.map((x, i) => laneOf(of(x), i));
  // Only the lanes in use take room: without an official version there is no main line to leave room for.
  const minLane = n ? Math.min(...lanes) : 0;
  const maxLane = n ? Math.max(...lanes) : 0;

  // A long history stays in the box: the newest dots keep their room, everything older is squeezed on the left.
  const track = width - SIDES;
  // Each node's place, counted in dots' rooms: a tick takes a part of one, and so does the dot after it.
  const at: number[] = [];
  nodes.forEach((x, i) => at.push(i ? at[i - 1] + (x.small ? TICK : nodes[i - 1].small ? AFTER_TICK : 1) : 0));
  const slots = (n ? at[n - 1] + 1 : 0) + (nodes.at(-1)?.kind === 'ghost' ? Math.max(room - 1, 0) : room);
  const even = Math.min(STEP, Math.floor(track / Math.max(slots, 1)));
  const old = even < TIGHT ? Math.max(slots - NEAR, 0) : 0;
  const step = old ? NEAR_STEP : even;
  const tight = old ? (track - NEAR * NEAR_STEP) / old : step;
  const T = (i: number) => Math.round(LEFT + (at[i] < old ? at[i] * tight : old * tight + (at[i] - old) * step));
  const cy = 64 - minLane * LANE;
  const L = (lane: number) => cy + lane * LANE;
  const P = (t: number, l: number) => `${t} ${l}`;

  // The lane a line is on above a given dot: it bends halfway between two of its dots.
  const lineLane = (b: Branch, ti: number) => {
    const own = dotsOf.get(b.id)!;
    const prev = own.findLast((k) => k <= ti) ?? -1;
    const next = own.find((k) => k > ti) ?? -1;
    if (prev < 0) return next < 0 ? laneOf(b, ti) : lanes[next];
    if (next < 0 || lanes[prev] === lanes[next]) return lanes[prev];
    return T(ti) < (T(prev) + T(next)) / 2 ? lanes[prev] : lanes[next];
  };
  // The lines an upright at dot `ti` crosses between two lanes, in the order it meets them.
  const hops = (ti: number, la: number, lb: number) => {
    const lo = Math.min(la, lb);
    const hi = Math.max(la, lb);
    return branches
      .filter((b) => ext.get(b.id)!.a < ti && ti < ext.get(b.id)!.z)
      .map((b) => lineLane(b, ti))
      .filter((l) => l > lo && l < hi)
      .sort((a, c) => (lb > la ? a - c : c - a));
  };

  const under: Line[] = [];
  const casings: Line[] = [];
  const over: Line[] = [];
  // A bridge is an arc with a thin white edge, so the line it hops shows through; arcs shrink where lines sit close.
  const bridges = (t: number, crossed: number[], s: number, k: number) => {
    const r = at[k] < old ? Math.max(4, Math.min(9, Math.floor(tight / 2) - 2)) : 9;
    return crossed.map((lane) => {
      const h = L(lane);
      const arc = ` L${P(t, h - s * r)} A${r} ${r} 0 0 1 ${P(t, h + s * r)}`;
      casings.push({ d: `M${P(t, h - s * (r + 3))}${arc} L${P(t, h + s * (r + 3))}`, color: '#ffffff', casing: true, wide: false, dash: false });
      return arc;
    }).join('');
  };
  nodes.forEach((x, i) => {
    const b = of(x);
    const t2 = T(i);
    const l2 = L(lanes[i]);
    const dash = x.kind === 'ghost';
    const own = b.id === t.mine && !dash;
    if (x.cut) under.push({ d: `M${P(LEFT - 24, l2)} L${P(t2, l2)}`, color: b.color, casing: false, wide: own, dash });
    [...(x.from >= 0 ? [x.from] : []), ...x.also].forEach((pi) => {
      const first = pi === x.from;
      const pb = of(nodes[pi]);
      const t1 = T(pi);
      const l1 = L(lanes[pi]);
      const s = l2 > l1 ? 1 : -1;
      // Corners never get rounder than the room they have.
      const r = Math.max(2, Math.min(14, Math.floor(Math.abs(t2 - t1) / 2), l1 === l2 ? 14 : Math.floor(Math.abs(l2 - l1) / 2)));
      const line = (d: string, color: string, hopped = false, thick = false) => (hopped ? over : under).push({ d, color, casing: false, wide: thick, dash });
      if (l1 === l2) {
        // The next dot along a lane: straight. A dot taken from on the same lane: an arch over the line.
        if (first) return void line(`M${P(t1, l1)} L${P(t2, l2)}`, b.color, false, own);
        const off = l1 + (lanes[i] > 0 ? 30 : -30);
        return void line(`M${P(t1, l1)} C${P(t1, off)} ${P(t2, off)} ${P(t2, l2)}`, pb.color);
      }
      if (first && pb.id === b.id) {
        // The same line, moved a lane in: a bend halfway.
        const tm = Math.round((t1 + t2) / 2);
        return void line(`M${P(t1, l1)} L${P(tm - r, l1)} Q${P(tm, l1)} ${P(tm, l1 + s * r)} L${P(tm, l2 - s * r)} Q${P(tm, l2)} ${P(tm + r, l2)} L${P(t2, l2)}`, b.color, false, own);
      }
      if (first) {
        // A line forking off: straight across the lanes at the dot it comes from, then along its own.
        const crossed = hops(pi, lanes[pi], lanes[i]);
        return void line(`M${P(t1, l1)}${bridges(t1, crossed, s, pi)} L${P(t1, l2 - s * r)} Q${P(t1, l2)} ${P(t1 + r, l2)} L${P(t2, l2)}`, b.color, crossed.length > 0, own);
      }
      // A dot taken from: along its own line, then across the lanes at the dot that took it. Dashes drawn over
      // dashes look darker, so on a preview a stretch two lines would share is drawn once: of the dots on one lane
      // only the nearest draws, and only the farthest lane on each side draws the way down to the dot.
      const across = `M${P(t1, l1)} L${P(t2 - r, l1)} Q${P(t2, l1)} ${P(t2, l1 + s * r)}`;
      const rest = dash ? x.also.filter((q) => q !== pi) : [];
      if (rest.some((q) => lanes[q] === lanes[pi] && q > pi)) return;
      const out = (q: number) => lanes[q] - lanes[i];
      if (rest.some((q) => out(q) * out(pi) > 0 && Math.abs(out(q)) > Math.abs(out(pi)))) return void line(across, pb.color);
      const crossed = hops(i, lanes[pi], lanes[i]);
      line(`${across}${bridges(t2, crossed, s, i)} L${P(t2, l2)}`, pb.color, crossed.length > 0);
    });
  });

  const roomy = tight * z;
  const dots = nodes.map((x, i) => ({
    x: T(i),
    y: L(lanes[i]),
    half: x.small ? Math.min(9, Math.max(2, Math.round(((at[i] < old ? roomy : step * z) * TICK) / 2))) : at[i] < old && roomy < 44 ? Math.max(4, Math.floor(roomy / 2)) : 22,
    tiny: at[i] < old && roomy < 16,
    small: !!x.small,
  }));
  const names = branches.map((b) => {
    const first = dotsOf.get(b.id)![0] ?? -1;
    return b.id === MAIN ? { x: 16, y: L(0) - 20, branch: b } : { x: T(first) - 6, y: L(first < 0 ? 0 : lanes[first]) - 40, branch: b };
  });
  // Lines that hop go on top, over the white edges of their bridges.
  return { width, height: cy + maxLane * LANE + 52, lines: [...under, ...casings, ...over], dots, names, short: step * z < 44 };
}

// The join animation (agreed 2026-12-10): on Join Lines each line the preview takes from glides into the line the
// new dot is on. One stretch per dot taken from, along its own line from the first dot of it drawn: `dy` is how far
// it moves to reach the new dot's line.
export function glides(t: Tree, l: Layout): { d: string; color: string; dy: number }[] {
  const k = t.nodes.length - 1;
  const ghost = t.nodes[k];
  if (ghost?.kind !== 'ghost') return [];
  return ghost.also.map((p) => {
    const b = t.nodes[p].b;
    const first = t.nodes.findIndex((x) => x.b === b);
    const a = t.nodes[first].cut ? LEFT - 24 : l.dots[first].x;
    const { x, y } = l.dots[p];
    return { d: `M${Math.min(a, x - 12)} ${y} L${x} ${y}`, color: t.branches.find((c) => c.id === b)!.color, dy: l.dots[k].y - y };
  });
}
