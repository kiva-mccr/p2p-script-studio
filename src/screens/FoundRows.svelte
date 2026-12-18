<script lang="ts">
  import { findLink } from '../lib/route';
  import type { Column, Hit } from '../lib/searchall.svelte';
  import Marked from './Marked.svelte';

  // The rows of one script that say the words searched for on the script list (IM-2): the first three, each a link
  // that opens Write at that row with Find holding the words, then "N more in this script" at the fourth.
  let { path, hits }: { path: string[]; hits: Hit[] } = $props();
  const COLUMN_NAME: Record<Column, string> = { dialogue: 'Dialogue', onScreen: 'On screen', files: 'Images & files' };
</script>

<div class="hits"><div class="said-in">
  {#each hits.slice(0, 3) as hit (hit.row.id)}
    <a class="hit" href={findLink(path, hit.word, hit.row.id)}><span class="where">Row {hit.row.n}{#if hit.row.section}{' · '}<span data-hide>{hit.row.section}</span>{/if} · {COLUMN_NAME[hit.column]}</span><span class="said" data-hide><Marked pieces={hit.pieces} /></span></a>
  {/each}
  {#if hits.length > 3}<a class="hit more" href={findLink(path, hits[3].word, hits[3].row.id)}>{hits.length - 3} more in this script</a>{/if}
</div></div>

<style>
  .hits { padding: 0 12px 10px 24px; border-bottom: 1px solid var(--tray); }
  .said-in { display: flex; flex-direction: column; margin-top: -6px; padding-left: 10px; border-left: 2px solid var(--line); }
  .hit { display: flex; gap: 12px; align-items: baseline; padding: 5px 10px; border-radius: var(--radius-m); color: var(--ink-2); font-size: var(--text-m); text-decoration: none; }
  .hit:hover { background: var(--tray); }
  .where { flex: 0 0 auto; min-width: 180px; color: var(--muted); font-size: var(--text-s); font-variant-numeric: tabular-nums; }
  .said { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .more { color: var(--accent); }
</style>
