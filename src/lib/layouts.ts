// Collage layouts saved by someone (step 3, Kiva 2026-12-16: "+ Save layout", for everyone in the folder). Kept once
// for the whole picked folder, in `.studio/layouts/`: one file per save or delete, written once and never edited; the
// newest about a layout counts, and `removed` takes it out (Undo writes it back). See docs/studio-folder.md.
import { randomId } from './files';
import { shelf } from './records';
import type { Cell, Layout } from './collage';

export type Saved = Layout & { id: string };
type Entry = { v: 1; id: string; name: string; cells: Pick<Cell, 'x' | 'y' | 'w'>[]; who: string; when: string; removed?: boolean };

const cellOk = (c: unknown): c is Cell => {
  const x = c as Cell;
  return !!x && [x.x, x.y, x.w].every((n) => typeof n === 'number' && n >= 0 && n <= 100) && x.w >= 5;
};
const shelved = shelf<Entry>({ folder: 'layouts', whole: (e) => e.v === 1 && !!e.id && typeof e.name === 'string' && typeof e.when === 'string' && Array.isArray(e.cells) && e.cells.length > 1 && e.cells.every(cellOk) });

/** Every saved layout in the folder (any count of places), oldest first. Files not read whole yet are skipped. */
export async function savedLayouts(root: FileSystemDirectoryHandle): Promise<Saved[]> {
  const newest = new Map<string, Entry>();
  for (const [, e] of (await shelved.readAll(root)).sort(([, a], [, b]) => a.when.localeCompare(b.when))) newest.set(e.id, e);
  return [...newest.values()].filter((e) => !e.removed).map(({ id, name, cells }) => ({ id, name: name.trim() || 'Saved layout', cells: cells.map(({ x, y, w }) => ({ x, y, w, name: 'By hand' })) }));
}

/** Saves a layout (a new one, or `id`'s again: Undo of a delete), or takes it out (`removed`). */
export async function saveLayout(root: FileSystemDirectoryHandle, layout: Omit<Saved, 'id'> & { id?: string }, who: string, removed = false, now = new Date()): Promise<Saved> {
  const id = layout.id || randomId();
  const when = now.toISOString();
  const entry: Entry = { v: 1, id, name: layout.name.trim(), cells: layout.cells.map(({ x, y, w }) => ({ x, y, w })), who, when, ...(removed ? { removed: true } : {}) };
  await shelved.write(root, `${when.replace(/\.\d+Z$/, 'Z').replace(/[-:]/g, '')}_${id}_${randomId()}.json`, entry);
  return { id, name: entry.name, cells: layout.cells };
}
