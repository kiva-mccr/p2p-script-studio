<script lang="ts">
  // The working picture of Learning mode in Settings › Help and helpers (HP-6, mock-up
  // https://claude.ai/artifact/XFjWtZgDVsENXSiC67uNfm): a made-up row with a real right-click menu and its ⋯. `on`:
  // the ⋯ fades once the menu has been used three times; without, it stays. Here it fades at once, to be seen; in
  // the app a sign goes the next time the app opens. Nothing here is counted or kept. See HelperSettings.md.
  import { acts } from '../lib/acts';
  import { USES } from '../lib/learning';

  let { on }: { on: boolean } = $props();
  let uses = $state(0);
  const shows = $derived(!on || uses < USES);
  const list = acts(() => ['Play from here', 'Move up', 'Move down'].map((name) => ({ name, run: () => uses++ })));
</script>

<!-- `data-dots` tells the app's one menu (ActMenu) whether this row has its ⋯, whatever the switches say. -->
<div class="row thing" data-dots={shows ? 'on' : 'off'} {@attach list}><span class="num">2</span>It cuts a valley on its way down.</div>
<span class="count">Menu used {uses} {uses === 1 ? 'time' : 'times'}{#if uses}<button onclick={() => (uses = 0)}>Start again</button>{/if}</span>
<span class="say help" aria-live="polite">{!on
  ? 'The ⋯ stays, however often the menu is used. Right-click the row, or click its ⋯, and pick something.'
  : shows
    ? `The ⋯ shows until the menu has been used ${USES} times. Right-click the row, or click its ⋯, and pick something.`
    : 'The ⋯ has faded: the menu is known now. A right-click still opens it. Unused for about two months, the ⋯ returns.'}</span>

<style>
  .row { align-self: stretch; padding: 8px 34px 8px 8px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); line-height: 1.4; }
  .num { margin-right: 8px; font-size: var(--text-s); color: var(--muted); }
  .count { display: inline-flex; align-items: center; gap: 8px; min-height: 26px; font-size: var(--text-s); color: var(--muted); font-variant-numeric: tabular-nums; }
  .count button { min-height: 0; padding: 3px 8px; border: 0; border-radius: var(--radius-m); background: none; font-size: var(--text-s); color: var(--accent); }
  .count button:hover { background: var(--line); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
