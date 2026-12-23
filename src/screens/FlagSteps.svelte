<script lang="ts">
  import Icon from './Icon.svelte';
  import FlagIcon from './FlagIcon.svelte';
  import IcChevronLeft from '@lucide/svelte/icons/chevron-left';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import { flagSteps } from '../lib/flagsteps.svelte';
</script>

<!-- Write's flags and ‹ › (AP-9), in the top bar beside Play rather than on a line above the table (RM-1). -->
{#if flagSteps.count}
  <span class="flags" role="group" aria-label="Flags">
    <FlagIcon />
    <span class="flag-count">{flagSteps.at < 0 ? '' : `${flagSteps.at + 1} of `}{flagSteps.count} flagged</span>
    <button aria-label="Previous flag" title="Previous flag" onclick={() => flagSteps.step(-1)}><Icon of={IcChevronLeft} /></button>
    <button aria-label="Next flag" title="Next flag" onclick={() => flagSteps.step(1)}><Icon of={IcChevronRight} /></button>
  </span>
{/if}

<style>
  /* The old line's look, at the top bar's button height. */
  .flags { flex: none; display: inline-flex; align-items: center; gap: 2px; min-height: 40px; box-sizing: border-box; padding: 0 2px 0 10px;
    border: 1px solid var(--flag-line); border-radius: var(--radius-l); background: var(--flag-tint); color: var(--flag); font-size: var(--text-l); white-space: nowrap; }
  .flag-count { padding: 0 4px 0 4px; font-weight: 500; }
  .flags button { flex: none; width: 32px; min-height: 32px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
    border: 0; border-radius: var(--radius-m); background: none; color: var(--flag); }
  .flags button:hover { background: var(--flag-tint-strong); }
</style>
