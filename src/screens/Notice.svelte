<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import CopyDetails from './CopyDetails.svelte';

  // The one look for a message (AR-8, the user's pick: messages stay where they happen, in one look): a coloured
  // edge for its kind, then the words and any buttons. A problem is read out at once (alert); the others politely.
  let { kind = 'problem', small = false, lifted = false, row = false, details = '', children, ...rest }: {
    kind?: 'problem' | 'note' | 'done'; // went wrong; worth knowing (a wait, a heads-up, an Undo offer); went right
    small?: boolean; // beside a button or under a box
    row?: boolean; // the words (in a <p>), then buttons at the end
    lifted?: boolean; // floats over the page (the script's toasts, the teleprompter)
    details?: string; // a message given to `problem()`: the copy icon follows the words
    children: Snippet;
  } & HTMLAttributes<HTMLDivElement> = $props();
</script>

<div role={rest['aria-live'] ? undefined : kind === 'problem' ? 'alert' : 'status'} {...rest} class="notice {kind}" class:small class:lifted class:row>
  {@render children()}{#if details}<CopyDetails message={details} />{/if}
</div>

<style>
  .notice { box-sizing: border-box; margin: var(--notice-margin, 0); padding: 8px 12px; border-left: 3px solid var(--muted);
    border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--surface-sunken); color: var(--ink);
    font-size: var(--text-l); font-weight: 400; line-height: 1.5; text-align: left; overflow-wrap: anywhere; }
  .problem { border-left-color: var(--danger); }
  .done { border-left-color: var(--added); }
  .small { display: inline-block; padding: 2px 8px; font-size: var(--text-s); vertical-align: middle; }
  .lifted { background: var(--ground); box-shadow: var(--pop-shadow); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
  .notice :global(p) { margin: 0; }
  .row > :global(p) { flex: 1 1 200px; }
</style>
