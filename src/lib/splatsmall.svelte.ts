// The timeline's small picture of each Gaussian splat (GS-1): its view on the first row that uses it, drawn once the
// file's URL is there (lib/timelinepics.ts reads it), and drawn again when that view changes. Handed to the blocks
// beside the photos' small copies. three.js and Spark are fetched only when a script has a splat.

import { untrack } from 'svelte';
import { isSplat } from './filekinds';
import { viewText, type SplatView } from './splatview';
import { shown } from './shown';
import type { Row } from './script';

const W = 320, H = 180;

export class SplatSmalls {
  small = $state<Record<string, string>>({});
  private made = new Map<string, { key: string; url: string }>();

  constructor(rows: () => Row[], urls: () => Record<string, string>) {
    // Each splat's view on its first row, as text: worked out again only when the rows change.
    const views = $derived.by(() => {
      const out = new Map<string, SplatView | null>();
      for (const row of rows())
        for (const { ref, edit } of shown(row).files)
          if (ref.kind === 'path' && isSplat(ref.target) && !out.has(ref.target)) out.set(ref.target, edit?.view ?? null);
      return out;
    });
    $effect(() => {
      const want = views, from = urls();
      untrack(() => this.fill(want, from));
    });
    $effect(() => () => {
      for (const m of this.made.values()) if (m.url) URL.revokeObjectURL(m.url);
      this.made.clear();
    });
  }

  private fill(want: Map<string, SplatView | null>, urls: Record<string, string>) {
    for (const [path, m] of this.made) if (!want.has(path)) (m.url && URL.revokeObjectURL(m.url), this.made.delete(path));
    for (const [path, view] of want) {
      const url = urls[path], key = `${url}\n${view ? viewText(view) : ''}`;
      if (!url || this.made.get(path)?.key === key) continue;
      const had = this.made.get(path);
      this.made.set(path, { key, url: had?.url ?? '' });
      void import('./splat').then((m) => m.splatStill(url, path, view, W, H)).then((blob) => {
        const now = this.made.get(path);
        if (now?.key !== key) return;
        if (now.url) URL.revokeObjectURL(now.url);
        now.url = URL.createObjectURL(blob);
        this.small = { ...this.small, [path]: now.url };
      }, () => {});
    }
    const kept = Object.fromEntries([...this.made].filter(([, m]) => m.url).map(([p, m]) => [p, m.url]));
    if (Object.keys(kept).length !== Object.keys(this.small).length) this.small = kept;
  }
}
