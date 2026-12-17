<script lang="ts">
  // The open comments of a branch a join closed, set aside in the branch joined into (#780): one folded group per
  // closed branch, under Open, as Resolved is. See SetAside.md.
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Icon from './Icon.svelte';
  import { grow } from '../lib/slide';
  import type { Thread } from '../lib/comments';
  import type { Snippet } from 'svelte';

  let { list, slot }: { list: Thread[]; slot: Snippet<[Thread]> } = $props(); // `list`: the open ones set aside
  const groups = $derived.by(() => {
    const by = new Map<string, Thread[]>();
    for (const t of list) by.set(t.aside ?? '', [...(by.get(t.aside ?? '') ?? []), t]);
    return [...by];
  });
  let unfolded = $state<string[]>([]);
  const fold = (name: string) => (unfolded = unfolded.includes(name) ? unfolded.filter((n) => n !== name) : [...unfolded, name]);
</script>

{#each groups as [name, of] (name)}
  {@const open = unfolded.includes(name)}
  <button class="link" aria-expanded={open} onclick={() => fold(name)}>
    <Icon of={open ? IcChevronDown : IcChevronRight} /> From closed <span data-hide>{name}</span>{' · '}{of.length}
  </button>
  {#if open}
    <div class="group" in:grow>
      <p class="quiet help">Left open in <span data-hide>{name}</span> when a join closed it. Not counted in Open.</p>
      {#each of as t (t.comment.id)}{@render slot(t)}{/each}
    </div>
  {/if}
{/each}

<style>
  .group { display: flex; flex-direction: column; gap: 10px; }
  .link { align-self: flex-start; }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); }
</style>
