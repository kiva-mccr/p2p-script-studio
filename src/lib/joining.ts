// Joining lines (HI-4b): which dots are lit, what each lit version offers for every cell of the base's rows, and
// the script a join makes. Plain functions; nothing here reads or writes a file.

import { fieldText, ROW_FIELDS, setFieldText } from './fields';
import { rows, type Script } from './script';

// The three columns a cell can be taken from; a Files cell is taken whole (the user's pick, 2026-12-09).
// They are the fields comments know a column by (lib/fields.ts), so a new column there is one here.
export const CELLS = ROW_FIELDS.flatMap((f) => ('comment' in f ? [[f.key, f.name] as const] : []));
type Cell = (typeof CELLS)[number][0];

// Lit dots, in the order they were lit: the first is the base. A click lights a dot or turns a lit one off; the last
// one stays lit.
export function toggleLit(lit: number[], dot: number): number[] {
  if (!lit.includes(dot)) return [...lit, dot];
  return lit.length > 1 ? lit.filter((d) => d !== dot) : lit;
}

// The base's ring dropped on another dot: that dot is the base, the old base goes dark, the others stay lit.
export const moveBase = (lit: number[], to: number): number[] => [to, ...lit.slice(1).filter((d) => d !== to)];

// One text a cell could have, and which lit versions hold it (places in the list given to `offers`: 0 is the base).
export type Offer = { text: string; from: number[] };
export type JoinRow = { id: string; n: number; cells: Record<Cell, Offer[]>; differs: boolean };

// The base's rows, each cell with every different text the lit versions hold for it, the base's own first. A
// version without the row offers nothing for it. `scripts[0]` is the base.
export function offers(scripts: Script[]): JoinRow[] {
  const byId = scripts.map((s) => new Map(rows(s).map((r) => [r.id, r])));
  return rows(scripts[0]).map((row, i) => {
    const cells = Object.fromEntries(CELLS.map(([cell]) => {
      const list: Offer[] = [];
      byId.forEach((have, k) => {
        const there = have.get(row.id);
        if (!there) return;
        const text = fieldText(there, cell);
        const same = list.find((o) => o.text === text);
        if (same) same.from.push(k);
        else list.push({ text, from: [k] });
      });
      return [cell, list];
    })) as Record<Cell, Offer[]>;
    return { id: row.id, n: i + 1, cells, differs: CELLS.some(([cell]) => cells[cell].length > 1) };
  });
}

// How an offered text differs from the base's, piece by piece: words for a text cell, lines for a Files cell.
export type Piece = { text: string; is: 'same' | 'added' | 'dropped' };
export function pieces(base: string, other: string, by: ' ' | '\n' = ' '): Piece[] {
  const [x, y] = [base.split(by), other.split(by)];
  // The longest run of words both keep, worked back from the end.
  const keep = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) keep[i][j] = x[i] === y[j] ? keep[i + 1][j + 1] + 1 : Math.max(keep[i + 1][j], keep[i][j + 1]);
  const out: Piece[] = [];
  const push = (word: string, is: Piece['is']) => (out.at(-1)?.is === is ? (out.at(-1)!.text += by + word) : out.push({ text: word, is }));
  for (let i = 0, j = 0; i < x.length || j < y.length; ) {
    if (i < x.length && j < y.length && x[i] === y[j]) push(x[i++], 'same'), j++;
    else if (j < y.length && (i === x.length || keep[i][j + 1] >= keep[i + 1][j])) push(y[j++], 'added');
    else push(x[i++], 'dropped');
  }
  return out;
}

// What was taken, kept by its words and the versions that offered them (their ids), so a pick comes back when its
// dot is lit again. The key is `pickKey`.
export type Picks = Record<string, { text: string; from: string[] }>;
export const pickKey = (row: string, cell: string) => `${row}:${cell}`;

// The picks that count now: the cell still has that text on offer from a version that is lit.
export function taken(list: JoinRow[], picks: Picks, ids: string[]): { row: string; n: number; cell: Cell; text: string }[] {
  return list.flatMap((r) => CELLS.flatMap(([cell]) => {
    const pick = picks[pickKey(r.id, cell)];
    const offer = pick && r.cells[cell].find((o, k) => k > 0 && o.text === pick.text && o.from.some((s) => pick.from.includes(ids[s])));
    return offer ? [{ row: r.id, n: r.n, cell, text: offer.text }] : [];
  }));
}

// The base with the taken cells put in: what Join Lines makes.
export function joined(base: Script, takes: { row: string; cell: Cell; text: string }[]): Script {
  const script = structuredClone(base);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  for (const t of takes) setFieldText(byId.get(t.row)!, t.cell, t.text);
  return script;
}
