// Sensors (the core rebuild; the user, 2026-12-08: "add sensors to functions/actions… turn them on for debugging…
// multivariate path analysis to plan optimizations based on the finished product"). `sense(name, run)` runs `run` and,
// while the sensors are on, records how long it took, what it ran inside (its path), what the person did just
// before, and the conditions at that moment (rows in the script, which tab…). Off, it only calls `run`.
// Readings hold names and numbers, never the script's words.

import { copiesRead, filesRead } from './read';
import { rowsMade } from './rowmemo';

export type Value = number | boolean | string;
export type Reading = {
  id: number;
  parent: number; // the reading it ran inside (0: none)
  name: string;
  path: string; // "typing > save > writeScript": every sensor it ran inside, then its own name
  at: number; // ms since the page opened
  ms: number; // start to end (for something that waits, until it is done)
  self: number; // ms not spent in the sensors inside it
  waits: boolean; // it returned a promise: `ms` includes waiting for the folder, not only work
  input: string; // what the person did in the second before it started ("keydown", "click"…), '' if nothing
  since: number; // ms from that to its start
  during: string; // what was still waiting (sensors that returned a promise) when it started: "save+check"
  data: Record<string, Value>; // the conditions, and anything the sensor adds
};

type Open = { id: number; parent: number; name: string; path: string; at: number; inside: number; input: string; since: number; during: string };

const MOST = 100_000; // readings kept; the oldest go first
const NEAR = 1000; // an input counts as the cause of what starts within this many ms
let on = false;
let count = 0;
let readings: Reading[] = [];
const stack: Open[] = [];
const waiting = new Map<number, string>();
const ambient = new Set<() => Record<string, Value>>();
let lastInput = { type: '', at: -Infinity };
let listening = false;
const now = () => performance.now();

function begin(name: string): Open {
  const parent = stack.at(-1);
  const at = now();
  const near = at - lastInput.at < NEAR;
  const open: Open = {
    id: ++count, parent: parent?.id ?? 0, name, path: parent ? `${parent.path} > ${name}` : name, at, inside: 0,
    input: near ? lastInput.type : '', since: near ? Math.round(at - lastInput.at) : 0, during: [...new Set(waiting.values())].join('+'),
  };
  stack.push(open);
  return open;
}

// The sensor's own run is over: off the stack, its time counted as "inside" for the one around it.
function leave(open: Open): number {
  const ms = now() - open.at;
  const i = stack.lastIndexOf(open);
  if (i >= 0) stack.splice(i, 1);
  const around = stack.at(-1);
  if (around && around.id === open.parent) around.inside += ms;
  return ms;
}

function record(open: Open, ms: number, self: number, waits: boolean, data?: () => Record<string, Value>): void {
  let conditions: Record<string, Value> = {};
  try { for (const read of ambient) Object.assign(conditions, read());
    Object.assign(conditions, data?.()); } catch { /* a sensor never breaks what it measures */ }
  readings.push({ id: open.id, parent: open.parent, name: open.name, path: open.path, at: round(open.at), ms: round(ms), self: round(Math.max(0, self)), waits, input: open.input, since: open.since, during: open.during, data: conditions });
  if (readings.length > MOST) readings = readings.slice(-MOST / 2);
  try { performance.measure(`sense: ${open.path}`, { start: open.at, duration: ms }); } catch { /* an older browser, or Node */ }
}

const round = (ms: number) => Math.round(ms * 100) / 100;

// Runs `run`, timed while the sensors are on. `data` adds this sensor's own numbers (how many rows it went through).
export function sense<T>(name: string, run: () => T, data?: () => Record<string, Value>): T {
  if (!on) return run();
  const open = begin(name);
  let result: T;
  try {
    result = run();
  } catch (error) {
    const ms = leave(open);
    record(open, ms, ms - open.inside, false, () => ({ ...data?.(), failed: true }));
    throw error;
  }
  const ms = leave(open);
  if (result instanceof Promise) {
    waiting.set(open.id, name);
    const done = (failed: boolean) => {
      waiting.delete(open.id);
      record(open, now() - open.at, ms - open.inside, true, failed ? () => ({ ...data?.(), failed: true }) : data);
    };
    result.then(() => done(false), () => done(true));
  } else record(open, ms, ms - open.inside, false, data);
  return result;
}

// A function with a sensor around it: `export const parseScript = sensed('parseScript', parse)`.
export function sensed<F extends (...args: any[]) => unknown>(name: string, run: F, data?: (...args: Parameters<F>) => Record<string, Value>): F {
  return ((...args: Parameters<F>) => (on ? sense(name, () => run(...args), data && (() => data(...args))) : run(...args))) as F;
}

// What the person does, and how long until the page has drawn after it ("input to frame": what typing feels like).
function listen(): void {
  if (listening || typeof addEventListener !== 'function' || typeof requestAnimationFrame !== 'function') return;
  listening = true;
  for (const type of ['keydown', 'input', 'pointerdown', 'click', 'wheel', 'drop', 'paste']) {
    addEventListener(type, () => {
      if (!on) return;
      const at = now();
      lastInput = { type, at };
      if (type !== 'keydown' && type !== 'click') return;
      requestAnimationFrame(() => setTimeout(() => {
        const open: Open = { id: ++count, parent: 0, name: 'input to frame', path: 'input to frame', at, inside: 0, input: type, since: 0, during: [...new Set(waiting.values())].join('+') };
        record(open, now() - at, 0, false);
      }));
    }, { capture: true, passive: true });
  }
}

export type Sum = { path: string; count: number; total: number; self: number; mean: number; p95: number; max: number };

export const sensors = {
  get isOn() { return on; },
  // `keep`: stay on after a reload (this browser only).
  on(keep = false): void {
    on = true;
    listen();
    if (keep) try { localStorage.setItem('sensors', 'on'); } catch { /* no storage */ }
  },
  off(): void {
    on = false;
    stack.length = 0;
    waiting.clear();
    try { localStorage.removeItem('sensors'); } catch { /* no storage */ }
  },
  clear(): void { readings = []; },
  readings: (): Reading[] => readings,
  // The conditions every reading carries, added by each screen that knows some (blocks, tab, timeline open) while it
  // is open: returns how to take them away again. In a component, read state inside `untrack`, or a sensor in a
  // $derived makes it depend on the conditions.
  conditions(read: () => Record<string, Value>): () => void {
    ambient.add(read);
    return () => void ambient.delete(read);
  },
  // Each path's count and times, the costliest first. `where` keeps some readings: (r) => r.input === 'keydown'.
  summary(where: (r: Reading) => boolean = () => true): Sum[] {
    const by = new Map<string, Reading[]>();
    for (const r of readings) if (where(r)) by.set(r.path, [...(by.get(r.path) ?? []), r]);
    return [...by].map(([path, list]) => {
      const ms = list.map((r) => r.ms).sort((a, b) => a - b);
      const total = ms.reduce((a, b) => a + b, 0);
      return { path, count: list.length, total: round(total), self: round(list.reduce((a, r) => a + r.self, 0)), mean: round(total / list.length), p95: ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.95))], max: ms.at(-1)! };
    }).sort((a, b) => b.self - a.self);
  },
  // Row results made so far (lib/rowmemo.ts): the speed guard counts them per key press.
  rowsMade,
  // Files read from a folder so far (lib/read.ts).
  filesRead,
  // Of those, how many were read from a copy on this computer (lib/localcopies.svelte.ts).
  copiesRead,
  // Every reading as a table, one column per condition, for a spreadsheet or a statistics program.
  csv(): string {
    const keys = [...new Set(readings.flatMap((r) => Object.keys(r.data)))].sort();
    const cell = (v: Value | undefined) => (v === undefined ? '' : typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` : String(v));
    const head = ['id', 'parent', 'path', 'name', 'at', 'ms', 'self', 'waits', 'input', 'since', 'during', ...keys];
    return [head.join(','), ...readings.map((r) => [r.id, r.parent, cell(r.path), cell(r.name), r.at, r.ms, r.self, r.waits, cell(r.input), r.since, cell(r.during), ...keys.map((k) => cell(r.data[k]))].join(','))].join('\n') + '\n';
  },
};

// On from the start when this browser was told to keep them on; `sensors` is on the window for the console and tests.
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('sensors') === 'on') sensors.on();
  if (typeof window !== 'undefined') (window as unknown as { sensors: typeof sensors }).sensors = sensors;
} catch { /* storage refused */ }

// A file's kind for a reading ("md", "mp4"): never its name, which can say what the script is about.
export const kind = (name: string): string => (/\.([A-Za-z0-9]{1,8})$/.exec(name)?.[1] ?? '').toLowerCase();
