<script lang="ts">
  import { planLines } from '../lib/planning';
  import { math, showLists, toHtml } from '../lib/format';
  import { quoteFrom, rowLinkParts, type RowPeek } from '../lib/replyquote';
  import RowLink from './RowLink.svelte';

  // Notes shown with their formatting, one line each, tick box lines as real check boxes (RV-26, #248): the plan
  // (AP-71), and the notes for the writer. Without `onflip` the boxes only show. Only the box ticks, not its words, so
  // a click on the words (the plan's way to edit) never ticks it. `data-line` and `.words` let the plan find
  // where a click landed.
  // `onrow`: a quote of the script's words (CM-7, lib/replyquote.ts) ends in a button that takes Write to its row.
  // Words pasted from a row (RL-1) are a link in the sentence: with `peek` they show the row on hover (RowLink), a
  // click takes Write there (`onrow`); without, they are plain words.
  let { text, onflip, onrow, peek }: {
    text: string; onflip?: (line: number) => void; onrow?: (row: string) => void; peek?: (row: string) => RowPeek | null;
  } = $props();

  const id = $props.id();
  const lines = $derived(planLines(text));
  const line = (words: string) => toHtml(showLists(words));
</script>

<!-- One line: the lines are shown pre-wrap, so a line break between the pieces would show as a space. -->
{#snippet words(text: string)}{#each rowLinkParts(text) as part, k (k)}{#if typeof part === 'string'}{@html line(part)}{:else if peek && onrow}<RowLink words={part.words} peek={peek(part.row)} onrow={() => onrow(part.row)} />{:else}{part.words}{/if}{/each}{/snippet}

<div class="shown" data-hide use:math={lines}>
  {#each lines as l, i (i)}
    {#if l.tick !== undefined}
      <div class="tick" class:done={l.tick} data-line={i}>
        <input type="checkbox" checked={l.tick} disabled={!onflip} aria-labelledby="{id}-{i}" onchange={() => onflip?.(i)} />
        <span class="words" id="{id}-{i}">{@render words(l.text)}</span>
      </div>
    {:else if quoteFrom(l.text)}
      {@const from = quoteFrom(l.text)!}
      <p class="quote from" data-line={i}>— {#if onrow}<button type="button" class="link" onclick={(e) => (e.stopPropagation(), onrow(from.row))}>{from.label}</button>{:else}{from.label}{/if}</p>
    {:else if l.text.startsWith('> ')}
      <p class="quote words" data-line={i}>{@render words(l.text.slice(2))}</p>
    {:else if l.text.trim()}
      <p class="words" data-line={i}>{@render words(l.text)}</p>
    {:else}
      <p class="gap" data-line={i}></p>
    {/if}
  {/each}
</div>

<style>
  .shown p { margin: 0; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
  .shown .gap { height: 0.8em; }
  /* A quote of the script (CM-7). */
  .shown .quote { padding-left: 10px; border-left: 3px solid var(--line-strong); color: var(--ink-2); }
  .shown .from { font-size: var(--text-s); color: var(--muted); }
  .from .link { padding: 0; border: 0; background: none; font: inherit; color: var(--accent); cursor: pointer; }
  .shown :global(a) { color: var(--accent); }
  .tick { display: flex; align-items: flex-start; gap: 8px; min-height: 30px; line-height: 1.55; overflow-wrap: anywhere; }
  .tick:has(input:disabled) { min-height: 0; }
  .tick input { flex: 0 0 auto; width: 16px; height: 16px; margin: 3px 0 0; accent-color: var(--accent); cursor: pointer; }
  .tick input:disabled { cursor: default; }
  .tick.done span { text-decoration: line-through; color: var(--muted); }
</style>
