// The speed-readings branch's README (RM-2, RM-3): the steps being worked on, what shipped, and charts of the app's
// size and speed, from the branch's tally.csv, index.csv and steps.json. Only what is public: no plans' notes.
//   node --experimental-strip-types scripts/readings.ts <the branch's folder>   (writes README.md and charts/)
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sizeSpec, speedSpec, svg } from './charts.ts';

type Row = Record<string, string>;
const PR = 'https://github.com/kiva-mccr/p2p-script-studio/pull/';
const LIST = 40;

/** A CSV's lines as records by header; a field in quotes may hold commas and "" for a quote (tally.csv's titles). */
export function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let row: string[] = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head = [], ...rest] = rows;
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ''])));
}

/** Markdown text that stays text: a PR title can't make a link, emphasis or HTML. */
const plain = (s: string) => s.replace(/[\\`*_[\]<>|#]/g, (c) => '\\' + c);

/** The step IDs (AB-12, AB-12c) that merged PRs name in their titles: those steps are done. */
export const doneIds = (tally: Row[]) => new Set(tally.flatMap((r) => r.title?.match(/\b[A-Z]{2,3}-\d+[a-z]?\b/g) ?? []));
/** A step still to do: one whose own ID no merged PR named. */
export const open = (steps: string[], done: Set<string>) => steps.filter((s) => !done.has(s.match(/^([A-Z]{2,3}-\d+[a-z]?)\b/)?.[1] ?? ''));

/** The size numbers from before tally.csv began (scripts/tally-before.csv), then tally.csv's; a PR in both keeps tally.csv's. */
export function sizes(before: Row[], tally: Row[]): Row[] {
  const seen = new Set(tally.map((r) => r.pr).filter(Boolean));
  return [...before.filter((r) => !seen.has(r.pr)), ...tally];
}

export type Steps = { now: string[]; next: string[] };
const CHARTS = [
  ['lines', 'Lines of code', ''], ['functions', 'Functions', ''], ['files', 'Code files', ''], ['tokens_k', 'Tokens to read code and notes', 'k'], ['sensors', 'Speed sensors', ''],
] as const;
const SPEED = [['input to frame 4x', 'Key press, 4× slowed'], ['startup 4x', 'Startup, 4× slowed'], ['save 4x', 'Save, 4× slowed']] as const;
const file = (key: string) => `charts/${key.replace(/\W+/g, '-')}.svg`;

export function readme(tally: Row[], steps: Steps | null, charts: string[], speedCharts: string[]): string {
  const newest = tally.at(-1), done = doneIds(tally);
  const list = (xs: string[]) => (xs.length ? xs.map((s) => `- ${plain(s)}`) : ['- Nothing listed.']);
  const merges = tally.slice(-LIST).reverse().map((r) =>
    `- ${r.date} · ${/^\d+$/.test(r.pr) ? `[PR ${r.pr}](${PR}${r.pr})` : r.commit}: ${plain(r.title)}`);
  const img = (f: string) => `<img src="${f}" width="49%" alt="">`;
  return [
    '# Script Studio: steps, what shipped, and the numbers',
    '',
    `Written on every merge to main${newest ? ` (newest: ${newest.pr ? `PR ${newest.pr}` : newest.commit}, ${newest.date})` : ''}. The numbers are in ` +
      '[tally.csv](tally.csv) (the app\'s size) and [index.csv](index.csv) (the speed session).',
    '',
    ...(steps ? ['## Steps', '', '**Working on now**', '', ...list(open(steps.now, done)), '', '**Next**', '', ...list(open(steps.next, done)), '',
      'A step drops off once a merged PR names its ID.', ''] : []),
    '## Merged',
    '',
    ...(merges.length ? merges : ['Nothing recorded yet.']),
    '',
    ...(charts.length ? ['## The app\'s size', '', charts.map(img).join('\n'), ''] : []),
    ...(speedCharts.length ? ['## Speed', '', speedCharts.map(img).join('\n'), '',
      'Each merge runs on whatever machine GitHub gives it, so one merge\'s dot says little; read the line.', ''] : []),
  ].join('\n');
}

/** Reads the branch's files in `dir`, writes README.md and charts/ there. */
async function write(dir: string, before: Row[]): Promise<void> {
  const read = (f: string) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  const tally = parseCsv(read('tally.csv')), speed = parseCsv(read('index.csv'));
  let steps: Steps | null = null;
  try { const s = JSON.parse(read('steps.json')); if (Array.isArray(s.now) && Array.isArray(s.next)) steps = { now: s.now.map(String), next: s.next.map(String) }; } catch { /* no steps yet */ }
  mkdirSync(join(dir, 'charts'), { recursive: true });
  const draw = async (spec: Parameters<typeof svg>[0] | null, key: string) => {
    if (!spec) return null;
    writeFileSync(join(dir, file(key)), await svg(spec));
    return file(key);
  };
  const all = sizes(before, tally);
  const charts = (await Promise.all(CHARTS.map(([k, t, u]) => draw(sizeSpec(all, k, t, u), k)))).filter((f): f is string => !!f);
  const speedCharts = (await Promise.all(SPEED.map(([k, t]) => draw(speedSpec(speed, k, t), k)))).filter((f): f is string => !!f);
  writeFileSync(join(dir, 'README.md'), readme(tally, steps, charts, speedCharts));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const before = parseCsv(readFileSync(new URL('./tally-before.csv', import.meta.url), 'utf8'));
  await write(process.argv[2] ?? '.', before);
}
