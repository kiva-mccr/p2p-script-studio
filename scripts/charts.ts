// The speed-readings README's charts (RM-3, scripts/charts.md): Vega-Lite specs drawn to SVG files on each merge.
import * as vega from 'vega';
import * as vl from 'vega-lite';
import type { TopLevelSpec } from 'vega-lite';

type Row = Record<string, string>;
const INK = '#06222e', MUTE = '#3d5c68', HOT = '#ff2e7e';
const look = {
  background: '#ffffff',
  padding: 16,
  width: 320,
  height: 100,
  config: {
    view: { stroke: null },
    font: 'Helvetica, Arial, sans-serif',
    axis: { labelColor: MUTE, gridColor: '#06222e14', domain: false, ticks: false, labelFontSize: 11, title: null },
    title: { color: INK, fontSize: 15, fontWeight: 600, anchor: 'start', subtitleColor: MUTE, subtitleFontSize: 12 },
  },
} as const;
const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-US');
const sign = (n: number) => (n >= 0 ? '+' : '−');
const label = (r: Row) => (r.pr === 'start' ? 'the start' : /^\d+$/.test(r.pr) ? `PR ${r.pr}` : r.commit?.slice(0, 7) || '?');
const has = (rows: Row[], key: string) => rows.filter((r) => r[key] !== '' && r[key] != null && Number.isFinite(+r[key]));

/** A count over every merge (size): a shaded line from its own lowest to highest, the newest value in the title. */
export function sizeSpec(rows: Row[], key: string, title: string, unit = ''): TopLevelSpec | null {
  const have = has(rows, key);
  if (have.length < 2) return null;
  const values = have.map((r, x) => ({ x, v: +r[key] }));
  const v = values.map((d) => d.v), lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * 0.08 || 1;
  const a = v[0], b = v[v.length - 1], pc = a ? ` (${sign(b - a)}${fmt(Math.abs((b - a) / a) * 100)}%)` : '';
  const y = { field: 'v', type: 'quantitative' as const, scale: { domain: [lo - pad, hi + pad], nice: false }, axis: { tickCount: 3, format: '~s' } };
  return {
    ...look,
    title: { text: `${title}  ${fmt(b)}${unit}`, subtitle: `${sign(b - a)}${fmt(Math.abs(b - a))}${unit}${pc} since ${label(have[0])} · newest ${label(have[have.length - 1])}` },
    data: { values },
    encoding: { x: { field: 'x', type: 'quantitative', axis: null } },
    layer: [
      {
        mark: { type: 'area', line: { color: HOT, strokeWidth: 2 }, color: { gradient: 'linear', x1: 1, y1: 1, x2: 1, y2: 0, stops: [{ offset: 0, color: '#ff2e7e00' }, { offset: 1, color: '#ff2e7e40' }] } },
        encoding: { y, y2: { datum: lo - pad } },
      },
      { mark: { type: 'circle', color: HOT, size: 50 }, transform: [{ filter: `datum.x == ${values.length - 1}` }], encoding: { y } },
    ],
  };
}

/** A time from the speed session: each merge a grey dot, the typical value (median over nine merges) a line. */
export function speedSpec(rows: Row[], key: string, title: string): TopLevelSpec | null {
  const have = has(rows, key);
  if (have.length < 2) return null;
  const values = have.map((r, x) => ({ x, v: +r[key] }));
  const median = (d: number[]) => { const s = [...d].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
  const now = median(values.slice(-10).map((d) => d.v)), was = median(values.slice(0, 10).map((d) => d.v));
  return {
    ...look,
    title: { text: `${title}  ~${Math.round(now)} ms`, subtitle: `Typical of the last 10 merges; ~${Math.round(was)} ms in the first 10` },
    data: { values },
    transform: [{ window: [{ op: 'median', field: 'v', as: 'm' }], frame: [-4, 4] }],
    encoding: { x: { field: 'x', type: 'quantitative', axis: null } },
    layer: [
      { mark: { type: 'circle', color: '#3d5c6855', size: 14 }, encoding: { y: { field: 'v', type: 'quantitative', scale: { zero: true }, axis: { tickCount: 3 } } } },
      { mark: { type: 'line', color: HOT, strokeWidth: 2.5, interpolate: 'monotone' }, encoding: { y: { field: 'm', type: 'quantitative' } } },
    ],
  };
}

/** A spec drawn to SVG, headless (no canvas, no browser). */
export async function svg(spec: TopLevelSpec): Promise<string> {
  const view = new vega.View(vega.parse(vl.compile(spec).spec), { renderer: 'none' });
  const out = await view.toSVG();
  view.finalize();
  return out;
}
