<script lang="ts">
  // Words pasted from a row into a comment (RL-1, Kiva's picks 2026-12-18, mock-up
  // https://claude.ai/artifact/P2guGKsxkuo6y2n9DkjwUG): the words in the sentence, a link to their row. Resting on them
  // shows the row's three columns (Bits UI's LinkPreview, MIT: hover and focus, delays, placement); a click takes the
  // script to the row (`onrow`). A row no longer in the script leaves the words grey.
  import { LinkPreview } from 'bits-ui';
  import type { RowPeek } from '../lib/replyquote';

  let { words, peek, onrow }: { words: string; peek: RowPeek | null; onrow: () => void } = $props();

  // The pasted words marked where they stand in a column.
  function cut(text: string): [string, string, string] | null {
    const at = text.indexOf(words);
    return at < 0 ? null : [text.slice(0, at), words, text.slice(at + words.length)];
  }
</script>

<!-- Kept without breaks between tags: NoteText's lines are pre-wrap, so a break would show as a space. -->
{#if !peek}<span class="row-link gone" title="That row is no longer in this script">{words}</span>{:else}<LinkPreview.Root openDelay={350} closeDelay={150}><LinkPreview.Trigger>{#snippet child({ props })}<button {...props} type="button" class="row-link" onclick={(e) => (e.stopPropagation(), onrow())}>{words}<span class="n">&nbsp;· row {peek.n}</span></button>{/snippet}</LinkPreview.Trigger><LinkPreview.Portal>
  <LinkPreview.Content class="row-peek" side="bottom" align="start" sideOffset={6} collisionPadding={8} aria-label="Row {peek.n}">
    <p class="head">Row {peek.n}</p>
    <div class="cells">
      {#each peek.cells as c (c.name)}
        {@const marked = cut(c.words)}
        <div class="cell"><span class="name">{c.name}</span>{#if marked}{marked[0]}<mark>{marked[1]}</mark>{marked[2]}{:else}{c.words || '–'}{/if}</div>
      {/each}
    </div>
    <p class="hint">Click the words to go to this row</p>
  </LinkPreview.Content>
</LinkPreview.Portal></LinkPreview.Root>{/if}

<style>
  .row-link { display: inline; padding: 0; border: 0; background: none; font: inherit; color: var(--accent-dark); cursor: pointer;
    text-decoration: underline dotted 1.5px; text-underline-offset: 3px; border-radius: var(--radius-s); text-align: inherit; }
  .row-link:hover, .row-link:focus-visible { background: var(--accent-tint); }
  .row-link .n { font-size: var(--text-xs); color: var(--muted); }
  .row-link.gone { color: var(--muted); cursor: default; text-decoration: none; }
  /* Drawn at the end of <body> by Bits UI, outside this screen: :global. */
  :global(.row-peek) { z-index: var(--z-pop); width: min(440px, 92vw); padding: 10px 12px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-s); }
  :global(.row-peek) .head { margin: 0 0 6px; font-weight: 600; color: var(--muted); }
  :global(.row-peek) .cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  :global(.row-peek) .cell { padding: 6px 8px; border-radius: var(--radius-m); background: var(--surface); white-space: pre-wrap;
    overflow-wrap: anywhere; max-height: 9em; overflow: hidden; }
  :global(.row-peek) .name { display: block; font-size: var(--text-xs); color: var(--muted); }
  :global(.row-peek) mark { background: var(--accent-tint-strong); color: inherit; border-radius: var(--radius-s); }
  :global(.row-peek) .hint { margin: 6px 0 0; font-size: var(--text-xs); color: var(--muted); }
</style>
