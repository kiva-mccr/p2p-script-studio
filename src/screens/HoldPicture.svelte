<script lang="ts">
  import Icon from './Icon.svelte';
  import IcGripVertical from '@lucide/svelte/icons/grip-vertical';
  // The working picture of the `row-hold` helper in Settings › Help and helpers (HP-4, mock-up
  // https://claude.ai/artifact/4iJTszApWDexpKMZbfUqjM): three made-up rows to move, by the grip or by a held press.
  // `on`: the grip is faint on every row and the ring says "Hold to move". Nothing here touches a script.
  import Lift from './Lift.svelte';
  import SortBlock from './SortBlock.svelte';
  import { Carry } from '../lib/carry';

  let { on }: { on: boolean } = $props();

  let rows = $state(['The river starts as snow.', 'It cuts a valley on its way down.', 'At the coast it slows and spreads.']);
  let said = $state('');
  const carry = new Carry<string>(() => rows, (next) => (rows = next), (row) => row);
</script>

<Lift hint={on} onStart={() => carry.begin()} onOver={(source, target) => carry.over(String(source.id), String(target.id))}
  onEnd={(_, __, dropped) => (carry.end(dropped), (said = dropped ? 'Moved. The script behind is untouched.' : 'Put back.'))}>
  {#snippet children()}
    <div class="rows" class:faint={on}>
      {#each rows as row, i (row)}
        <SortBlock id={row} index={i}>
          {#snippet children(place, carried)}
            <div class="line thing" class:carried {@attach place}><span class="grip" title="Drag to move the row"><Icon of={IcGripVertical} /></span><span class="n">{i + 1}</span><span>{row}</span></div>
          {/snippet}
        </SortBlock>
      {/each}
    </div>
  {/snippet}
</Lift>
<span class="say help" aria-live="polite">{said || (on
  ? 'A faint grip on every row. Press and hold a row: the ring says “Hold to move”. Or drag a grip.'
  : 'Press and hold a row until the ring fills, then move it. Or find the grip under the pointer.')}</span>

<style>
  .rows { align-self: stretch; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .line { position: relative; display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 6px; padding: 8px 8px 8px 18px; background: var(--ground);
    font-size: var(--text-l); border-radius: var(--radius-l); cursor: default; touch-action: none; user-select: none; }
  .line:not(:first-child) { border-top: 1px solid var(--line); }
  .line.carried { box-shadow: var(--lift-shadow); }
  .n { font-size: var(--text-s); line-height: 21px; color: var(--muted); text-align: right; }
  .grip { position: absolute; top: 9px; left: 4px; padding: 2px 1px; color: var(--muted); font-size: var(--text-l); line-height: 1; cursor: grab; opacity: 0; touch-action: none; }
  .faint .grip { opacity: 0.3; }
  .line:hover .grip { opacity: 1; }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
