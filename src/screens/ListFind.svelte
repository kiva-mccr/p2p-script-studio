<script lang="ts">
  import Icon from './Icon.svelte';
  import IcSearch from '@lucide/svelte/icons/search';
  import { untrack } from 'svelte';
  import type { Entry } from '../lib/scriptlist.svelte';
  import type { Found, ScriptWords } from '../lib/searchall.svelte';

  // The script list's search box (IM-2, Kiva's picks 2026-12-18): the scripts in `scripts` whose name or rows say the
  // words, each with its rows (`found`, null while the box is empty), and what was found in words (`said`). Its code
  // and the scripts' words load the first time it is used, and the words are kept for the tab (lib/searchall.svelte.ts).
  let { root, scripts, query = $bindable(), found = $bindable(), said = $bindable(), looking = $bindable() }: {
    root: FileSystemDirectoryHandle; scripts: Entry[]; query: string; found: Map<Entry, Found> | null; said: string; looking: boolean;
  } = $props();

  let search = $state<typeof import('../lib/searchall.svelte') | null>(null);
  let words = $state<ScriptWords | null>(null);
  const on = $derived(!!query.trim());
  let unfetched = $state(false); // the search's code couldn't be fetched (a deploy since the tab opened): the next word tries again
  $effect(() => {
    if (!on) return;
    if (!search) void query; // its code not fetched yet (or it failed): each new word tries
    const paths = scripts.map((s) => s.path);
    untrack(async () => {
      try {
        search ??= await import('../lib/searchall.svelte');
      } catch {
        return void (unfetched = true);
      }
      unfetched = false;
      words ??= search.wordsIn(root);
      await words.look(paths);
    });
  });
  $effect(() => {
    void query; // a new word, a new try
    unfetched = false;
  });
  // Leaving (the list, or for Published or Replies): its reading stops and what it found goes with it.
  $effect(() => () => {
    words?.stop();
    found = null;
    said = '';
    looking = false;
  });
  const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  $effect(() => {
    if (unfetched) return void ((found = null), (said = "The search couldn't be fetched. Check the connection, then reload the page."), (looking = false));
    if (!on || !search) return void ((found = null), (said = ''), (looking = false));
    const got = new Map<Entry, Found>();
    for (const s of scripts) {
      const hits = search.hitsIn(words?.rows[s.path.join('/')] ?? [], query);
      const name = search.nameMatch(s.title, query);
      if (name || hits.length) got.set(s, { name: name ?? [{ text: s.title, mark: false }], hits });
    }
    const rows = [...got.values()].reduce((n, f) => n + f.hits.length, 0);
    const left = words?.left ?? scripts.length;
    found = got;
    looking = left > 0;
    said = [plural(got.size, 'script'), rows ? plural(rows, 'row') : '', left ? `looking through ${scripts.length - left} of ${scripts.length}…` : '']
      .filter(Boolean).join(' · ');
  });
</script>

<label class="search">
  <Icon of={IcSearch} size={16} />
  <input type="search" bind:value={query} placeholder="Search every script" aria-label="Search every script" onkeydown={(e) => e.key === 'Escape' && (query = '')} />
</label>

<style>
  .search { display: flex; align-items: center; gap: 8px; width: 280px; height: 38px; box-sizing: border-box; margin-left: auto; padding: 0 10px;
    border: 1px solid var(--line-strong); border-radius: var(--radius-l); color: var(--muted); }
  .search:focus-within { border-color: var(--accent); }
  input { flex: 1; min-width: 0; border: 0; outline: none; background: none; font: inherit; font-size: var(--text-l); color: var(--ink); }
</style>
