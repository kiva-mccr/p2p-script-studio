// The plugins this browser agreed to run for one folder (PL-1a, lib/plugins.md), and which are open now. Agreeing
// keeps the plugin's fingerprint, so a plugin whose files changed since is not run until it is agreed to again; its
// name and where it shows are kept beside it, so opening a script reads nothing from plugins/.
import type { Plugin, Show } from './plugins';
import { keep, recall } from './remember';

type Agreed = { mark: string; name: string; show: Show };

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

  constructor(readonly root: FileSystemDirectoryHandle) {
    this.#key = `plugins:${root.name}`;
    this.agreed = kept(this.#key);
  }

  /** What was agreed to for a plugin, if anything. Its own entry only: a folder may be named `constructor`. */
  of(id: string): Agreed | undefined {
    return Object.hasOwn(this.agreed, id) ? this.agreed[id] : undefined;
  }

  /** The agreed plugins that show as a tab, by name: the side panel has its Plugins tab while there is one. */
  get tabs(): { id: string; name: string }[] {
    return Object.entries(this.agreed).filter(([, a]) => a.show === 'tab').map(([id, a]) => ({ id, name: a.name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The tab's plugin: the one picked, or the first. */
  get shown(): string {
    return this.tabs.some((t) => t.id === this.tab) ? this.tab : (this.tabs[0]?.id ?? '');
  }

  agree(plugin: Plugin, mark: string) {
    this.agreed = { ...kept(this.#key), [plugin.id]: { mark, name: plugin.name, show: plugin.show } };
    this.#keep();
  }

  /** Forgets the agreement in this browser; the plugin's folder stays for everyone else. */
  remove(id: string) {
    const { [id]: _gone, ...rest } = kept(this.#key);
    this.agreed = rest;
    if (this.win === id) this.win = '';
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
