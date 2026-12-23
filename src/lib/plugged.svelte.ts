// The plugins this browser agreed to run for one folder (PL-1a, lib/plugins.md), and which are open now. Agreeing
// keeps the plugin's fingerprint, so a plugin whose files changed since is not run until it is agreed to again; its
// name and where it shows are kept beside it, so opening a script reads nothing from plugins/.
import type { Plugin, RowWords, Show } from './plugins';
import { keep, recall } from './remember';

type Agreed = { mark: string; name: string; show: Show };
/** A file of a row, handed to a plugin (PL-1b): `row` is the row's id, `n` its number, `seq` counts the hand-overs.
 * `frame` (DR-2): it is the preview's picture of that moment (seconds on the script's clock), named by `frameName`. */
export type Handed = { id: string; file: File; row: string; n: number; seq: number; frame?: number };

function kept(key: string): Record<string, Agreed> {
  const good: Record<string, Agreed> = {};
  try {
    const said: unknown = JSON.parse(recall(key) || '{}');
    if (!said || typeof said !== 'object') return good;
    for (const [id, a] of Object.entries(said as Record<string, Partial<Agreed> | null>)) {
      if (a && typeof a.mark === 'string' && typeof a.name === 'string' && (a.show === 'tab' || a.show === 'window')) good[id] = { mark: a.mark, name: a.name, show: a.show };
    }
  } catch {
    // Not what this file wrote: nothing is agreed to.
  }
  return good;
}

export class Plugged {
  #key: string;
  /** By the plugin's folder name. */
  agreed = $state<Record<string, Agreed>>({});
  /** The Plugins window is open. */
  managing = $state(false);
  /** The plugin the side panel's tab shows, and the one open in a window ('' for none). */
  tab = $state('');
  win = $state('');
  /** The file last handed to a plugin from a row (PL-1b): its box drops it on the app, and a file the app makes then
   * is offered for that row. */
  hand = $state.raw<Handed | null>(null);
  /** Set by the Editor: shows an opened plugin (its tab is in Write), and keeps a file a plugin made as a new file,
   * on a row or just in the script's folder ('' for no row). Never over a file that is there. */
  shower: (id: string) => void = () => {};
  keeper: (row: string, file: File, from: string) => Promise<string> = async () => ''; // its Files line, '' when not kept
  /** Set by the Editor (DR-2): a drawing a plugin made on a frame of the preview, put in a new comment's box on that
   * row in Review, the moment (`at`, on the script's clock) typed first. Nothing is written until the comment is added. */
  commenter: (row: string, file: File, at: number) => void = () => {};
  /** Set by the Editor (WK-1, a picture a wiki calculator made): the newest file of that name in the script's own
   * files ('' when none), and a made file kept as a new one with every row that showed `old` showing it instead:
   * its Files line and those rows' numbers, or null when it wasn't kept. */
  newest: (name: string) => Promise<string> = async () => '';
  swapper: (old: string, file: File) => Promise<{ line: string; rows: number[] } | null> = async () => null;
  /** Set by the Editor (PL-1c), for a plugin that asked and was agreed to: the open script's words, row by row, and a
   * change a plugin suggests, checked there and written as a suggestion in the plugin's name ('' when written, else
   * why not, which the plugin is told). */
  reader: () => RowWords[] = () => [];
  suggester: (from: string, change: unknown) => Promise<string> = async () => 'No script is open.';
  /** How many suggestions each plugin made while this script is open: there is a most (PluginBox.svelte). */
  #suggested = $state<Record<string, number>>({});

  /** `where` (DR-3) is the Editor's tab, the one a plugin is opened or handed a file from: the box is told that one
   * word, and Sketch shows its short Review note menu from Review. */
  constructor(readonly root: FileSystemDirectoryHandle, readonly where: () => 'write' | 'review' | 'history' | 'assets' = () => 'write') {
    this.#key = `plugins:${root.name}`;
    this.agreed = kept(this.#key);
  }

  /** What was agreed to for a plugin, if anything. Its own entry only: a folder may be named `constructor`. */
  of(id: string): Agreed | undefined {
    return Object.hasOwn(this.agreed, id) ? this.agreed[id] : undefined;
  }

  /** Its own entry only, as `of`. */
  suggestedBy(id: string): number {
    return Object.hasOwn(this.#suggested, id) ? this.#suggested[id] : 0;
  }

  countSuggestion(id: string, by: 1 | -1) {
    this.#suggested = { ...this.#suggested, [id]: this.suggestedBy(id) + by };
  }

  /** Every agreed plugin, by name: a row's file offers "Open in …" for each. */
  get all(): { id: string; name: string }[] {
    return Object.entries(this.agreed).map(([id, a]) => ({ id, name: a.name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Opens a plugin and hands it one file of a row, as if dropped on it. */
  handOver(id: string, file: File, row: string, n: number, frame?: number) {
    this.hand = { id, file, row, n, seq: (this.hand?.seq ?? 0) + 1, frame };
    this.shower(id);
  }

  /** The agreed plugins that show as a tab, by name: the side panel has its Plugins tab while there is one. */
  get tabs(): { id: string; name: string }[] {
    return Object.entries(this.agreed).filter(([, a]) => a.show === 'tab').map(([id, a]) => ({ id, name: a.name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The tab's plugin: the one picked, or the first. */
  get shown(): string {
    return this.tabs.some((t) => t.id === this.tab) ? this.tab : (this.tabs[0]?.id ?? '');
  }

  agree(plugin: Pick<Plugin, 'id' | 'name' | 'show'>, mark: string) {
    this.agreed = { ...kept(this.#key), [plugin.id]: { mark, name: plugin.name, show: plugin.show } };
    this.#keep();
  }

  /** Forgets the agreement in this browser; the plugin's folder stays for everyone else. */
  remove(id: string) {
    const { [id]: _gone, ...rest } = kept(this.#key);
    this.agreed = rest;
    if (this.win === id) this.win = '';
    if (this.hand?.id === id) this.hand = null;
    if (this.tab === id) this.tab = '';
    this.#keep();
  }

  /** Opens an agreed plugin where it says it shows, and says where. */
  open(id: string): Show | null {
    const a = this.of(id);
    if (!a) return null;
    if (a.show === 'tab') this.tab = id;
    else this.win = id;
    this.managing = false;
    return a.show;
  }

  // Each change starts from what the browser holds now, not from what this tab read on opening: another tab's Remove
  // must not be undone by this tab's Add.
  #keep() {
    keep(this.#key, JSON.stringify(this.agreed));
  }
}

/** The open script's plugins, for a part far from the Editor (a row's file, in its menu): null with no script open. */
export const plugging = $state<{ at: Plugged | null }>({ at: null });
