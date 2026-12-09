// The speed readings (tests/speed/README.md): sums up the speed session's runs per sensor, and compares two sums.
//   node --experimental-strip-types scripts/speed.ts sum speed-results > speed.json
//   node --experimental-strip-types scripts/speed.ts compare main.json speed.json   (a Markdown table)
//   node --experimental-strip-types scripts/speed.ts row speed.json <commit> "<its message>"   (a line of index.csv)
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Reading = { name: string; ms: number };
export type Stat = { median: number; p95: number; count: number };
/** Rate ("1", "4") → sensor name → its numbers. `count` is readings per run. */
export type Sum = { rates: Record<string, Record<string, Stat>>; unread: string[] };

// Below this, or a change smaller than this share, is the cloud machine's own wobble, not the code.
const FLOOR_MS = 2;
const NOISE = 0.2;

const round = (n: number) => Math.round(n * 10) / 10;
const at = (sorted: number[], share: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

/** Runs (each its readings) at each rate → median, p95 and readings per run of every sensor. */
export function sum(runs: Record<string, Reading[][]>, named: string[] = []): Sum {
  const rates: Sum['rates'] = {};
  const seen = new Set<string>();
  for (const [rate, list] of Object.entries(runs)) {
    const byName = new Map<string, number[]>();
    for (const r of list.flat()) {
      if (!byName.has(r.name)) byName.set(r.name, []);
      byName.get(r.name)!.push(r.ms);
      seen.add(r.name);
    }
    rates[rate] = Object.fromEntries([...byName].sort(([a], [b]) => a.localeCompare(b)).map(([name, ms]) => {
      ms.sort((a, b) => a - b);
      return [name, { median: round(at(ms, 0.5)), p95: round(at(ms, 0.95)), count: round(ms.length / list.length) }];
    }));
  }
  return { rates, unread: named.filter((n) => !seen.has(n)).sort() };
}

/** "+35%" or "-12%", with "~" in front when it is within the noise. */
function change(before: number, after: number): { text: string; size: number } {
  if (Math.max(before, after) < FLOOR_MS) return { text: '~', size: 0 };
  const share = (after - before) / Math.max(before, 0.1);
  const text = `${share >= 0 ? '+' : ''}${Math.round(share * 100)}%`;
  return Math.abs(share) < NOISE ? { text: `~${text}`, size: 0 } : { text, size: Math.abs(share) };
}

/** A Markdown table per rate: each sensor's median before and after, the biggest real changes first. */
export function compare(before: Sum | null, after: Sum): string {
  const out: string[] = [];
  for (const [rate, now] of Object.entries(after.rates)) {
    const was = before?.rates[rate] ?? {};
    const rows = Object.entries(now).map(([name, s]) => {
      const b = was[name];
      const c = b ? change(b.median, s.median) : { text: 'new', size: 0 };
      return { size: c.size, line: `| ${name} | ${b ? b.median : ''} | ${s.median} | ${c.text} | ${s.p95} | ${s.count} |` };
    });
    for (const name of Object.keys(was)) if (!now[name]) rows.push({ size: 0, line: `| ${name} | ${was[name].median} | | gone | | |` });
    rows.sort((a, b) => b.size - a.size);
    const moved = rows.filter((r) => r.size > 0).length;
    out.push(`### Processor ${rate}× slower: ${moved} of ${rows.length} sensors moved more than ${NOISE * 100}%`, '',
      '| Sensor | Main, median ms | This, median ms | Change | This, p95 ms | Readings a run |', '|---|---|---|---|---|---|',
      ...rows.map((r) => r.line), '');
  }
  if (after.unread.length) out.push(`Not reached by the session (${after.unread.length}): ${after.unread.join(', ')}`, '');
  return out.join('\n');
}

// The few sensors index.csv keeps a column for, at each rate: what a person waits for most (the roadmap's chart).
const HEADLINE = ['startup', 'input to frame', 'scroll frame', 'tab: Review', 'tab: History', 'save', 'export: fdx'];
const RATES = ['1', '4'];

/** index.csv's first line, then one line a merge: when, the commit, its PR, and each headline sensor's median. */
export const header = () => ['date', 'commit', 'pr', ...RATES.flatMap((r) => HEADLINE.map((n) => `${n} ${r}x`))].join(',');
export function row(s: Sum, commit: string, message: string, date = new Date().toISOString().slice(0, 10)): string {
  const pr = message.match(/\(#(\d+)\)/)?.[1] ?? '';
  return [date, commit.slice(0, 7), pr, ...RATES.flatMap((r) => HEADLINE.map((n) => s.rates[r]?.[n]?.median ?? ''))].join(',');
}

/** Every sensor named in the code with a fixed name (lib/sense.md): sense, sensed, sample, opens, shows, timed, and sense.ts's own (after, frame). */
export function namedSensors(src: string): string[] {
  const names = new Set<string>();
  for (const entry of readdirSync(src, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(ts|svelte)$/.test(entry.name)) continue;
    for (const m of readFileSync(join(entry.parentPath, entry.name), 'utf8').matchAll(/\b(?:sensed?|sample|opens|opening|shows|timed|after|frame)\('([^'…]+)'/g)) names.add(m[1]);
  }
  return [...names];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what, a, b] = process.argv.slice(2);
  if (what === 'sum') {
    const runs: Record<string, Reading[][]> = {};
    for (const file of readdirSync(a).filter((f) => /^\d+x-\d+\.json$/.test(f)).sort()) {
      (runs[file.split('x')[0]] ??= []).push(JSON.parse(readFileSync(join(a, file), 'utf8')));
    }
    console.log(JSON.stringify(sum(runs, namedSensors('src')), null, 1));
  } else if (what === 'compare') {
    const read = (f: string): Sum | null => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
    console.log(compare(read(a), read(b)!));
  } else if (what === 'row') {
    console.log(row(JSON.parse(readFileSync(a, 'utf8')), b, process.argv[5] ?? ''));
  } else if (what === 'header') {
    console.log(header());
  } else {
    console.error('Use: speed.ts sum <folder> | compare <before.json> <after.json> | row <sum.json> <commit> <message> | header');
    process.exit(1);
  }
}
