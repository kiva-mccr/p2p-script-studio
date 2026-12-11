// Columns folded away to a thin strip (AP-17 in Write, RV-23 in Review): which are folded, remembered in this browser
// for every script under the screen's own key, never in the script.
import { keep, recall } from './remember';

export type Column = 'dialogue' | 'screen' | 'files';
// Write's Speaker column (#221) folds too, but isn't one of the three: it may be folded with all of them open or not.
type Key = Column | 'speaker';
export const COLUMNS: { key: Column; name: string }[] = [
  { key: 'dialogue', name: 'Dialogue' },
  { key: 'screen', name: 'On screen' },
  { key: 'files', name: 'Images & files' },
];

// Squeezed (DK-1): a panel open on each side of Write leaves the script little room, and columns fold for now to fit,
// in this order. `room` is the width left for the table; under each width one more folds.
const SQUEEZE: { key: Key; under: number }[] = [
  { key: 'files', under: 860 },
  { key: 'screen', under: 620 },
  { key: 'speaker', under: 500 },
];

export class Folds {
  private own = $state(new Set<Key>()); // folded by the person, remembered
  private tight = $state<Key[]>([]); // folded for now, for want of room: never remembered
  private through = $state<Key[]>([]); // of those, the ones the person opened anyway
  private squeezed = $derived(this.tight.filter((k) => !this.own.has(k) && !this.through.includes(k)));
  folded = $derived(new Set<Key>([...this.own, ...this.squeezed]));

  constructor(private key: string) {
    const stored = new Set(recall(key).split(',').filter((c): c is Key => c === 'speaker' || COLUMNS.some((col) => col.key === c)));
    // Never all three: the last one open has no fold button, and a stored "all folded" opens Dialogue again.
    if (COLUMNS.every((c) => stored.has(c.key))) stored.delete('dialogue');
    this.own = stored;
  }

  has = (key: Key) => this.folded.has(key);

  // How many of the three are folded (the last one open has no fold button).
  get shut(): number {
    return COLUMNS.filter((c) => this.folded.has(c.key)).length;
  }

  toggle = (key: Key) => {
    // One folded for want of room opens anyway, until there is room again; nothing is remembered.
    if (this.squeezed.includes(key)) return void (this.through = [...this.through, key]);
    const next = new Set(this.own);
    if (!next.delete(key)) next.add(key);
    this.own = next;
    keep(this.key, [...next].join(','));
  };

  open = (key: Key) => {
    if (this.folded.has(key)) this.toggle(key);
  };

  /** Folds columns for now to fit `room` px (null: no squeeze). Never the last of the three still open. */
  squeeze = (room: number | null) => {
    const tight: Key[] = [];
    for (const { key, under } of SQUEEZE) {
      if (room === null || room >= under) break;
      const left = COLUMNS.filter((c) => !this.own.has(c.key) && !tight.includes(c.key) && c.key !== key).length;
      if (left || key === 'speaker') tight.push(key);
    }
    if (tight.join() !== this.tight.join()) this.tight = tight;
    if (!tight.length && this.through.length) this.through = [];
  };

  /** The table's least width: less while columns are folded for want of room. */
  get least(): number {
    return this.squeezed.includes('screen') ? 400 : this.squeezed.includes('files') ? 620 : 860;
  }

  // The grid's columns: `lead` (the number and so on), Write's Speaker column when shown (#221), then each column at its
  // share, or a 28px strip when folded.
  grid(lead: string, fr: [number, number, number], speaker = false): string {
    const who = speaker ? (this.folded.has('speaker') ? ' 28px' : ' 120px') : '';
    return `${lead}${who} ${COLUMNS.map((c, i) => (this.folded.has(c.key) ? '28px' : `minmax(0, ${fr[i]}fr)`)).join(' ')}`;
  }
}
