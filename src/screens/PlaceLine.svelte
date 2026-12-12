<script lang="ts">
  // A collage's pictures as a numbered line with a link between neighbours (AS-12, Kiva's pick A on the mock-up
  // https://claude.ai/artifact/Lf5eQmQPAMzJHcQxeWjFFj): a click on + makes the second picture play after the first in
  // the same place; a click on the chain gives each its own place again. A picture carried onto another moves there,
  // which is the order they play in. See PlaceLine.md.
  import type { Snippet } from 'svelte';
  import type { Carrier } from '../lib/lift.svelte';
  import Lift from './Lift.svelte';

  // places: the collage's places, each with its pictures' paths. onLink: this picture joins, or leaves, the place of
  // the one before it. onMove: this picture goes where that one is in the line.
  let { places, picture, onLink, onMove }: {
    places: string[][]; picture: Snippet<[string]>; onLink: (path: string) => void; onMove: (path: string, to: string) => void;
  } = $props();

  // The line: every picture, with whether it shares the place of the one before it, and of the one after.
  const line = $derived(places.flatMap((p) => p.map((path, k) => ({ path, joined: k > 0, joins: k < p.length - 1 }))));
  let over = $state('');

  // A chip is carried, and takes one carried onto it (Lift.md: the library's own classes, as a file in FilesCell).
  // Made once the library is here (AR-7e).
  const chip = (carrier: Carrier | null, path: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const carried = new lib.Draggable({ id: `picture ${path}`, element: node, type: 'picture', data: { path } }, manager);
    const takes = new lib.Droppable({ id: path, element: node, accept: 'picture', collisionDetector: lib.pointerIntersection }, manager);
    return () => (carried.destroy(), takes.destroy());
  };
  // Arrow keys move a focused picture one along; the focus goes with it.
  function key(e: KeyboardEvent, i: number) {
    const to = line[i + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)];
    if (!to || to === line[i]) return;
    e.preventDefault();
    const path = line[i].path;
    onMove(path, to.path);
    requestAnimationFrame(() => (document.querySelector(`.places [data-picture="${CSS.escape(path)}"]`) as HTMLElement | null)?.focus());
  }
  const name = (path: string) => path.split('/').at(-1);
</script>

<Lift scrolls={false} onAt={(target) => (over = target ? String(target.id) : '')}
  onEnd={(source, target, dropped) => { over = ''; if (dropped && target) onMove((source.data as { path: string }).path, String(target.id)); }}>
  {#snippet children(carrier)}
    <span class="places" role="group" aria-label="Pictures that share a place">
      {#each line as p, i (p.path)}
        <button class="chip grip" class:joined={p.joined} class:joins={p.joins} class:over={over === p.path} data-picture={p.path}
          title="Drag onto another picture to move it there" aria-label="Picture {i + 1}: {name(p.path)}. Arrow keys move it along the line."
          onkeydown={(e) => key(e, i)} {@attach chip(carrier, p.path)}>
          <span class="pic">{@render picture(p.path)}</span>{i + 1}
        </button>
        {#if i < line.length - 1}
          {@const on = line[i + 1].joined}
          <button class="link" class:on aria-pressed={on} onclick={() => onLink(line[i + 1].path)}
            title={on ? `Give pictures ${i + 1} and ${i + 2} each their own place` : `Play picture ${i + 2} after picture ${i + 1}, in the same place`}
            aria-label={on ? `Pictures ${i + 1} and ${i + 2} share a place: give each its own` : `Play picture ${i + 2} after picture ${i + 1}, in the same place`}>
            {#if on}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>{:else}+{/if}
          </button>
        {/if}
      {/each}
    </span>
  {/snippet}
</Lift>

<style>
  .places { display: inline-flex; align-items: center; flex-wrap: wrap; row-gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 3px 9px 3px 3px; border: 1px solid var(--line-strong); border-radius: var(--radius-m-plus); background: var(--ground);
    font: inherit; font-size: var(--text-m); color: var(--ink); cursor: grab; touch-action: none; }
  .chip.joins, .chip.joined { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, var(--ground)); }
  .chip.joins { border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .chip.joined { border-top-left-radius: 0; border-bottom-left-radius: 0; }
  .chip.over { outline: 2px solid var(--accent); outline-offset: 1px; }
  .chip:focus-visible, .link:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .pic { display: flex; width: 34px; height: 24px; overflow: hidden; border-radius: var(--radius-s); background: var(--line); pointer-events: none; }
  /* The picture comes from Timeline's snippet with its styles: only its size is set here. */
  .pic :global(img), .pic :global(.vid), .pic :global(.still), .pic :global(.gap) { width: 100%; height: 100%; object-fit: cover; max-width: none; margin: 0; }
  .pic :global(.still img) { width: 100%; }
  .pic :global(.vid) { font-size: 0; }
  .link { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin: 0 4px; padding: 0; border: 1px dashed var(--line-strong); border-radius: var(--round);
    background: var(--ground); font: inherit; font-size: var(--text-xl); line-height: 1; color: var(--muted); cursor: pointer; }
  .link:hover { border-color: var(--accent); color: var(--accent); }
  .link.on { align-self: stretch; height: auto; margin: 0; border: 1px solid var(--accent); border-radius: 0; background: var(--accent); color: var(--ground); }
</style>
