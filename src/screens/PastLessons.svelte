<script lang="ts">
  // The pre-screen's matches in Write's Comments tab (WL-2a, Kiva's pick 2026-12-25: one folded line under the
  // comments): rows whose words match a past lesson or an accepted suggestion. See PastLessons.md.
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Icon from './Icon.svelte';
  import Notice from './Notice.svelte';
  import { acts } from '../lib/acts';
  import { grow } from '../lib/slide';
  import { undo } from '../lib/undo.svelte';
  import { openInWiki, wikiNav } from '../lib/wikinav.svelte';
  import type { PastLessons } from '../lib/pastlessons.svelte';
  import type { Match } from '../lib/prescreen';

  let { past, numbers, me, onShow }: { past: PastLessons; numbers: Map<string, number>; me: string; onShow: (row: string) => void } = $props();
  let open = $state(false);
  let failed = $state(false);
  const list = $derived(past.found.filter((m) => numbers.has(m.row)));

  const openable = (m: Match) => !!m.past.path && wikiNav.here;
  async function hide(m: Match) {
    failed = false;
    const back = await past.hide(m, me);
    if (!back) return void (failed = true);
    undo.offer({ what: `Set aside for row ${numbers.get(m.row)}. Undo brings it back.`, back });
  }
  const cardActs = (m: Match) => () => [
    openable(m) && { name: 'Open the lesson', run: () => openInWiki(`wiki/${m.past.path}`) },
    { name: "Doesn't apply", run: () => void hide(m) },
  ];
</script>

{#if list.length}
  <button class="link" aria-expanded={open} onclick={() => (open = !open)}>
    <Icon of={open ? IcChevronDown : IcChevronRight} /> Past lessons · {list.length} may apply
  </button>
  {#if open}
    <div class="group" in:grow>
      <p class="quiet help">Rows that share words with a saved lesson or a suggestion accepted before. Matched by words alone, so some won't fit.</p>
      {#if failed}<Notice small>Couldn't set it aside. The folder may be busy: try again.</Notice>{/if}
      {#each list as m (`${m.past.id} ${m.row}`)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <article class="past" aria-label="Past lesson for row {numbers.get(m.row)}" onclick={() => onShow(m.row)} {@attach acts(cardActs(m))}>
          <p class="where">row {numbers.get(m.row)}</p>
          <p class="title"><span class="mark"><Icon of={IcBookmark} /></span><span data-hide>{m.past.title}</span></p>
          <p class="quiet">Matched on “<span data-hide>{m.on.join(' … ')}</span>”{#if m.past.script}{' · from '}<span data-hide>{m.past.script}</span>{#if m.past.n}, row {m.past.n}{/if}{/if}</p>
          <div class="acts">
            {#if openable(m)}<button class="outline small" onclick={(e) => (e.stopPropagation(), openInWiki(`wiki/${m.past.path}`))}>Open lesson</button>{/if}
            <button class="link" onclick={(e) => (e.stopPropagation(), void hide(m))}>Doesn't apply</button>
          </div>
        </article>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .group { display: flex; flex-direction: column; gap: 10px; }
  .link { align-self: flex-start; }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); overflow-wrap: anywhere; }
  .past { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); cursor: pointer; }
  .where { margin: 0; font-size: var(--text-s); color: var(--muted); }
  .title { display: flex; gap: 6px; margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  .mark { flex: none; color: var(--accent); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 4px; }
</style>
