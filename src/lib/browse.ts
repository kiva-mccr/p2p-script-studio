// Finding a file in the asset browser (AS-16a, Kiva's picks 2026-12-13): the kind chips (Pictures, Videos, Sound,
// Documents, Links, Not in any row) and a Find that forgives typos (uFuzzy, Kiva's pick).
import uFuzzy from '@leeoniya/ufuzzy';
import { fileKind } from './filekinds';

export type Chip = 'all' | 'needs' | 'pictures' | 'videos' | 'sound' | 'documents' | 'links' | 'unused';
export const CHIPS: [Chip, string][] = [
  ['all', 'All'], ['needs', 'Needs doing'], ['pictures', 'Pictures'], ['videos', 'Videos'], ['sound', 'Sound'], ['documents', 'Documents'],
  ['links', 'Links'], ['unused', 'Not in any row'],
];

// A file's chip by its kind (lib/preview.ts KINDS): a TIFF is a picture; anything else in the folder is a document.
export function chipOf(kind: string, name: string): Chip | null {
  if (kind === 'link') return 'links';
  if (kind !== 'path') return null; // a "to find" note is no file
  const k = fileKind(name);
  return k === 'image' || k === 'tif' ? 'pictures' : k === 'video' ? 'videos' : k === 'audio' ? 'sound' : 'documents';
}

// `uses`: how many rows use it; only the browser across scripts knows of files in no row. `needs`: missing from the
// folder or still to find (AS-37b: the Assets tab's band), whatever its kind.
export type Kinded = { kind: string; name: string; uses?: number; needs?: boolean };
export function fits(chip: Chip, item: Kinded): boolean {
  if (chip === 'all') return true;
  if (chip === 'unused') return item.uses === 0;
  if (chip === 'needs') return !!item.needs;
  return chipOf(item.kind, item.name) === chip;
}

// One typo per word is forgiven (intraMode 1: a wrong, extra, missing or swapped letter, in words of four letters or
// more), and letters left out of a short word ("lef clos") by the second; the words can come in any order.
const typos = new uFuzzy({ intraMode: 1 });
const gaps = new uFuzzy({ intraMode: 0, intraIns: 1 });

/** The items whose words (`hay`) match `query`, in their own order (never ranked: the groups stay as they are). */
export function findIn<T>(items: T[], query: string, hay: (item: T) => string): T[] {
  const q = query.trim();
  if (!q) return items;
  const texts = items.map((item) => hay(item).replace(/[-_.]+/g, ' '));
  // infoThresh 0: only which match, no ranking work. null: too many words to try every order, so a plain match.
  const [a] = typos.search(texts, q, 1, 0), [b] = gaps.search(texts, q, 1, 0);
  if (!a || !b) return items.filter((_, i) => texts[i].toLowerCase().includes(q.toLowerCase()));
  const keep = new Set([...a, ...b]);
  return items.filter((_, i) => keep.has(i));
}
