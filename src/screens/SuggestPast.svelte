<script lang="ts">
  import type { Field } from '../lib/comments';
  import { wordings, type Wording } from '../lib/wordings';
  import { ago } from '../lib/when';
  import { plain } from '../lib/format';
  import type { Version } from '../lib/history';
  import Spin from './Spin.svelte';

  // Under a suggestion's new words (CM-8, the user's pick A): "Pick from before", the selected words as History's
  // versions wrote them.
  let {
    cell,
    row,
    field,
    quote,
    text = $bindable(),
    past,
  }: {
    cell: string; // the cell as it reads now (plain)
    row: string;
    field: Field;
    quote: string;
    text: string; // the new words
    past: () => Promise<Version[]>; // this line's versions, oldest first: read only when Pick from before is opened
  } = $props();

  const day = (when: string) => (when ? ago(Date.parse(when)) : '');

  let open = $state(false);
  let found = $state<Wording[] | null>(null);
  async function toggle() {
    open = !open;
    if (open && !found) found = wordings(await past().catch(() => []), row, field, cell, quote, plain);
  }
  function pick(w: Wording) {
    text = w.text;
    open = false;
  }
</script>

<button class="link pick" type="button" aria-expanded={open} onclick={toggle}>Pick from before</button>
{#if open}
  {#if !found}
    <p class="quiet"><Spin />Reading History…</p>
  {:else if found.length < 2}
    <p class="quiet">History has no other wording of these words.</p>
  {:else}
    <ul aria-label="Earlier wordings">
      {#each found as w (w.text)}
        <li><button type="button" onclick={() => pick(w)}><span data-hide>{w.text}</span><span class="when">{#if w.now}now{:else}<span data-hide>{w.who}</span> · {day(w.when)}{/if}</span></button></li>
      {/each}
    </ul>
  {/if}
{/if}

<style>
  .pick { align-self: flex-start; font-size: var(--text-m); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-l); overflow: hidden; }
  li + li button { border-top: 1px solid var(--line); }
  li button { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; width: 100%; min-height: 44px; padding: 8px 10px; border: 0; background: var(--white); color: var(--ink); text-align: left; font: inherit; font-size: var(--text-m); }
  li button:hover { background: var(--accent-tint); }
  .when { font-size: var(--text-s); color: var(--muted); }
</style>
