<script lang="ts">
  import { wordChanges } from '../lib/wordchanges';
  import type { ColumnChange } from '../lib/rowchange';

  // A hand-resolved comment's line (CM-3, the user's pick A): how it changed while the comment was open, only the
  // changed words marked as History marks them, four words around; old struck → new for a rewrite. A comment on a
  // whole row (CM-12, the user's pick A) gives `row`: each column that changed, named, marked the same way.
  let { change, row, by }: { change?: { was: string; now: string }; row?: ColumnChange[]; by: string } = $props();
  // Spaces alone don't count as a change: they would mark nothing visible.
  const words = (text: string) => text.replace(/\s+/g, ' ').trim();
  const same = $derived(!!change && words(change.was) === words(change.now));
  const head = $derived(row ? (row.length ? 'the row changed:' : 'the row didn’t change') : same ? 'the line didn’t change' : 'the line changed:');
  // Images & files: the names taken off struck, the names put on as they are, in the order they now stand.
  const names = (text: string) => text.split('\n').filter((n) => n.trim());
  const filesOf = (c: ColumnChange) => {
    const [was, now] = [names(c.was), names(c.now)];
    return [...was.filter((n) => !now.includes(n)).map((n) => ({ n, gone: true })), ...now.filter((n) => !was.includes(n)).map((n) => ({ n, gone: false }))];
  };
</script>

{#snippet marked(was: string, now: string)}
  {@const html = wordChanges(was, now, 4)}
  <!-- No use:math needed: wordChanges gives null for a line holding an equation, which then shows as its words. -->
  {#if html}<span class="marked" data-hide>{@html html}</span>
  {:else}{#if was.trim()}<s data-hide>{was}</s>{/if}{#if was.trim() && now.trim()}{' → '}{/if}{#if now.trim()}<span data-hide>{now}</span>{:else}{' (now empty)'}{/if}{/if}
{/snippet}

<div class="was">
  <span class="was-head">Resolved by <span data-hide>{by}</span> · {head}</span>
  {#if row}
    {#each row as c (c.key)}
      {@const files = c.key === 'files' ? filesOf(c) : []}
      <span class="col"><span class="name">{c.name}</span> · {#if files.length}<span class="marked" data-hide>{#each files as f, i (i)}{#if i}{', '}{/if}{#if f.gone}<del>{f.n}</del>{:else}<ins>{f.n}</ins>{/if}{/each}</span>{:else}{@render marked(c.was, c.now)}{/if}</span>
    {/each}
  {:else if change && !same}{@render marked(change.was, change.now)}{/if}
</div>

<style>
  /* As CommentCard's "was" note (RV-24), and History's marks (UI-6). */
  .was { padding: 8px 10px; border-left: 3px solid var(--line-strong); border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--white); font-size: var(--text-m); line-height: 1.5; color: var(--muted); overflow-wrap: anywhere; }
  .was-head { display: block; margin-bottom: 2px; font-size: var(--text-s); }
  .col { display: block; margin-top: 4px; }
  .name { font-size: var(--text-s); color: var(--ink-2); }
  s { color: var(--ink-2); }
  .marked :global(del) { padding: 0 2px; border-radius: var(--radius-s); color: var(--removed); background: color-mix(in srgb, var(--removed) 10%, transparent); }
  .marked :global(ins) { padding: 0 2px; border-radius: var(--radius-s); color: var(--added); background: var(--added-bg); text-decoration: none; }
</style>
