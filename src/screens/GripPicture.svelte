<script lang="ts">
  import Icon from './Icon.svelte';
  import IcGripVertical from '@lucide/svelte/icons/grip-vertical';
  // The working picture of the `grip` helper in Settings › Help and helpers (AR-7c, mock-up
  // https://claude.ai/artifact/6Y2RReU2NkQMrcwL9pF9i5): two made-up rows and a file to carry between them, with the
  // helper's signs (`on`) or without. Nothing here touches a script. See HelperSettings.md.
  import Lift from './Lift.svelte';
  import type { Carrier } from '../lib/lift.svelte';

  let { on }: { on: boolean } = $props();

  const START = $derived(on
    ? 'Drag the file to row 2: the grip shows it can, and row 2 lights up. Out of the rows a red bin shows: let go there and it comes off its row.'
    : 'Drag the file to row 2. It works, with no sign. Out of the rows, the red bin still shows.');
  let has = $state([true, false]); // which rows use the file
  let from = $state<number | null>(null); // the row whose file is being carried
  let over = $state<number | null>(null);
  let said = $state('');
  let fresh: ReturnType<typeof setTimeout> | undefined;
  $effect(() => () => clearTimeout(fresh));

  // Made once the library is here (Lift.md, AR-7e).
  const cell = (carrier: Carrier | null, n: number) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const thing = new lib.Droppable({ id: n, element: node, accept: 'clip', collisionDetector: lib.pointerIntersection }, manager);
    return () => thing.destroy();
  };
  const tile = (carrier: Carrier | null, n: number) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const thing = new lib.Draggable({ id: `clip ${n}`, element: node, type: 'clip', data: { row: n } }, manager);
    return () => thing.destroy();
  };

  function at(target: { id: string | number } | null) {
    over = target ? Number(target.id) : null;
    if (on && from !== null) said = target ? 'Let go on a lit row to use it there too.' : `Let go here to take it off row ${from + 1}.`;
  }
  function end(target: { id: string | number } | null, dropped: boolean) {
    const was = from!;
    from = over = null;
    if (!dropped || (target && Number(target.id) === was)) return void (said = 'Put back.');
    if (target) {
      has[Number(target.id)] = true;
      return void (said = `The file is used in row ${Number(target.id) + 1} too. Drag either one out of the rows to take it off.`);
    }
    has[was] = false;
    said = `Taken off row ${was + 1}.`;
    // With none left there is nothing to try: one comes back after a moment (the user's ask, 2026-12-10).
    if (!has.includes(true)) fresh = setTimeout(() => ((has[0] = true), (said = 'A fresh one is back in row 1 to try again.')), 1500);
  }
</script>

<Lift leaving={(source) => `Take off row ${(source.data as { row: number }).row + 1}`} onStart={(source) => (from = (source.data as { row: number }).row)} onAt={at} onEnd={(_, target, dropped) => end(target, dropped)}>
  {#snippet children(carrier)}
    <div class="cells">
      {#each has as used, n (n)}
        <div class="cell" class:target={on && from !== null && from !== n && !used} class:taking={on && over === n && from !== n} {@attach cell(carrier, n)}>
          <span class="small">Row {n + 1}</span>
          {#if used}
            <span class="tile" {@attach tile(carrier, n)}>{#if on}<span class="grip"><Icon of={IcGripVertical} /></span>{/if}<span class="shot" aria-hidden="true"></span>clip</span>
          {/if}
          <span class="hint">Drop to use it here too</span>
        </div>
      {/each}
    </div>
  {/snippet}
</Lift>
<span class="say help" aria-live="polite">{said || START}</span>

<style>
  .cells { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-self: stretch; }
  .cell { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-height: 84px; padding: 8px; border: 1.5px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .cell.target { border-style: dashed; border-color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, var(--ground)); }
  .cell.taking { border-style: solid; }
  .small { font-size: var(--text-s); color: var(--muted); }
  .hint { display: none; font-size: var(--text-s); color: var(--accent); }
  .target .hint { display: block; }
  .tile { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px 4px 4px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); cursor: grab; touch-action: none; }
  .grip { color: var(--muted); cursor: grab; }
  .shot { width: 36px; height: 24px; border-radius: var(--radius-s); background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 55%, var(--ground)), var(--accent) 60%, var(--accent-dark)); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
