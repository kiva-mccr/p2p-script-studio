<script lang="ts">
  import { planLines } from '../lib/planning';
  import { renderMath, showLists, toHtml } from '../lib/format';

  // Notes shown with their formatting, one line each, tick box lines as real check boxes (RV-26, #248): the plan
  // (AP-71), and the notes for the writer. Without `onflip` the boxes only show. Only the box ticks, not its words, so
  // a double-click on the words (the plan's way to edit) never ticks it. `data-line` and `.words` let the plan find
  // where a double-click landed.
  let { text, onflip }: { text: string; onflip?: (line: number) => void } = $props();

  const id = $props.id();
  const lines = $derived(planLines(text));
  const line = (words: string) => toHtml(showLists(words));
  function math(node: HTMLElement, _lines: unknown) {
    renderMath(node);
    return { update: () => renderMath(node) };
  }
</script>

<div class="shown" data-hide use:math={lines}>
  {#each lines as l, i (i)}
    {#if l.tick !== undefined}
      <div class="tick" class:done={l.tick} data-line={i}>
        <input type="checkbox" checked={l.tick} disabled={!onflip} aria-labelledby="{id}-{i}" onchange={() => onflip?.(i)} />
        <span class="words" id="{id}-{i}">{@html line(l.text)}</span>
      </div>
    {:else if l.text.trim()}
      <p class="words" data-line={i}>{@html line(l.text)}</p>
    {:else}
      <p class="gap" data-line={i}></p>
    {/if}
  {/each}
</div>

<style>
  .shown p { margin: 0; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
  .shown .gap { height: 0.8em; }
  .shown :global(a) { color: var(--accent); }
  .tick { display: flex; align-items: flex-start; gap: 8px; min-height: 30px; line-height: 1.55; overflow-wrap: anywhere; }
  .tick:has(input:disabled) { min-height: 0; }
  .tick input { flex: 0 0 auto; width: 16px; height: 16px; margin: 3px 0 0; accent-color: var(--accent); cursor: pointer; }
  .tick input:disabled { cursor: default; }
  .tick.done span { text-decoration: line-through; color: #6b6b6b; }
</style>
