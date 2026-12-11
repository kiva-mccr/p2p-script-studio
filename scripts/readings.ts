// The speed-readings branch's README (RM-2): what shipped and how the app's numbers move, drawn by GitHub itself
// (Mermaid charts) from tally.csv and index.csv. Only what the public PRs already show: no plans.
//   node --experimental-strip-types scripts/readings.ts tally.csv index.csv > README.md
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PR = 'https://github.com/kiva-mccr/p2p-script-studio/pull/';
/** Charts show the newest this many merges; the list of merges, this many. */
const CHART = 40, LIST = 40;

/** A CSV's lines as records by header; a field in quotes may hold commas and "" for a quote (tally.csv's titles). */
export function parseCsv(text: string): Record<string, string>[] {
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

/** One Mermaid line chart of a column over the newest merges that have it; nothing when fewer than two do. */
export function chart(rows: Record<string, string>[], key: string, title: string, unit = ''): string {
  const have = rows.filter((r) => r[key] !== '' && r[key] !== undefined && Number.isFinite(+r[key])).slice(-CHART);
  if (have.length < 2) return '';
  const v = have.map((r) => +r[key]);
  const lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * 0.1 || Math.max(1, Math.abs(hi) * 0.05);
  const round = (n: number) => +n.toPrecision(4);
  const first = v[0], last = v[v.length - 1], change = last - first;
  return [
    `### ${title}: ${last.toLocaleString('en-US')}${unit}`,
    '',
    `${change >= 0 ? '+' : '−'}${Math.abs(round(change)).toLocaleString('en-US')}${unit} since ${have[0].pr ? `PR ${have[0].pr}` : have[0].commit} (${have.length} merges).`,
    '',
    '```mermaid',
    'xychart-beta',
    `  x-axis [${have.map((r) => `"${r.pr || (r.commit ? '@' + r.commit : '?')}"`).join(', ')}]`,
    `  y-axis "${unit.trim() || title}" ${round(lo - pad)} --> ${round(hi + pad)}`,
    `  line [${v.join(', ')}]`,
    '```',
    '',
  ].join('\n');
}

export function readme(tally: Record<string, string>[], speed: Record<string, string>[]): string {
  const newest = tally.at(-1);
  const merges = tally.slice(-LIST).reverse().map((r) =>
    `- ${r.date} · ${/^\d+$/.test(r.pr) ? `[PR ${r.pr}](${PR}${r.pr})` : r.commit}: ${plain(r.title)}`);
  return [
    '# Script Studio: what shipped, and the numbers',
    '',
    `Written by the Speed workflow on every merge to main${newest ? ` (newest: ${newest.pr ? `PR ${newest.pr}` : newest.commit}, ${newest.date})` : ''}. ` +
      'The numbers are in [tally.csv](tally.csv) (the app\'s size) and [index.csv](index.csv) (the speed session); ' +
      'each merge is measured on whatever machine GitHub gives it, so read the speed charts over several merges.',
    '',
    '## Merged',
    '',
    ...(merges.length ? merges : ['Nothing recorded yet.']),
    '',
    '## The app\'s size',
    '',
    chart(tally, 'lines', 'Lines of code'),
    chart(tally, 'functions', 'Functions'),
    chart(tally, 'files', 'Code files'),
    chart(tally, 'tokens_k', 'Tokens to read code and notes', 'k'),
    chart(tally, 'sensors', 'Speed sensors'),
    '## Speed, 4× slowed (median ms)',
    '',
    chart(speed, 'input to frame 4x', 'Key press to screen', ' ms'),
    chart(speed, 'startup 4x', 'Startup', ' ms'),
    chart(speed, 'save 4x', 'Save', ' ms'),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [tally, speed] = process.argv.slice(2).map((f) => parseCsv(readFileSync(f, 'utf8')));
  process.stdout.write(readme(tally ?? [], speed ?? []));
}
