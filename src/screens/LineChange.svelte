<script lang="ts">
  import { wordChanges } from '../lib/wordchanges';

  // A hand-resolved comment's line (CM-3, the user's pick A): how it changed while the comment was open, only the
  // changed words marked as History marks them, four words around; old struck → new for a rewrite.
  let { change, by }: { change: { was: string; now: string }; by: string } = $props();
  // Spaces alone don't count as a change: they would mark nothing visible.
  const same = $derived(change.was.replace(/\s+/g, ' ').trim() === change.now.replace(/\s+/g, ' ').trim());
  const marked = $derived(same ? null : wordChanges(change.was, change.now, 4));
</script>

<div class="was">
  <span class="was-head">Resolved by <span data-hide>{by}</span> · {same ? 'the line didn’t change' : 'the line changed:'}</span>
  {#if !same}
    <!-- No use:math needed: wordChanges gives null for a line holding an equation, which then shows as its words. -->
    {#if marked}<span class="marked" data-hide>{@html marked}</span>
    {:else}{#if change.was.trim()}<s data-hide>{change.was}</s>{/if}{#if change.was.trim() && change.now.trim()}{' → '}{/if}{#if change.now.trim()}<span data-hide>{change.now}</span>{:else}{' (now empty)'}{/if}{/if}
  {/if}
</div>

<style>
  /* As CommentCard's "was" note (RV-24), and History's marks (UI-6). */
  .was { padding: 8px 10px; border-left: 3px solid var(--line-strong); border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--white); font-size: var(--text-m); line-height: 1.5; color: var(--muted); overflow-wrap: anywhere; }
  .was-head { display: block; margin-bottom: 2px; font-size: var(--text-s); }
  s { color: var(--ink-2); }
  .marked :global(del) { padding: 0 2px; border-radius: var(--radius-s); color: var(--removed); background: color-mix(in srgb, var(--removed) 10%, transparent); }
  .marked :global(ins) { padding: 0 2px; border-radius: var(--radius-s); color: var(--added); background: var(--added-bg); text-decoration: none; }
</style>
